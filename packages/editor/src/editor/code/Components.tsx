import React, { useEffect, useRef } from "react";
import { Enable, Resizable, ResizeCallback } from "re-resizable";
import { MainTheme } from "@/gshared/theme/MainTheme";

export interface TitleOfPaneProps {
  children: React.ReactNode;
}
export const DynamicResize: React.FunctionComponent<{
  width: number | string;
  resizeCallback: ResizeCallback;
  disabledClass?: string;
  maxWidth?: string | number;
  minWidth?: string | number;
  enable?: Enable;
  children?: React.ReactNode;
}> = ({
  children,
  width,
  resizeCallback,
  disabledClass,
  maxWidth = "94%",
  minWidth = "90",
  enable,
}) => {
  // useRef instead of React.createRef(): ONE stable ref identity instead of
  // a fresh object every render, so the effect can depend on it safely.
  const ref = useRef<Resizable>(null);

  useEffect(() => {
    if (width !== ref.current?.state.width) {
      ref.current?.setState({
        width,
      });
    }
  }, [width, ref]);

  if (disabledClass) {
    return <div className={disabledClass}>{children}</div>;
  }

  const enableObj = {
    left: enable?.left ? enable.left : false,
    right: enable?.right ? enable.right : false,
  };
  return (
    <Resizable
      defaultSize={{
        width,
        height: "100%",
      }}
      ref={ref}
      style={{
        display: "flex",
        flexFlow: "row nowrap",
        zIndex: MainTheme.zIndex.pane,
      }}
      onResize={resizeCallback}
      maxWidth={maxWidth}
      minWidth={minWidth}
      enable={enableObj}
    >
      {children}
    </Resizable>
  );
};
