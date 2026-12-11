import { createContainer } from "unstated-next";
import React, { useState, useCallback, useMemo, useRef } from "react";
import {
  ParserTree,
  ParserField,
  TypeDefinition,
  getTypeName,
  mutate,
  OperationType,
  Instances,
  TypeSystemDefinition,
  createPlainField,
  createSchemaDefinition,
  TypeSystemExtension,
} from "graphql-js-tree";
import { GraphQLEditorWorker } from "graphql-editor-worker";
import {
  BuiltInScalars,
  isBaseScalar,
  isExtensionNode,
} from "@/GraphQL/Resolve";
import { PassedSchema } from "@/Models";
import { useErrorsState } from "@/state/containers";
import { ActiveSource } from "@/editor/menu/Menu";
import { DOMEvents } from "@/shared/hooks/DOMClassNames";

export type SelectedNodeId = {
  value?: {
    name: string;
    id: string;
  };
  source: ActiveSource;
  justCreated?: boolean;
};

/**
 * DELIBERATE delay — do not remove.
 *
 * `DOMEvents.selectNode.trigger(nodeId)` fires immediately so edge/zoom
 * listeners (e.g. LinesDiagram) can react at once, while the React state
 * update that mounts/demounts the active node is deferred until the
 * focus-mode transition settles. Removing it caused the selected node to be
 * demounted mid-animation during focus transitions.
 *
 * Evidence: commit 8c1625d6 "timeout is back" (2024-02-06) re-introduced
 * this setTimeout on the same day as "Focus mode extend (#591)" and the
 * accompanying LinesDiagram focusMode effect rework.
 */
const SELECTION_STATE_DELAY_MS = 250;

/**
 * Selection/focus container — split out of the trees container (perf batch C4).
 *
 * WHY: unstated-next re-runs the whole provider hook on ANY state change and
 * republishes a fresh context object, so every consumer of a container
 * re-renders when ANY of its state changes. Canvas nodes consumed the trees
 * container, so a mere selection change re-rendered EVERY node on the canvas.
 * Selection state now lives here; the trees container consumes it and
 * re-exports the same keys, so the `useTreesState` API surface is unchanged.
 *
 * The setters below are reference-stable (useCallback with ref-based reads of
 * the current selection instead of closure captures) so they can be passed as
 * props to React.memo'ed canvas components without forcing re-renders. The
 * comparison semantics match the original closure-based implementation:
 * the ref mirrors the value at commit time, exactly like the state it wraps.
 */
const useSelectionContainer = createContainer(() => {
  const [selectedNodeId, _setSelectedNodeId] = useState<SelectedNodeId>();
  const [focusMode, setFocusMode] = useState<string>();
  const selectedNodeIdRef = useRef<SelectedNodeId | undefined>(undefined);

  const commitSelectedNodeId = useCallback((v: SelectedNodeId) => {
    selectedNodeIdRef.current = v;
    _setSelectedNodeId(v);
  }, []);

  const setSelectedNodeId = useCallback(
    (_selectedNodeId: SelectedNodeId) => {
      const nodeId = _selectedNodeId?.value?.id;
      const current = selectedNodeIdRef.current;
      if (
        nodeId !== current?.value?.id ||
        _selectedNodeId?.justCreated !== current?.justCreated
      ) {
        DOMEvents.selectNode.trigger(nodeId);
        setTimeout(() => {
          commitSelectedNodeId(_selectedNodeId);
        }, SELECTION_STATE_DELAY_MS);
      }
    },
    [commitSelectedNodeId]
  );

  const setSelectedNodeIdThatWillBeAdded = useCallback(
    (_selectedNodeId: SelectedNodeId) => {
      const nodeId = _selectedNodeId?.value?.id;
      const current = selectedNodeIdRef.current;
      if (
        nodeId !== current?.value?.id ||
        _selectedNodeId?.justCreated !== current?.justCreated
      ) {
        commitSelectedNodeId(_selectedNodeId);
      }
    },
    [commitSelectedNodeId]
  );

  const focusNode = useCallback(
    (n: ParserField) => {
      setSelectedNodeId({
        source: "deFocus",
        value: {
          id: n.id,
          name: n.name,
        },
      });
      setFocusMode(n.id);
    },
    [setSelectedNodeId]
  );
  const exitFocus = useCallback(() => {
    setSelectedNodeId({
      source: "deFocus",
      value: selectedNodeIdRef.current?.value,
    });
    setFocusMode(undefined);
  }, [setSelectedNodeId]);

  return {
    selectedNodeId,
    setSelectedNodeId,
    setSelectedNodeIdThatWillBeAdded,
    focusMode,
    focusNode,
    exitFocus,
  };
});

