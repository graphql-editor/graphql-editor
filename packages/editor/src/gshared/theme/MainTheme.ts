import { ITheme } from "@aexol-studio/styling-system";
import { themeColors } from "@aexol-studio/styling-system";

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
  /** Neutral graphite elevation recipe for light themes. */
  shadowsLight: {
    rest: "0 1px 3px rgba(20, 20, 22, 0.08)",
    hover: "0 3px 10px rgba(20, 20, 22, 0.12)",
    selected: "0 6px 20px rgba(20, 20, 22, 0.16)",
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
   * Spacing scale on a strict 8pt baseline (4px half-step for fine typography).
   * Components reference theme.space.* instead of ad-hoc literals.
   */
  space: {
    xxs: "4px",
    xs: "8px",
    sm: "12px",
    md: "16px",
    lg: "24px",
    xl: "32px",
    xxl: "48px",
  },
  /**
   * Typography scale. Maps the previously raw font-sizes:
   * 12px -> caption, 14px -> body, 16px -> bodyLarge,
   * and a named display token (24px = 3 x 8) for headings.
   */
  fontSize: {
    caption: "12px",
    body: "14px",
    bodyLarge: "16px",
    display: "24px",
  },
  /**
   * Dark-theme GraphQL type palette. Equalized lightness/chroma; every color
   * meets WCAG AA (>=4.5:1) against the dark node card and header surfaces.
   */
  colors: {
    type: "#4C9AFF",
    union: "#A78BFA",
    input: "#E8844A",
    scalar: "#3FB984",
    interface: "#E86B9E",
    enum: "#A6C93F",
    directive: "#E86363",
    extend: "#8A929C",
  },
  /**
   * Light-theme GraphQL type palette. Equalized lightness/chroma; every color
   * meets WCAG AA (>=4.5:1) against the light card, header and canvas surfaces.
   */
  lightColors: {
    type: "#0B63C5",
    union: "#6743C0",
    input: "#B04A14",
    scalar: "#157A52",
    interface: "#AD215B",
    enum: "#5C7000",
    directive: "#BE2D2D",
    extend: "#555B63",
  },
  fontFamily: `'Fira Mono', 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', 'source-code-pro', monospace`,
  fontFamilySans: `'Fira Sans', 'Monaco', 'Menlo', 'Ubuntu Mono', 'Consolas', 'source-code-pro', monospace`,
};

type MainThemeType = typeof MainTheme;

export type EditorTheme = ITheme & MainThemeType;

export type NodeTypeColorKey = keyof typeof MainTheme.colors;

/**
 * Strict neutral graphite/grey ramps for editor chrome. Replaces the
 * blue-purple base neutrals so toolbars, sidebars, menus and Monaco share
 * the same objective substrate as canvas node cards.
 */
const SWISS_NEUTRALS = {
  dark: {
    L1: "#8C8C92",
    // Tooltip / menu-hover surface: 6.93:1 with text.active (#E4E4E6),
    // 4.57:1 with content.standalone.active (#B5B9D8); b-r = 6 (neutral graphite).
    L2: "#4A4A50",
    L3: "#5C5C62",
    L4: "#35353A",
    L5: "#212125",
    L6: "#1B1B1E",
    L7: "#141416",
    L8: "#0D0D0F",
  },
  light: {
    L1: "#8E8E94",
    L2: "#A8A8AE",
    L3: "#C0C0C6",
    L4: "#CECED2",
    L5: "#E8E8EC",
    L6: "#F2F2F3",
    L7: "#F8F8F9",
    L8: "#FFFFFF",
  },
} as const;

const SWISS_TEXT = {
  dark: {
    active: "#E4E4E6",
    // 4.69:1 even on the L4 hover surface, >=5.7:1 on all other dark neutrals.
    default: "#A0A0A6",
    disabled: "#5C5C62",
    // Menu titles sit on L4 (#35353A); brand themes leave this blue-tinted.
    contrast: "#E4E4E6",
  },
  light: {
    active: "#29292D",
    // 4.57:1 even on the L4 border/hover surface, >=5.8:1 on lighter neutrals.
    default: "#57575D",
    disabled: "#8A8A90",
    // Menu titles sit on L4 (#CECED2); base light contrast is white (1.55:1).
    contrast: "#29292D",
  },
} as const;

