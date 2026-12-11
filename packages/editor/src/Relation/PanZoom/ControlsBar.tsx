import React, { useRef } from "react";
import { useTreesState } from "@/state/containers/trees";
import { useRelationsState } from "@/state/containers";
import styled from "@emotion/styled";
import * as vars from "@/vars";
import { TopBar } from "@/shared/components/TopBar";
import { useControls, useTransformEffect } from "react-zoom-pan-pinch";
import { NewNode } from "@/shared/components/NewNode";
import {
  Checkbox,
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
export const ControlsBar: React.FC<{
  downloadPng: () => void;
  triggerResimulation: () => void;
  title?: React.ReactNode;
}> = ({ downloadPng, title }) => {
  const { readonly, exitFocus, focusMode, focusedNode, libraryTree } =
    useTreesState();

  const { zoomIn, zoomOut } = useControls();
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

  const step = 0.2;
  return (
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
          </ZoomWrapper>
        </Stack>
      </Menu>
    </TopBar>
  );
};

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
