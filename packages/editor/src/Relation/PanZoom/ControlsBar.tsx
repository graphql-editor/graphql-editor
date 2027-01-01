import React, { useCallback, useMemo, useRef } from "react";
import { useTreesState } from "@/state/containers/trees";
import { useRelationsState } from "@/state/containers";
import styled from "@emotion/styled";
import * as vars from "@/vars";
import { TopBar } from "@/shared/components/TopBar";
import { useControls, useTransformEffect } from "react-zoom-pan-pinch";
import { NumberNode } from "graphql-editor-worker";
import { NewNode } from "@/shared/components/NewNode";
import {
  Checkbox,
  Expand,
  ImageSquareCheck,
  Minus,
  Plus,
  Button,
  Tooltip,
  Xmark,
  CodeFork,
  Stack,
} from "@aexol-studio/styling-system";
import { DOMClassNames } from "@/shared/hooks/DOMClassNames";
import { FilterNodes } from "@/shared/components/FilterNodes";
import { dataIt } from "@/Models/dataIds";
import { InteractiveButton } from "@/shared/components/Interactive";
import { getNodesBounds, MAX_SCALE } from "@/Relation/PanZoom/Minimap";

const FIT_PADDING_PX = 40;
// Matches Minimap's MIN_SCALE (0.05): large realistic schemas need ~0.05
// to fit vertically without clipping. Kept local so Minimap stays untouched.
const FIT_MIN_SCALE = 0.05;

export const ControlsBar: React.FC<{
  downloadPng: () => void;
  triggerResimulation: () => void;
  title?: React.ReactNode;
  nodes?: NumberNode[];
}> = ({ downloadPng, title, nodes }) => {
  const {
    readonly,
    exitFocus,
    focusMode,
    focusedNode,
    libraryTree,
    selectedNodeId,
    relatedToSelectedTypes,
  } = useTreesState();

  const { zoomIn, zoomOut, setTransform, instance } = useControls();
  // Live zoom indicator: react-zoom-pan-pinch fires the transform effect on
  // every zoom/pan/reset, so the label tracks the real scale without
  // re-rendering the whole bar. This is the single authoritative writer of
  // the label: every PanZoom instance renders its own ControlsBar, so the
  // ref always points at the span of THIS instance's transform context
  // (no parentClass DOM query needed). The span keeps its DOMClassNames
  // class for styling/tests.
  const zoomLabelRef = useRef<HTMLSpanElement>(null);
  useTransformEffect((r) => {
    const pct = `${Math.round(r.state.scale * 100)}%`;
    if (zoomLabelRef.current && zoomLabelRef.current.textContent !== pct) {
      zoomLabelRef.current.textContent = pct;
    }
  });
  const { fieldsOn, setFieldsOn, libraryNodesOn, setLibraryNodesOn } =
    useRelationsState();
  const fitSelectionNodes = useMemo(() => {
    const selectedId = selectedNodeId?.value?.id;
    if (!selectedId || !nodes?.length) return undefined;
    const selected = nodes.find(
      (n) => n.id === selectedId || n.parserField.id === selectedId
    );
    if (!selected) return undefined;
    const relatedIds = new Set(
      relatedToSelectedTypes(selected.parserField).map((r) => r.id)
    );
    relatedIds.add(selected.parserField.id);
    const selectionNodes = nodes.filter(
      (n) => relatedIds.has(n.id) || relatedIds.has(n.parserField.id)
    );
    return selectionNodes.length ? selectionNodes : undefined;
  }, [nodes, relatedToSelectedTypes, selectedNodeId]);
  const fitLabel = fitSelectionNodes ? "Fit selection" : "Fit to view";

  const fitToView = useCallback(() => {
    const wrapper = instance.wrapperComponent;
    if (!wrapper || !nodes?.length) return;
    const targetNodes = fitSelectionNodes ?? nodes;
    const bounds = getNodesBounds(targetNodes);
    if (!bounds) return;
    const size = wrapper.getBoundingClientRect();
    const boxW = Math.max(bounds.maxX - bounds.minX, 1);
    const boxH = Math.max(bounds.maxY - bounds.minY, 1);
    const availableW = Math.max(size.width - 2 * FIT_PADDING_PX, 1);
    const availableH = Math.max(size.height - 2 * FIT_PADDING_PX, 1);
    const scale = Math.min(
      Math.max(Math.min(availableW / boxW, availableH / boxH), FIT_MIN_SCALE),
      MAX_SCALE
    );
    const centerX = (bounds.minX + bounds.maxX) / 2;
    const centerY = (bounds.minY + bounds.maxY) / 2;
    setTransform(
      size.width / 2 - centerX * scale,
      size.height / 2 - centerY * scale,
      scale,
      200,
      "easeOut"
    );
  }, [fitSelectionNodes, instance, nodes, setTransform]);

  const step = 0.2;
  return (
    <ToolbarHost>
      <TopBar>
        <Menu>
          <Stack align="center" gap={"1rem"}>
            {focusMode && (
              <Button
                {...dataIt("defocus")}
                size="small"
                onClick={() => exitFocus()}
                endAdornment={<Xmark />}
              >
                <SpanFlow>{focusedNode?.name}</SpanFlow>
              </Button>
            )}
            {!readonly && !focusMode && <NewNode />}
            {title}
          </Stack>
          <Stack align="center" gap={"1rem"}>
            {!!libraryTree.nodes.length && (
              <Checkbox
                {...dataIt("libraryNodes")}
                label="library nodes"
                labelPosition="start"
                onChange={() => setLibraryNodesOn(!libraryNodesOn)}
                checked={libraryNodesOn}
                wrapperCss={{ fontWeight: 300 }}
              />
            )}
            <FilterNodes />
            <Tooltip title="Relations only" position="left-bottom">
              <IconWrapper
                {...dataIt("relationsOnly")}
                active={!fieldsOn}
                aria-label={fieldsOn ? "Show relations only" : "Show all nodes"}
                onClick={() => {
                  setFieldsOn(!fieldsOn);
                }}
              >
                <CodeFork />
              </IconWrapper>
            </Tooltip>
            <Tooltip title="Export to png" position="left-bottom">
              <IconWrapper
                {...dataIt("export")}
                aria-label="Export to png"
                onClick={() => downloadPng()}
              >
                <ImageSquareCheck />
              </IconWrapper>
            </Tooltip>
            <ZoomWrapper>
              <IconWrapper aria-label="Zoom out" onClick={() => zoomOut(step)}>
                <Minus />
              </IconWrapper>
              <Tooltip
                position="left-bottom"
                title="Click ctrl/cmd + scroll mouse to zoom"
              >
                <TooltippedZoom {...dataIt("zoom")}>
                  <span
                    ref={zoomLabelRef}
                    className={`${DOMClassNames.topBarZoom}`}
                  >
                    100%
                  </span>
                </TooltippedZoom>
              </Tooltip>
              <IconWrapper aria-label="Zoom in" onClick={() => zoomIn(step)}>
                <Plus />
              </IconWrapper>
              <Tooltip title={fitLabel} position="left-bottom">
                <IconWrapper aria-label={fitLabel} onClick={fitToView}>
                  <Expand />
                </IconWrapper>
              </Tooltip>
            </ZoomWrapper>
          </Stack>
        </Menu>
      </TopBar>
    </ToolbarHost>
  );
};

