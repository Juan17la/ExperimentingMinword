/* ───────────────────────────────────────────────
   Layout‑tree transformation helpers
   Pure functions – no React, no side‑effects.
   ─────────────────────────────────────────────── */

import type {
  LayoutNode,
  GroupColumn,
  GroupRow,
  SectionNode,
  DropSide,
  FlexChild,
  FlexElement,
  FlexElementGroup,
} from "../types";

// ── ID generation ───────────────────────────────

let _nextId = 1000;
export const nextId = (): number => _nextId++;

// ── Deep clone ──────────────────────────────────

export const cloneTree = <T>(node: T): T =>
  JSON.parse(JSON.stringify(node));

// ── Predicates ──────────────────────────────────

export const isSection = (n: LayoutNode): n is SectionNode =>
  n.type === "section";

export const isGroup = (n: LayoutNode): n is GroupColumn | GroupRow =>
  n.type === "group";

// ── Find & remove a section by id ───────────────

/**
 * Remove the section with `id` from the tree.
 * Returns [newTree, removedSection | null].
 * Also collapses single‑child groups that resulted from the removal.
 */
export function removeSection(
  root: LayoutNode,
  id: number
): [LayoutNode | null, SectionNode | null] {
  if (isSection(root)) {
    return root.id === id ? [null, root] : [root, null];
  }

  // group
  const group = root as GroupColumn | GroupRow;
  let removed: SectionNode | null = null;
  const newChildren: LayoutNode[] = [];

  for (const child of group.children) {
    if (removed) {
      newChildren.push(child);
      continue;
    }
    const [updated, found] = removeSection(child, id);
    if (found) {
      removed = found;
      if (updated) newChildren.push(updated);
    } else {
      newChildren.push(child);
    }
  }

  if (!removed) return [root, null];

  // Collapse: if a group has only one child left, lift it
  if (newChildren.length === 0) return [null, removed];
  if (newChildren.length === 1) return [newChildren[0], removed];

  return [{ ...group, children: newChildren as any }, removed];
}

// ── Detect drop side ────────────────────────────

/**
 * Given a pointer position relative to the target element rect,
 * return which "side" the drop should go.
 */
export function detectDropSide(
  rect: DOMRect,
  clientX: number,
  clientY: number
): DropSide {
  const relX = (clientX - rect.left) / rect.width;
  const relY = (clientY - rect.top) / rect.height;

  // Horizontal bias when pointer is clearly on the sides
  if (relX < 0.25) return "left";
  if (relX > 0.75) return "right";

  // Otherwise vertical
  return relY < 0.5 ? "top" : "bottom";
}

// ── Insert section into tree ────────────────────

/**
 * Insert `section` relative to `targetId` at `side`.
 *
 * - top/bottom → stays in cascade (column)
 * - left/right → wraps target + section in a row group
 */
export function insertSection(
  root: LayoutNode,
  targetId: number,
  section: SectionNode,
  side: DropSide
): LayoutNode {
  const tree = cloneTree(root);
  return insertInto(tree, targetId, section, side);
}

function insertInto(
  node: LayoutNode,
  targetId: number,
  section: SectionNode,
  side: DropSide
): LayoutNode {
  if (isSection(node)) {
    // If this section is the target, the parent handles wrapping.
    return node;
  }

  const group = node as GroupColumn | GroupRow;
  const idx = group.children.findIndex(
    (c) => isSection(c) && (c as SectionNode).id === targetId
  );

  if (idx !== -1) {
    // Target is a direct child of this group
    if (side === "top" || side === "bottom") {
      // Insert into column (or convert row → wrap in column)
      if (group.direction === "column") {
        const pos = side === "top" ? idx : idx + 1;
        group.children.splice(pos, 0, section as any);
        return group;
      }
      // row: wrap target + new in a column
      const target = group.children[idx];
      const col: GroupColumn = {
        type: "group",
        direction: "column",
        children:
          side === "top" ? [section, target] : [target, section],
      };
      (group.children as LayoutNode[])[idx] = col;
      return group;
    }

    // left / right → wrap in a row
    if (group.direction === "row") {
      // already a row, just splice
      const pos = side === "left" ? idx : idx + 1;
      (group.children as SectionNode[]).splice(pos, 0, section);
      return group;
    }

    // column: replace the target with a new row wrapping both
    const target = group.children[idx] as SectionNode;
    const row: GroupRow = {
      type: "group",
      direction: "row",
      children:
        side === "left" ? [section, target] : [target, section],
    };
    (group.children as LayoutNode[])[idx] = row;
    return group;
  }

  // Target is deeper – recurse
  for (let i = 0; i < group.children.length; i++) {
    const child = group.children[i];
    if (isGroup(child)) {
      // Check if target exists inside this group
      if (containsSection(child, targetId)) {
        (group.children as LayoutNode[])[i] = insertInto(
          child,
          targetId,
          section,
          side
        );
        return group;
      }
    }
  }

  return group;
}

// ── Move section (high‑level) ───────────────────

/**
 * Move section `dragId` next to section `targetId` at `side`.
 */
export function moveSection(
  root: LayoutNode,
  dragId: number,
  targetId: number,
  side: DropSide
): LayoutNode {
  if (dragId === targetId) return root;

  const [treeWithout, section] = removeSection(cloneTree(root), dragId);
  if (!treeWithout || !section) return root;

  return insertSection(treeWithout, targetId, section, side);
}

