import React from "react";
import * as monaco from "monaco-editor";
import {
  DecorationsSource,
  DefinitionSource,
  DiagnosticsSource,
  EditorAction,
  HoverSource,
} from "./utils";
import { EnrichedLanguageService } from "./EnrichedLanguageService";
import { GraphQLError, GraphQLSchema } from "graphql";
import { GraphQLEditorWorker } from "graphql-editor-worker";
import { monacoSetDecorations } from "@/editor/code/monaco/decorations";
import { useTheme } from "@/state/containers";
import {
  CompletionItem,
  ContextTokenForCodeMirror,
  getAutocompleteSuggestions,
  IRange,
  Maybe,
} from "graphql-language-service";
import { PassedSchema } from "@/Models";
import { EditorError } from "graphql-editor-worker/lib/validation";
import { SchemaEditorApi } from "./use-schema-services";
import { emptyLocation, locToRange } from "./utils";

export type SchemaServicesOptions = {
  schema?: PassedSchema;
  gql?: string;
  hoverProviders?: HoverSource[];
  definitionProviders?: DefinitionSource[];
  diagnosticsProviders?: DiagnosticsSource[];
  decorationsProviders?: DecorationsSource[];
  actions?: EditorAction[];
  select?: (name?: Maybe<string>) => void;
  onBlur?: (value: string) => void;
  onLanguageServiceReady?: (languageService: EnrichedLanguageService) => void;
  onSchemaChange?: (schema: GraphQLSchema, sdl: string) => void;
  onSchemaError?: (
    errors: [GraphQLError],
    sdl: string,
    languageService: EnrichedLanguageService
  ) => void;
  sharedLanguageService?: EnrichedLanguageService;
  keyboardShortcuts?: (
    editorInstance: monaco.editor.IStandaloneCodeEditor,
    monacoInstance: typeof monaco
  ) => monaco.editor.IActionDescriptor[];
};

const compileSchema = ({
  schema,
  libraries,
}: {
  schema: string;
  libraries?: string;
}) => {
  return [schema, libraries || ""].join("\n");
};