export const useSelectionState = useSelectionContainer.useContainer;
export const SelectionStateProvider = useSelectionContainer.Provider;

/**
 * PRODUCT-VISIBLE: undo history depth is capped. Older snapshots are
 * trimmed from the `past` stack, so a schema edited more than this many
 * times can only be undone back to the most recent MAX_HISTORY_ENTRIES
 * states. The `future` (redo) stack is never trimmed here, so trimming
 * `past` cannot corrupt redo — redo replays exactly the snapshots that
 * were popped from `past`, regardless of the cap. Tune the number as
 * product policy requires.
 */
const MAX_HISTORY_ENTRIES = 100;

type TreeWithSource = ParserTree & { schema: boolean; initial: boolean };
let snapLock = true;

const useTreesStateContainer = createContainer(() => {
  const [tree, _setTree] = useState<TreeWithSource>({
    nodes: [],
    schema: false,
    initial: true,
  });
  const [libraryTree, setLibraryTree] = useState<ParserTree>({ nodes: [] });
  const [snapshots, setSnapshots] = useState<string[]>([]);
  const [undos, setUndos] = useState<string[]>([]);
  const [readonly, setReadonly] = useState(false);
  const { setCodeErrors } = useErrorsState();
  // Selection/focus state lives in its own container (C4). Consumed here and
  // re-exported unchanged so the `useTreesState` API surface is preserved.
  const {
    selectedNodeId,
    setSelectedNodeId,
    setSelectedNodeIdThatWillBeAdded,
    focusMode,
    focusNode,
    exitFocus,
  } = useSelectionState();

  const allNodes = useMemo(() => {
    return { nodes: tree.nodes };
  }, [tree]);

  const activeNode = useMemo(() => {
    return allNodes.nodes.find((n) => n.id === selectedNodeId?.value?.id);
  }, [selectedNodeId, allNodes]);

  const scalars = useMemo(() => {
    const ownScalars = allNodes.nodes
      .filter(
        (node) =>
          (node.data.type === TypeDefinition.ScalarTypeDefinition ||
            node.data.type === TypeDefinition.EnumTypeDefinition) &&
          node.name
      )
      .map((scalar) => scalar.name)
      .concat(BuiltInScalars.map((a) => a.name));
    return ownScalars;
  }, [allNodes]);

  const mutationRoot = useMemo(
    () => mutate(tree, allNodes.nodes),
    [tree, allNodes]
  );

  const parentTypes = useMemo(
    () => ({
      ...allNodes.nodes.reduce(
        (obj: Record<string, string>, item: ParserField) =>
          Object.assign(obj, { [item.name]: getTypeName(item.type.fieldType) }),
        {}
      ),
    }),
    [allNodes]
  );

  const isLibrary = useCallback((node: ParserField) => !!node.fromLibrary, []);

  const updateNode = (node: ParserField, fn?: () => void) => {
    const isSelected = node.id === selectedNodeId?.value?.id;
    makeSnapshot();
    fn?.();
    setTree(tree);
    if (isSelected) {
      if (selectedNodeId.value?.id !== node.id) {
        setSelectedNodeId({
          source: "relation",
          value: {
            id: node.id,
            name: node.name,
          },
        });
      } else {
        if (!tree.nodes.find((n) => n.id === node.id)) {
          setSelectedNodeId({
            source: "relation",
            value: undefined,
          });
        }
      }
    }
  };

  // Reference-stable: closes only over the raw _setTree setter, so wrapping
  // it in useCallback keeps the behaviour byte-identical while letting
  // consumers list it as a hook dependency without re-subscribing.
  const setTree = useCallback(
    (
      v: React.SetStateAction<Omit<TreeWithSource, "schema" | "initial">>,
      blockSchemaUpdate?: boolean
    ) => {
      if (typeof v === "function") {
        _setTree((prevState) => {
          const result = v(prevState);
          return {
            ...result,
            schema: !!blockSchemaUpdate,
            initial: false,
          };
        });
        return;
      }
      _setTree({
        ...v,
        schema: !!blockSchemaUpdate,
        initial: false,
      });
    },
    []
  );

  // Reference-stable per history-stack change: past/future/undo/redo close
  // only over the history stacks and stable setters, so useCallback keeps
  // undo/redo behaviour identical while keyboard-handler effects can depend
  // on them without stale closures.
  const past = useCallback(() => {
    const p = snapshots.pop();
    if (p) {
      setUndos((u) => [...u, p]);
      setSnapshots([...snapshots]);
      return JSON.parse(p) as SnapshotType;
    }
  }, [snapshots, setSnapshots, setUndos]);

  const future = useCallback(() => {
    const p = undos.pop();
    if (p) {
      setUndos([...undos]);
      setSnapshots((s) => [...s, p]);
      return JSON.parse(p) as SnapshotType;
    }
  }, [undos, setSnapshots, setUndos]);

  const makeSnapshot = () => {
    if (snapLock) {
      snapLock = false;
      return;
    }
    const copyTree = JSON.stringify({ tree, selectedNodeId } as SnapshotType);
    if (snapshots.length === 0) {
      setSnapshots([copyTree]);
      return;
    }
    if (snapshots[snapshots.length - 1] !== copyTree) {
      const nextSnapshots = [...snapshots, copyTree];
      // Trim the OLDEST entries so the past stack stays bounded while the
      // most recent MAX_HISTORY_ENTRIES edits remain fully undoable.
      setSnapshots(
        nextSnapshots.length > MAX_HISTORY_ENTRIES
          ? nextSnapshots.slice(nextSnapshots.length - MAX_HISTORY_ENTRIES)
          : nextSnapshots
      );
    }
  };
  const undo = useCallback(() => {
    const p = past();
    if (p) {
      snapLock = true;
      setTree(p.tree);
      setSelectedNodeId(p.selectedNodeId);
    }
  }, [past, setTree, setSelectedNodeId]);
  const redo = useCallback(() => {
    const f = future();
    if (f) {
      snapLock = true;
      setTree(f.tree);
      setSelectedNodeId(f.selectedNodeId);
    }
  }, [future, setTree, setSelectedNodeId]);

  // Reference-stable per tree change: the body only reads allNodes.
  const relatedToSelectedTypes = useCallback(
    (activeNode?: ParserField) => {
      const parents = allNodes.nodes.filter((node) =>
        activeNode?.args
          .flatMap((ana) => ana.args)
          .map((ana) => getTypeName(ana.type.fieldType))
          .includes(node.name)
      );
      const inputs = allNodes.nodes.filter((an) =>
        an.args.find(
          (ana) =>
            getTypeName(ana.type.fieldType) === activeNode?.name ||
            ana.args.find(
              (nestedArg) =>
                getTypeName(nestedArg.type.fieldType) === activeNode?.name
            )
        )
      );
      const interfacesRelatedToActiveNode = allNodes.nodes.filter((node) =>
        activeNode?.interfaces.includes(node.name)
      );
      const nodesRelatedToActiveInterface =
        activeNode &&
        activeNode.data.type === TypeDefinition.InterfaceTypeDefinition
          ? allNodes.nodes.filter((node) =>
              node.interfaces.includes(activeNode.name)
            )
          : [];
      const nodeExtensions = allNodes.nodes.filter(
        (node) =>
          isExtensionNode(node.data.type) &&
          node.name === activeNode?.name &&
          node.id !== activeNode.id
      );
      const basicNodeToNodeExtension =
        (activeNode &&
          isExtensionNode(activeNode?.data.type) &&
          allNodes.nodes.filter(
            (node) =>
              node.name === activeNode.name &&
              !isExtensionNode(node.data.type) &&
              node.id !== activeNode.id
          )) ||
        [];
      const argsTypeRelated = allNodes.nodes.filter((node) =>
        activeNode?.args
          .map((arg) => getTypeName(arg.type.fieldType))
          .includes(node.name)
      );

      const notBaseTypes = argsTypeRelated
        .concat(parents)
        .concat(inputs)
        .concat(interfacesRelatedToActiveNode)
        .concat(nodesRelatedToActiveInterface)
        .concat(nodeExtensions)
        .concat(basicNodeToNodeExtension)
        .filter((n) => !isBaseScalar(n.name));
      const filtered = notBaseTypes?.filter(
        (t, index) => index === notBaseTypes.indexOf(t)
      );
      return filtered;
    },
    [allNodes]
  );

  const relatedToSelected = useMemo(
    () => relatedToSelectedTypes(activeNode),
    [activeNode, relatedToSelectedTypes]
  );

  const relatedNodeIdsToSelected = useMemo(() => {
    return relatedToSelected?.map((n) => n.id);
  }, [relatedToSelected]);
  // Reference-stable: closes only over the stable setTree/setCodeErrors and
  // the worker import; the schema arrives as an argument.
  const generateTreeFromSchema = useCallback(
    async (schema: PassedSchema) => {
      if (!schema.code && !schema.libraries) {
        setTree({ nodes: [] }, true);
        return;
      }
      try {
        await GraphQLEditorWorker.generateTree({
          schema: schema.code,
          libraries: schema.libraries,
        }).then((parsedResult) => {
          setTree(
            {
              nodes: parsedResult.nodes,
            },
            true
          );
        });
        await GraphQLEditorWorker.validate(schema.code, schema.libraries).then(
          (errors) => {
            setCodeErrors(errors);
          }
        );
      } catch {
        await GraphQLEditorWorker.validate(schema.code, schema.libraries).then(
          (errors) => {
            setCodeErrors(errors);
          }
        );
      }
    },
    [setTree, setCodeErrors]
  );

  const updateFieldOnNode = (
    node: ParserField,
    i: number,
    updatedField: ParserField,
    parentNode: string
  ) => {
    updateNode(node, () =>
      mutationRoot.updateFieldOnNode(node, i, updatedField, parentNode)
    );
  };

  const addFieldToNode = (
    node: ParserField,
    f: ParserField,
    name: string,
    parentNode: string
  ) => {
    updateNode(node, () => {
      let newName = name || f.name[0].toLowerCase() + f.name.slice(1);
      const existingNodes =
        // eslint-disable-next-line no-useless-escape
        node.args?.filter((a) => a.name.match(`${newName}\d?`)) || [];
      if (existingNodes.length > 0) {
        newName = `${newName}${existingNodes.length}`;
      }
      mutationRoot.addFieldToNode(
        node,
        {
          ...f,
          name: newName,
        },
        parentNode
      );
    });
  };
  const renameNode = (node: ParserField, newName: string) => {
    const isError = allNodes.nodes.map((n) => n.name).includes(newName);
    if (isError) {
      return;
    }
    updateNode(node, () => mutationRoot.renameRootNode(node, newName));
  };
  const removeFieldFromNode = (
    node: ParserField,
    field: ParserField,
    parentNode: string
  ) => {
    updateNode(node, () => {
      if (field.data.type === Instances.Argument) {
        node.args = node.args.filter((a) => a.id !== field.id);
        return;
      }
      mutationRoot.removeNode(field, parentNode);
    });
  };
  const removeNode = (node: ParserField) => {
    updateNode(node, () => {
      mutationRoot.removeNode(node);
    });
  };
  const implementInterface = (
    node: ParserField,
    interfaceNode: ParserField
  ) => {
    updateNode(node, () =>
      mutationRoot.implementInterface(node, interfaceNode)
    );
  };
  const deImplementInterface = (node: ParserField, interfaceName: string) => {
    updateNode(node, () =>
      mutationRoot.deImplementInterface(node, interfaceName)
    );
  };
  const setValue = (node: ParserField, value?: string) => {
    updateNode(node, () => {
      if (!value) {
        delete node.value;
        return;
      }
      mutationRoot.setValueNode(node, value);
    });
  };
  const idempotentOperationAssign = (node: ParserField) => {
    const nodeName = node.name.toLowerCase();
    if (!(
      nodeName === "query" ||
      nodeName === "mutation" ||
      nodeName === "subscription"
    )) {
      return;
    }
    let schemaNode = allNodes.nodes.find(
      (n) => n.data.type === TypeSystemDefinition.SchemaDefinition
    );
    if (!schemaNode) {
      schemaNode = createSchemaDefinition({});
    }
    if (
      node.name.toLowerCase() === "query" &&
      !schemaNode.args.find((a) => a.name === OperationType.query)
    ) {
      schemaNode.args.push(
        createPlainField({ name: OperationType.query, type: node.name })
      );
    }
    if (
      node.name.toLowerCase() === "mutation" &&
      !schemaNode.args.find((a) => a.name === OperationType.mutation)
    ) {
      schemaNode.args.push(
        createPlainField({ name: OperationType.mutation, type: node.name })
      );
    }
    if (
      node.name.toLowerCase() === "subscription" &&
      !schemaNode.args.find((a) => a.name === OperationType.subscription)
    ) {
      schemaNode.args.push(
        createPlainField({ name: OperationType.subscription, type: node.name })
      );
    }
    tree.nodes = tree.nodes.filter(
      (n) => n.data.type !== TypeSystemDefinition.SchemaDefinition
    );
    tree.nodes.push(schemaNode);
  };
  const setOperationNode = (
    operationType: OperationType,
    node: ParserField
  ) => {
    let noSchemaDefinitionNode = true;
    tree.nodes.forEach((n) => {
      if (n.data.type === TypeSystemDefinition.SchemaDefinition) {
        noSchemaDefinitionNode = false;
        n.args = [
          ...n.args.filter((a) => a.name !== operationType),
          createPlainField({
            name: operationType,
            type: node.name,
          }),
        ];
      }
    });
    if (noSchemaDefinitionNode) {
      tree.nodes.push(
        createSchemaDefinition({
          operations: {
            [operationType]: node.name,
          },
        })
      );
    }
    setTree(tree);
  };
  const removeSchemaNodeField = (operationType: OperationType) => {
    let removeSchemaNodeDefinition = false;
    tree.nodes.forEach((n) => {
      if (n.data.type === TypeSystemDefinition.SchemaDefinition) {
        n.args = n.args.filter((a) => a.name !== operationType);
        if (n.args.length === 0) {
          removeSchemaNodeDefinition = true;
        }
      }
    });
    if (removeSchemaNodeDefinition) {
      tree.nodes = tree.nodes.filter(
        (n) =>
          n.data.type !== TypeSystemDefinition.SchemaDefinition &&
          n.data.type !== TypeSystemExtension.SchemaExtension
      );
    }
    setTree(tree);
  };
  const queryNode = useMemo(() => {
    const schemaNode = allNodes.nodes.find(
      (n) => n.data.type === TypeSystemDefinition.SchemaDefinition
    );
    const query = schemaNode?.args.find((a) => a.name === OperationType.query);
    const queryNode =
      query &&
      allNodes.nodes.find((n) => n.name === getTypeName(query.type.fieldType));
    return queryNode;
  }, [allNodes]);
  // Reference-stable (only changes when the tree changes) so it can be passed
  // as a prop to React.memo'ed canvas components without forcing re-renders.
  const getParentOfField = useCallback(
    (f: ParserField) => {
      const tName = getTypeName(f.type.fieldType);
      if (isBaseScalar(tName)) return;
      const node = allNodes.nodes.find(
        (n) => n.name === tName && !isExtensionNode(n.data.type)
      );
      return node;
    },
    [allNodes]
  );
  const focusedNode = useMemo(() => {
    if (!focusMode) return;
    return allNodes.nodes.find((n) => n.id === focusMode);
  }, [focusMode, allNodes]);
  return {
    allNodes,
    tree,
    setTree,
    libraryTree,
    setLibraryTree,
    snapshots,
    setSnapshots,
    selectedNodeId,
    setSelectedNodeId,
    setSelectedNodeIdThatWillBeAdded,
    queryNode,
    getParentOfField,
    activeNode,
    past,
    undos,
    setUndos,
    undo,
    redo,
    makeSnapshot,
    future,
    relatedNodeIdsToSelected,
    relatedToSelectedTypes,
    relatedToSelected,
    parentTypes,
    scalars,
    generateTreeFromSchema,
    readonly,
    setReadonly,
    updateNode,
    isLibrary,
    /// new mutations
    updateFieldOnNode,
    addFieldToNode,
    renameNode,
    removeNode,
    removeFieldFromNode,
    implementInterface,
    deImplementInterface,
    setValue,
    //schema
    setOperationNode,
    removeSchemaNodeField,
    idempotentOperationAssign,
    // focus
    focusMode,
    focusedNode,
    focusNode,
    exitFocus,
  };
});

export const useTreesState = useTreesStateContainer.useContainer;
export const TreesStateProvider = useTreesStateContainer.Provider;

type SnapshotType = {
  tree: ParserTree;
  selectedNodeId: SelectedNodeId;
};
