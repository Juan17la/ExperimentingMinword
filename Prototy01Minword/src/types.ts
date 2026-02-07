/* ───────────────────────────────────────────────
   Document layout tree – type definitions
   ─────────────────────────────────────────────── */

// ── Styles ──────────────────────────────────────

export interface TextStyles {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  textJustify: "left" | "right" | "center";
  font: string;
  color: string;
}

// ── Elements ────────────────────────────────────

export interface TextFlex {
  type: "text";
  mode: "flex";
  id: number;
  innerText: string;
  styles: TextStyles;
}

export interface TextFree {
  type: "text";
  mode: "free";
  id: number;
  xCords: number;
  yCords: number;
  innerText: string;
  styles: TextStyles;
}

export interface ImageFlex {
  type: "image";
  mode: "flex";
  id: number;
  src: string;
}

export interface ImageFree {
  type: "image";
  mode: "free";
  id: number;
  xCords: number;
  yCords: number;
  src: string;
}

export type FlexElement = TextFlex | ImageFlex;
export type FreeElement = TextFree | ImageFree;
export type ElementNode = TextFlex | TextFree | ImageFlex | ImageFree;

// ── Flex inner layout (mini tree inside a flex section) ──

export interface FlexElementGroup {
  type: "element-group";
  direction: "row" | "column";
  id: number;
  children: FlexChild[];
}

export type FlexChild = FlexElement | FlexElementGroup;

// ── Sections ────────────────────────────────────

export interface SectionFlex {
  type: "section";
  mode: "flex";
  id: number;
  children: FlexChild[];
}

export interface SectionFree {
  type: "section";
  mode: "free";
  id: number;
  children: (TextFree | ImageFree)[];
}

export type SectionNode = SectionFlex | SectionFree;

// ── Groups ──────────────────────────────────────

export interface GroupColumn {
  type: "group";
  direction: "column";
  children: LayoutNode[];
}

export interface GroupRow {
  type: "group";
  direction: "row";
  children: SectionNode[];
}

export type GroupNode = GroupColumn | GroupRow;

// ── Union ───────────────────────────────────────

export type LayoutNode = GroupNode | SectionNode;

// ── Drop position ───────────────────────────────

export type DropSide = "top" | "bottom" | "left" | "right";

// ── Drag payload ────────────────────────────────

export interface DragPayload {
  sectionId: number;
}