export const useGqlServices = (options: SchemaServicesOptions = {}) => {
  const [editorRef, setEditor] =
    React.useState<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [internalCodeErrors, setInternalCodeErrors] = React.useState<
    EditorError[]
  >([]);
  // The decoration id list is pure delta bookkeeping for monaco's
  // deltaDecorations — it never drives rendering — so it lives in a ref:
  // listing it as an effect dep would re-run the decoration pass on every
  // id update (monaco mints new ids each pass → feedback loop), and the
  // state version pointlessly re-rendered the editor on every pass.
  const decorationIdsRef = React.useRef<string[]>([]);
  const [monacoRef, setMonaco] = React.useState<typeof monaco | null>(null);
  const { theme } = useTheme();
  const languageService = React.useMemo(
    () =>
      options.sharedLanguageService ||
      new EnrichedLanguageService({
        schemaString: options.schema
          ? compileSchema({
              libraries: options.schema.libraries,
              schema: options.schema.code,
            })
          : undefined,
        schemaConfig: {
          buildSchemaOptions: {
            assumeValid: true,
            assumeValidSDL: true,
          },
        },
      }),
    // options.schema subsumes the .libraries/.code members: every schema
    // change produces a new PassedSchema object (spread pattern in callers).
    [options.schema, options.sharedLanguageService]
  );

  React.useEffect(() => {
    if (monacoRef && editorRef) {
      if (options.keyboardShortcuts) {
        for (const action of options.keyboardShortcuts(editorRef, monacoRef)) {
          editorRef.addAction(action);
        }
      }
      for (const action of options.actions || []) {
        editorRef.addAction({
          id: action.id,
          label: action.label,
          keybindings: action.keybindings,
          contextMenuGroupId: action.contextMenuGroupId || "navigation",
          contextMenuOrder: action.contextMenuOrder,
          run: async (editor) => {
            const model = editor.getModel();
            const position = editor.getPosition();

            if (model && position) {
              const bridge = await languageService
                .buildBridgeForProviders(model, position)
                .catch(() => {
                  //noop
                });

              if (bridge) {
                action.onRun({ editor: editorRef, monaco: monacoRef, bridge });
              }
            }
          },
        });
      }

      const handler = languageService.getModelChangeHandler();
      handler(
        editorRef,
        monacoRef,
        options.diagnosticsProviders || [],
        options.decorationsProviders || []
      );
      const completionProviderDisposable =
        monacoRef.languages.registerCompletionItemProvider("graphql", {
          provideCompletionItems: async (
            model: monaco.editor.IReadOnlyModel,
            position: monaco.Position,
            _context: monaco.languages.CompletionContext,
            _token: monaco.CancellationToken
          ) => {
            const bridge = await languageService
              .buildBridgeForProviders(model, position)
              .catch(() => {
                //noop
              });
            if (bridge) {
              const suggestions = getAutocompleteSuggestions(
                bridge.schema as GraphQLSchema,
                bridge.document,
                bridge.position,
                bridge.token as ContextTokenForCodeMirror
              );
              return {
                suggestions: suggestions.map((s) => toCompletion(s)),
              };
            }
            return { suggestions: [] };
          },
        });

      const definitionProviderDisposable =
        monacoRef.languages.registerDefinitionProvider(
          "graphql",
          languageService.getDefinitionProvider(
            options.definitionProviders || []
          )
        );

      const hoverDisposable = monacoRef.languages.registerHoverProvider(
        "graphql",
        languageService.getHoverProvider(options.hoverProviders || [])
      );
      return () => {
        completionProviderDisposable && completionProviderDisposable.dispose();
        hoverDisposable && hoverDisposable.dispose();
        definitionProviderDisposable && definitionProviderDisposable.dispose();
      };
    }

    return () => {};
    // Provider registration must re-run when the language service is
    // recreated (schema change); otherwise completion/definition/hover
    // providers would keep serving diagnostics from a STALE service.
    // The remaining omitted reads (options.select, selectedNodeId.name) are
    // consumer callbacks / live cursor-event reads — adding them would
    // re-register ALL providers on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    languageService,
    editorRef,
    monacoRef,
    options.keyboardShortcuts,
    options.actions,
    options.diagnosticsProviders,
    options.decorationsProviders,
    options.definitionProviders,
    options.hoverProviders,
  ]);

  React.useEffect(() => {
    if (internalCodeErrors && editorRef && monacoRef) {
      const newDecorationIds = monacoSetDecorations(theme)({
        codeErrors: internalCodeErrors,
        decorationIds: decorationIdsRef.current,
        m: monacoRef,
        monacoGql: editorRef,
      });
      decorationIdsRef.current = newDecorationIds;
    }
  }, [editorRef, monacoRef, internalCodeErrors, theme]);

  return {
    codeErrors: internalCodeErrors,
    setEditor,
    setMonaco,
    editorRef,
    monacoRef,
    languageService,
    setSchema: (newValue: string) => {
      const fullSchema = compileSchema({ ...options, schema: newValue });
      return languageService.trySchema(fullSchema);
    },
    onValidate: () => {
      const currentValue = editorRef?.getModel()?.getValue();
      if (currentValue) {
        GraphQLEditorWorker.validate(
          currentValue,
          options.schema?.libraries
        ).then((errors) => {
          setInternalCodeErrors(errors);
        });
      }
    },
    editorApi: {
      jumpToType: async (typeName: string) => {
        try {
          const schema =
            languageService.schema || (await languageService.getSchema());
          if (schema) {
            const type = schema.getType(typeName);
            if (type?.astNode?.loc) {
              const range = locToRange(type.astNode.loc);
              editorRef?.revealPositionInCenter(
                { column: 0, lineNumber: range.startLineNumber },
                0
              );
            }
          }
        } catch {
          //noop
        }
      },
      deselect: () => {
        editorRef?.setSelection(emptyLocation);
      },
      jumpToError: (lineNumber: number) => {
        editorRef?.setSelection({
          startLineNumber: lineNumber,
          endLineNumber: lineNumber,
          endColumn: 1000,
          startColumn: 0,
        });
        editorRef?.revealPositionInCenter(
          {
            column: 0,
            lineNumber: lineNumber,
          },
          0
        );
      },
    } as SchemaEditorApi,
  };
};