// ── Helpers ─────────────────────────────────────

function containsSection(node: LayoutNode, id: number): boolean {
  if (isSection(node)) return (node as SectionNode).id === id;
  const group = node as GroupColumn | GroupRow;
  return group.children.some((c) => containsSection(c, id));
}

// ── Add element to section ──────────────────────

export function addElementToSection(
  root: LayoutNode,
  sectionId: number,
  element: any
): LayoutNode {
  const tree = cloneTree(root);
  _addElement(tree, sectionId, element);
  return tree;
}

function _addElement(node: LayoutNode, sectionId: number, element: any): boolean {
  if (isSection(node)) {
    const sec = node as SectionNode;
    if (sec.id === sectionId) {
      (sec.children as any[]).push(element);
      return true;
    }
    return false;
  }
  const group = node as GroupColumn | GroupRow;
  for (const child of group.children) {
    if (_addElement(child, sectionId, element)) return true;
  }
  return false;
}

// ══════════════════════════════════════════════════
//  Flex‑section inner‑layout helpers
//  Mirror the section‑level tree ops but for
//  FlexChild nodes inside a flex section.
// ══════════════════════════════════════════════════

const isFlexElement = (n: FlexChild): n is FlexElement =>
  n.type === "text" || n.type === "image";

const isElementGroup = (n: FlexChild): n is FlexElementGroup =>
  n.type === "element-group";

/** Remove a FlexChild by id. Returns [remaining tree | null, removed | null]. */
export function removeFlexChild(
  node: FlexChild,
  id: number
): [FlexChild | null, FlexElement | null] {
  if (isFlexElement(node)) {
    return node.id === id ? [null, node] : [node, null];
  }
  const grp = node as FlexElementGroup;
  let removed: FlexElement | null = null;
  const newChildren: FlexChild[] = [];
  for (const child of grp.children) {
    if (removed) { newChildren.push(child); continue; }
    const [updated, found] = removeFlexChild(child, id);
    if (found) { removed = found; if (updated) newChildren.push(updated); }
    else { newChildren.push(child); }
  }
  if (!removed) return [node, null];
  if (newChildren.length === 0) return [null, removed];
  if (newChildren.length === 1) return [newChildren[0], removed];
  return [{ ...grp, children: newChildren }, removed];
}

/** Check if a FlexChild subtree contains an element with the given id. */
function containsFlexElement(node: FlexChild, id: number): boolean {
  if (isFlexElement(node)) return node.id === id;
  return (node as FlexElementGroup).children.some((c) => containsFlexElement(c, id));
}

/** Insert `element` next to `targetId` at `side` inside a flex inner tree. */
export function insertFlexChild(
  node: FlexChild,
  targetId: number,
  element: FlexElement,
  side: DropSide
): FlexChild {
  const tree = cloneTree(node);
  return _insertFlex(tree, targetId, element, side);
}

function _insertFlex(
  node: FlexChild,
  targetId: number,
  element: FlexElement,
  side: DropSide
): FlexChild {
  if (isFlexElement(node)) return node; // parent handles

  const grp = node as FlexElementGroup;
  const idx = grp.children.findIndex(
    (c) => isFlexElement(c) && c.id === targetId
  );

  if (idx !== -1) {
    if (side === "top" || side === "bottom") {
      if (grp.direction === "column") {
        const pos = side === "top" ? idx : idx + 1;
        grp.children.splice(pos, 0, element);
        return grp;
      }
      // row → wrap target+new in a column
      const target = grp.children[idx];
      const col: FlexElementGroup = {
        type: "element-group", direction: "column", id: nextId(),
        children: side === "top" ? [element, target] : [target, element],
      };
      grp.children[idx] = col;
      return grp;
    }
    // left / right
    if (grp.direction === "row") {
      const pos = side === "left" ? idx : idx + 1;
      grp.children.splice(pos, 0, element);
      return grp;
    }
    const target = grp.children[idx];
    const row: FlexElementGroup = {
      type: "element-group", direction: "row", id: nextId(),
      children: side === "left" ? [element, target] : [target, element],
    };
    grp.children[idx] = row;
    return grp;
  }

  // recurse
  for (let i = 0; i < grp.children.length; i++) {
    const child = grp.children[i];
    if (isElementGroup(child) && containsFlexElement(child, targetId)) {
      grp.children[i] = _insertFlex(child, targetId, element, side);
      return grp;
    }
  }
  return grp;
}

/** Move element `dragId` next to `targetId` at `side` inside a FlexChild tree. */
export function moveFlexChild(
  root: FlexChild[],
  dragId: number,
  targetId: number,
  side: DropSide
): FlexChild[] {
  if (dragId === targetId) return root;

  // Wrap in a virtual column root to reuse helpers
  const virtualRoot: FlexElementGroup = {
    type: "element-group", direction: "column", id: -1, children: cloneTree(root),
  };

  const [afterRemove, removed] = removeFlexChild(virtualRoot, dragId);
  if (!afterRemove || !removed) return root;

  const afterInsert = insertFlexChild(afterRemove, targetId, removed, side);
  // unwrap virtual root
  return isElementGroup(afterInsert) ? afterInsert.children : [afterInsert];
}