const SWISS_ACCENT_L2 = {
  dark: "#4C9AFF",
  light: "#0B63C5",
} as const;

const nodeTypeColorKeys = Object.keys(MainTheme.colors) as NodeTypeColorKey[];

/**
 * Maps built-in GraphQL type names to their canonical palette key. Any other
 * (user-defined) type name is hashed deterministically into the same palette,
 * so accents for hover borders, selection rings and edges are always visible.
 * Kind icons/labels are derived separately from the GraphQL definition kind.
 */
export const getNodeTypeColorKey = (name?: string): NodeTypeColorKey => {
  if (
    name &&
    (Object.prototype.hasOwnProperty.call(MainTheme.colors, name) ||
      Object.prototype.hasOwnProperty.call(MainTheme.lightColors, name))
  ) {
    return name as NodeTypeColorKey;
  }
  if (!name) return "type";
  let hash = 5381;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) + hash + name.charCodeAt(i)) | 0;
  }
  return nodeTypeColorKeys[Math.abs(hash) % nodeTypeColorKeys.length];
};

type RGB = [number, number, number];
type RGBA = [number, number, number, number];

const clamp01 = (value: number): number =>
  Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0;
const clampByte = (value: number): number =>
  Math.min(255, Math.max(0, Math.round(value)));
const parseAlpha = (value: string): number =>
  value.endsWith("%") ? Number(value.slice(0, -1)) / 100 : Number(value);

// Common CSS color keywords (including `transparent`), so theme tokens that
// use names resolve deterministically without relying on DOM APIs.
const NAMED_COLORS: Record<string, RGBA> = {
  transparent: [0, 0, 0, 0],
  black: [0, 0, 0, 1],
  white: [255, 255, 255, 1],
  red: [255, 0, 0, 1],
  green: [0, 128, 0, 1],
  blue: [0, 0, 255, 1],
  gray: [128, 128, 128, 1],
  grey: [128, 128, 128, 1],
  silver: [192, 192, 192, 1],
  navy: [0, 0, 128, 1],
  teal: [0, 128, 128, 1],
  purple: [128, 0, 128, 1],
  maroon: [128, 0, 0, 1],
  olive: [128, 128, 0, 1],
  lime: [0, 255, 0, 1],
  aqua: [0, 255, 255, 1],
  cyan: [0, 255, 255, 1],
  fuchsia: [255, 0, 255, 1],
  magenta: [255, 0, 255, 1],
  yellow: [255, 255, 0, 1],
  orange: [255, 165, 0, 1],
  rebeccapurple: [102, 51, 153, 1],
};

const hslToRgb = (h: number, s: number, l: number): RGB => {
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const hueToRgb = (t: number): number => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  return [
    Math.round(hueToRgb(h + 1 / 3) * 255),
    Math.round(hueToRgb(h) * 255),
    Math.round(hueToRgb(h - 1 / 3) * 255),
  ];
};

const parseColor = (color?: string): RGBA | undefined => {
  if (!color) return undefined;
  const hex = color.trim();
  const key = hex.toLowerCase();
  const named = Object.prototype.hasOwnProperty.call(NAMED_COLORS, key)
    ? NAMED_COLORS[key]
    : undefined;
  if (named) return named;
  const shortMatch = /^#([0-9a-f]{3,4})$/i.exec(hex);
  if (shortMatch) {
    const digits = shortMatch[1];
    const channel = (d: string) => parseInt(d + d, 16);
    return [
      channel(digits[0]),
      channel(digits[1]),
      channel(digits[2]),
      digits[3] ? channel(digits[3]) / 255 : 1,
    ];
  }
  const hexMatch = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(hex);
  if (hexMatch) {
    return [
      parseInt(hexMatch[1].slice(0, 2), 16),
      parseInt(hexMatch[1].slice(2, 4), 16),
      parseInt(hexMatch[1].slice(4, 6), 16),
      hexMatch[2] ? parseInt(hexMatch[2], 16) / 255 : 1,
    ];
  }
  const rgbMatch =
    /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})(?:\s*[,/]\s*(\d*\.?\d+%?))?\s*\)$/i.exec(
      hex
    );
  if (rgbMatch) {
    return [
      clampByte(Number(rgbMatch[1])),
      clampByte(Number(rgbMatch[2])),
      clampByte(Number(rgbMatch[3])),
      clamp01(rgbMatch[4] === undefined ? 1 : parseAlpha(rgbMatch[4])),
    ];
  }
  const hslMatch =
    /^hsla?\(\s*(\d*\.?\d+)(?:deg)?\s*[,\s]\s*(\d*\.?\d+)%\s*[,\s]\s*(\d*\.?\d+)%(?:\s*[,/]\s*(\d*\.?\d+%?))?\s*\)$/i.exec(
      hex
    );
  if (hslMatch) {
    const hue = (((Number(hslMatch[1]) % 360) + 360) % 360) / 360;
    const alpha = hslMatch[4] === undefined ? 1 : parseAlpha(hslMatch[4]);
    return [
      ...hslToRgb(
        hue,
        clamp01(Number(hslMatch[2]) / 100),
        clamp01(Number(hslMatch[3]) / 100)
      ),
      clamp01(alpha),
    ];
  }
  return undefined;
};