export function toMonacoRange(range: IRange): monaco.IRange {
  return {
    startLineNumber: range.start.line + 1,
    startColumn: range.start.character + 1,
    endLineNumber: range.end.line + 1,
    endColumn: range.end.character + 1,
  };
}
export function toCompletion(
  entry: CompletionItem,
  range?: IRange
): monaco.languages.CompletionItem {
  const results: monaco.languages.CompletionItem = {
    label: entry.label,
    insertText: entry.insertText ?? entry.label,
    insertTextRules:
      monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
    sortText: entry.sortText,
    filterText: entry.filterText,
    documentation: entry.documentation,
    detail: entry.detail,
    // @ts-expect-error monaco range mapping is not nominally typed against this entry shape
    range: range ? toMonacoRange(range) : undefined,
    kind: entry.kind!,
  };

  if (entry.command) {
    results.command = { ...entry.command, id: entry.command.command };
  }

  return results;
}

export enum CompletionItemKind {
  Text = 1,
  Method = 2,
  Function = 3,
  Constructor = 4,
  Field = 5,
  Variable = 6,
  Class = 7,
  Interface = 8,
  Module = 9,
  Property = 10,
  Unit = 11,
  Value = 12,
  Enum = 13,
  Keyword = 14,
  Snippet = 15,
  Color = 16,
  File = 17,
  Reference = 18,
  Folder = 19,
  EnumMember = 20,
  Constant = 21,
  Struct = 22,
  Event = 23,
  Operator = 24,
  TypeParameter = 25,
}

export function toCompletionItemKind(
  kind: CompletionItemKind
): monaco.languages.CompletionItemKind {
  return kind in kindMap
    ? kindMap[kind]
    : monaco.languages.CompletionItemKind.Text;
}

const kindMap: Record<CompletionItemKind, monaco.languages.CompletionItemKind> =
  {
    [CompletionItemKind.Text]: monaco.languages.CompletionItemKind.Text,
    [CompletionItemKind.Method]: monaco.languages.CompletionItemKind.Method,
    [CompletionItemKind.Function]: monaco.languages.CompletionItemKind.Function,
    [CompletionItemKind.Constructor]:
      monaco.languages.CompletionItemKind.Constructor,
    [CompletionItemKind.Field]: monaco.languages.CompletionItemKind.Field,
    [CompletionItemKind.Variable]: monaco.languages.CompletionItemKind.Variable,
    [CompletionItemKind.Class]: monaco.languages.CompletionItemKind.Class,
    [CompletionItemKind.Interface]:
      monaco.languages.CompletionItemKind.Interface,
    [CompletionItemKind.Module]: monaco.languages.CompletionItemKind.Module,
    [CompletionItemKind.Property]: monaco.languages.CompletionItemKind.Property,
    [CompletionItemKind.Unit]: monaco.languages.CompletionItemKind.Unit,
    [CompletionItemKind.Value]: monaco.languages.CompletionItemKind.Value,
    [CompletionItemKind.Enum]: monaco.languages.CompletionItemKind.Enum,
    [CompletionItemKind.Keyword]: monaco.languages.CompletionItemKind.Keyword,
    [CompletionItemKind.Snippet]: monaco.languages.CompletionItemKind.Snippet,
    [CompletionItemKind.Color]: monaco.languages.CompletionItemKind.Color,
    [CompletionItemKind.File]: monaco.languages.CompletionItemKind.File,
    [CompletionItemKind.Reference]:
      monaco.languages.CompletionItemKind.Reference,
    [CompletionItemKind.Folder]: monaco.languages.CompletionItemKind.Folder,
    [CompletionItemKind.EnumMember]:
      monaco.languages.CompletionItemKind.EnumMember,
    [CompletionItemKind.Constant]: monaco.languages.CompletionItemKind.Constant,
    [CompletionItemKind.Struct]: monaco.languages.CompletionItemKind.Struct,
    [CompletionItemKind.Event]: monaco.languages.CompletionItemKind.Event,
    [CompletionItemKind.Operator]: monaco.languages.CompletionItemKind.Operator,
    [CompletionItemKind.TypeParameter]:
      monaco.languages.CompletionItemKind.TypeParameter,
  };