// TopBar owns a 60px height; align the ControlsBar instance to the 8pt grid
// (7 x 8 = 56px) without altering the shared TopBar used elsewhere.
const ToolbarHost = styled.div`
  & > div {
    height: 56px;
    box-sizing: border-box;
  }
`;

const SpanFlow = styled.span`
  max-width: 150px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  text-transform: none;
`;
const TooltippedZoom = styled.div`
  position: relative;
  font-size: ${({ theme }) => theme.fontSize.body};
  font-weight: 500;
  background: transparent;
  width: 4ch;
  border: 0;
  text-align: center;
  color: ${({ theme }) => theme.text.default};
  cursor: pointer;
  border-radius: 4px;
  display: flex;
  justify-content: center;
  align-items: center;
`;
const IconWrapper = styled(InteractiveButton)<{ active?: boolean }>`
  position: relative;
  font-size: ${({ theme }) => theme.fontSize.caption};
  font-weight: 500;
  color: ${({ theme, active }) =>
    active ? theme.text.active : theme.text.disabled};
  display: flex;
  user-select: none;
  transition: ${vars.transition};
  :hover {
    color: ${({ theme }) => theme.text.active};
  }
`;

const ZoomWrapper = styled.div`
  align-self: center;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: ${({ theme }) => theme.space.xxs} ${({ theme }) => theme.space.md};
  background-color: ${({ theme }) => theme.neutrals.L7};
  border-color: ${({ theme }) => theme.neutrals.L2};
  border-style: solid;
  border-width: 1px;
  border-radius: ${(p) => p.theme.border.primary.radius};
  gap: ${({ theme }) => theme.space.sm};
  font-family: ${({ theme }) => theme.fontFamilySans};
`;

const Menu = styled.div`
  display: flex;
  font-family: ${({ theme }) => theme.fontFamilySans};
  gap: 1rem;
  align-items: center;
  position: relative;
  justify-content: space-between;
  width: 100%;
`;
