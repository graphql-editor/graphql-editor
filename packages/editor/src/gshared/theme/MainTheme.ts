import { ITheme } from "@aexol-studio/styling-system";

export const MainTheme = {
  base: "vs-dark",
  shadow: "#00000022 2px 2px 14px",
  /**
   * Elevation recipe for canvas cards and floating surfaces.
   * rest: subtle shadow at rest; hover: slightly stronger on hover;
   * selected: strongest, paired with the selection ring.
   */
  shadows: {
    rest: "0 1px 3px rgba(0, 0, 0, 0.25)",
    hover: "0 3px 10px rgba(0, 0, 0, 0.35)",
    selected: "0 6px 20px rgba(0, 0, 0, 0.45)",
  },
  /**
   * Stacking scale. Replaces the ad-hoc numeric z-index literals that used
   * to be scattered across components (1, 2, 4, 10). Relative order is
   * preserved: base < raised < floating < top.
   */
  zIndex: {
    /** In-canvas content (node cards, node panes, in-canvas icons). */
    base: 1,
    /** Bars, sidebars, sticky headers, overlays above the canvas. */
    raised: 2,
    /** Resizable code-pane splitter surfaces. */
    pane: 3,
    /** Menus, opened-node layers, dropdown surfaces. */
    floating: 4,
    /** Popovers that must sit above everything inside a node. */
    top: 10,
  },
  /**
   * Spacing scale. Covers the magic paddings/margins previously used
   * ad-hoc (4/6/8/12/16/20/30px) so components can reference theme.space.*
   */
  space: {
    xxs: "4px",
    xs: "6px",
    sm: "8px",
    md: "12px",
    lg: "16px",
    xl: "20px",
    xxl: "30px",
  },
  /**
   * Typography scale. Maps the previously raw font-sizes:
   * 12px -> caption, 14px -> body, 16px -> bodyLarge,
   * and a named display token (~20px) for node titles.
   */
  fontSize: {
    caption: "12px",
    body: "14px",
    bodyLarge: "16px",
    display: "20px",
  },
  colors: {
    type: "#1F8EFE",
    union: "#8F70FD",
    input: "#FF8143",
    scalar: "#4ABB8B",
    interface: "#D73775",
    enum: "#A1D835",
    directive: "#F54747",
    extend: "#6E7578",
  },
  fontFamily: `'Fira Mono', 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', 'source-code-pro', monospace`,
  fontFamilySans: `'Fira Sans', 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', 'source-code-pro', monospace`,
};

type MainThemeType = typeof MainTheme;

export type EditorTheme = ITheme & MainThemeType;