// Luminance/contrast checks need an opaque surface color; transparent or
// semi-transparent tokens cannot be treated as their raw RGB values.
const parseOpaqueColor = (color?: string): RGB | undefined => {
  const rgba = parseColor(color);
  return rgba && rgba[3] >= 0.99 ? [rgba[0], rgba[1], rgba[2]] : undefined;
};

const relativeLuminance = (rgb: RGB): number => {
  const [r, g, b] = rgb.map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (a: RGB, b: RGB): number => {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

const blend = (a: RGB, b: RGB, weight: number): RGB =>
  a.map((channel, i) =>
    Math.round(channel * (1 - weight) + b[i] * weight)
  ) as RGB;

const withAlpha = (color: string, alpha: number): string => {
  const rgba = parseColor(color);
  return rgba
    ? `rgba(${rgba[0]}, ${rgba[1]}, ${rgba[2]}, ${clamp01(alpha * rgba[3])})`
    : color;
};

/**
 * Detects light themes from the luminance of the neutral surface tokens, so
 * custom themes and `themeColors("graphqleditor", "light")` work without
 * having to flag the theme manually.
 */
export const isLightTheme = (theme: EditorTheme): boolean => {
  const candidates = [
    theme?.neutrals?.L6,
    theme?.neutrals?.L5,
    theme?.neutrals?.L7,
    theme?.background?.default,
  ];
  for (const candidate of candidates) {
    const rgb = parseOpaqueColor(candidate);
    if (rgb) return relativeLuminance(rgb) > 0.45;
  }
  return false;
};

/**
 * Applies the Swiss Grid Purism neutral chrome tokens to any composed theme,
 * preserving every other token (including custom typography and palettes).
 * Idempotent: mode detection uses the luminance of the existing neutrals.
 */
export const withSwissNeutrals = (theme: EditorTheme): EditorTheme => {
  const light = isLightTheme(theme);
  return {
    ...theme,
    neutrals: { ...SWISS_NEUTRALS[light ? "light" : "dark"] },
    divider: {
      ...theme.divider,
      main: SWISS_NEUTRALS[light ? "light" : "dark"].L4,
    },
    accent: {
      ...theme.accent,
      L2: SWISS_ACCENT_L2[light ? "light" : "dark"],
    },
    text: {
      ...theme.text,
      ...SWISS_TEXT[light ? "light" : "dark"],
    },
  };
};

/**
 * Single source of truth for the default editor theme. Callers that pass an
 * explicit `theme` prop bypass this helper and keep full control of their
 * palette.
 */
export const defaultEditorTheme = (
  mode: "dark" | "light" = "dark",
  overrides?: Partial<EditorTheme>
): EditorTheme =>
  withSwissNeutrals({
    ...MainTheme,
    ...themeColors("graphqleditor", mode),
    ...overrides,
  });

/** Resolves the WCAG-AA accent color for a node type from the active theme. */
export const getNodeTypeAccent = (
  theme: EditorTheme,
  name?: string
): string => {
  const key = getNodeTypeColorKey(name);
  const light = isLightTheme(theme);
  const palette = light
    ? theme?.lightColors || MainTheme.lightColors
    : theme?.colors || MainTheme.colors;
  const fallback = light ? MainTheme.lightColors : MainTheme.colors;
  return palette[key] || fallback[key] || theme?.accent?.L2 || fallback.type;
};

export interface NodeSurfaceTokens {
  /** Canvas behind node cards. */
  canvas: string;
  /** Node card background. */
  card: string;
  /** Header band background. */
  header: string;
  /** Card/header border, >=1.4:1 against the canvas. */
  border: string;
  shadows: typeof MainTheme.shadows;
}

/**
 * Objective neutral substrate for canvas cards. Fixed graphite/grey tokens
 * intentionally bypass the blue-purple cast of the base theme's neutrals;
 * the `theme` argument remains part of the API for elevation overrides.
 */
export const getNodeSurfaceTokens = (theme: EditorTheme): NodeSurfaceTokens => {
  if (isLightTheme(theme)) {
    return {
      canvas: "#F2F2F3",
      card: "#FFFFFF",
      header: "#F8F8F9",
      // #CECED2 gives 1.40:1 against the #F2F2F3 canvas (>=1.4:1 requirement).
      border: "#CECED2",
      shadows: theme?.shadowsLight || MainTheme.shadowsLight,
    };
  }
  return {
    canvas: "#141416",
    card: "#1B1B1E",
    header: "#212125",
    border: "#35353A",
    shadows: theme?.shadows || MainTheme.shadows,
  };
};

export interface NodePillColors {
  /** Raw accent used for icons and highlights. */
  accent: string;
  /** Readable (>=4.6:1 on the tinted background) pill text color. */
  foreground: string;
  /** Explicit border color derived from the accent. */
  border: string;
  /** Accent tint background. */
  tint: string;
}

/**
 * Pill recipe: accent tint background, explicit accent border and a
 * foreground derived from the accent (nudged toward black/white as needed)
 * so text always clears WCAG AA on the tinted surface.
 */
export const getNodePillColors = (
  theme: EditorTheme,
  key: NodeTypeColorKey,
  tintAlpha = 0.18
): NodePillColors => {
  const accent = getNodeTypeAccent(theme, key);
  const light = isLightTheme(theme);
  const safeTintAlpha = Number.isFinite(tintAlpha) ? clamp01(tintAlpha) : 0.18;
  const card = parseOpaqueColor(getNodeSurfaceTokens(theme).card) || [
    255, 255, 255,
  ];
  const accentRgba = parseColor(accent);
  const accentRgb = parseOpaqueColor(accent) || card;
  const effectiveTint = safeTintAlpha * (accentRgba ? accentRgba[3] : 1);
  const tintRgb = blend(card, accentRgb, effectiveTint);
  const towards = light ? ([0, 0, 0] as RGB) : ([255, 255, 255] as RGB);
  let foreground = accentRgb;
  for (let step = 1; step <= 20; step++) {
    foreground = blend(accentRgb, towards, step / 20);
    if (contrastRatio(foreground, tintRgb) >= 4.6) break;
  }
  return {
    accent,
    foreground: `rgb(${foreground[0]}, ${foreground[1]}, ${foreground[2]})`,
    border: withAlpha(accent, 0.65),
    tint: withAlpha(accent, safeTintAlpha),
  };
};

export interface NodeSurfaceOptions {
  theme: EditorTheme;
  nodeType?: string;
  isLibrary?: boolean;
  selected?: boolean;
}

/**
 * Shared surface recipe for canvas node cards and the expanded ActiveNode card.
 * Exposes `--node-accent` so child elements (kind label, kind icon) pick up
 * the exact same type accent as hover/selection states.
 */
export const nodeSurface = ({
  theme,
  nodeType,
  isLibrary = false,
  selected = false,
}: NodeSurfaceOptions): string => {
  const surface = getNodeSurfaceTokens(theme);
  return `
  background-color: ${surface.card};
  color: ${theme.text.default};
  border: 1px ${isLibrary ? "dashed" : "solid"} ${surface.border};
  border-radius: ${theme.border.primary.radius};
  box-shadow: ${selected ? surface.shadows.selected : surface.shadows.rest};
  font-family: ${theme.fontFamilySans};
  font-size: ${theme.fontSize.body};
  --node-accent: ${getNodeTypeAccent(theme, nodeType)};
  --node-card: ${surface.card};
  --node-header: ${surface.header};
  --node-border: ${surface.border};
  --node-shadow-rest: ${surface.shadows.rest};
  --node-shadow-hover: ${surface.shadows.hover};
  --node-shadow-selected: ${surface.shadows.selected};
`;
};
