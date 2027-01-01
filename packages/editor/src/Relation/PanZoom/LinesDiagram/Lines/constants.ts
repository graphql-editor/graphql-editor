export const RELATION_CONSTANTS = {
  PORT_PADDING: 10,
  PORT_GAP: 5,
  FIELD_HEIGHT: 32,
  TOP_HEIGHT: 56,
  SEARCHBAR_HEIGHT: 30,
};

export const PRINT_PREVIEW_FIELD_HEIGHT = "auto";

/**
 * Edge rendering and hit-testing constants shared by Lines/index.tsx and Draw.tsx.
 * Kept outside the render path so hundreds of edges share the same values.
 */
export const RELATION_EDGE = {
  pathClass: "graph-connection-path",
  hitClass: "graph-connection-hit",
  portClass: "graph-connection-port",
  hoverClass: "hover",
  relationKeyAttribute: "data-relation-key",
  decorativeLayerAttribute: "data-relations-decorative",
  hitStrokeWidth: 14,
  strokeWidth: 1.5,
  requiredStrokeWidth: 2.25,
  hoverStrokeWidthIncrease: 1.25,
  // Deliberately restrained rest alpha so edges sit below the node cards;
  // `.selection.active` and hover states raise both to full opacity.
  restOpacity: 0.82,
  portOpacity: 0.9,
  portRadius: 2.4,
  portRingWidth: 1,
  // Vertical excursion of the back-edge arc beyond the port/node band.
  backEdgeClearance: 96,
  // Port rings match the objective neutral substrate of their theme.
  portRingColor: {
    dark: "#0D0D0F",
    light: "#FFFFFF",
  },
} as const;

/**
 * Scale-dependent edge opacity for the LoD tiers managed by useDomManager.
 * Full detail stays at 1; compact/far tiers dim the hairball while
 * `.selection.active` edges always remain fully opaque.
 */
export const RELATION_EDGE_OPACITY = {
  compact: 0.45,
  far: 0.2,
} as const;

const safeIdNamespace = (namespace?: string) =>
  namespace ? `ns-${namespace.replace(/[^a-zA-Z0-9_-]/g, "-")}-` : "";

export const relationMarkerId = (color: string, namespace?: string) => {
  const colorKey = color.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
  // React's useId() (and custom instance tokens) can contain characters
  // unsafe in SVG ids / CSS url(#...) references; normalize them out while
  // keeping distinct ids distinct. The "ns-" prefix guarantees a CSS-valid
  // identifier start even when the raw namespace begins with a digit.
  const safeNamespace = safeIdNamespace(namespace);
  return `${safeNamespace}relation-arrow-${colorKey}`;
};

/**
 * Instance-scoped key shared by a relation's decorative <g> and its hit path
 * in the separate hit SVG, so hovering a hit path can highlight the visible
 * edge via DOM class toggling without per-edge React state.
 */
export const relationKey = (index: number, namespace?: string) =>
  `${safeIdNamespace(namespace)}relation-${index}`;
