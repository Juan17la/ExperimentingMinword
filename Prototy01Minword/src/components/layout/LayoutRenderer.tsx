/* ───────────────────────────────────────────────
   LayoutRenderer – recursively renders the
   layout tree (groups + sections).
   ─────────────────────────────────────────────── */

import React from "react";
import type {
  LayoutNode,
  GroupColumn,
  GroupRow,
  SectionNode,
  DropSide,
} from "../../types";
import SectionWrapper from "./SectionWrapper";

interface Props {
  node: LayoutNode;
  onSectionUpdate: (updated: SectionNode) => void;
  onSectionDrop: (dragId: number, targetId: number, side: DropSide) => void;
  selectedSectionId: number | null;
  onSelectSection: (id: number | null) => void;
}

const LayoutRenderer: React.FC<Props> = ({ node, onSectionUpdate, onSectionDrop, selectedSectionId, onSelectSection }) => {
  /* ── Section leaf ────────────────────────── */
  if (node.type === "section") {
    return (
      <SectionWrapper
        section={node as SectionNode}
        onSectionUpdate={onSectionUpdate}
        onDrop={onSectionDrop}
        selected={selectedSectionId === (node as SectionNode).id}
        onSelect={onSelectSection}
      />
    );
  }

  /* ── Group node ──────────────────────────── */
  const group = node as GroupColumn | GroupRow;
  const isRow = group.direction === "row";

  return (
    <div
      className={`layout-group layout-${group.direction}`}
      style={{
        display: "flex",
        flexDirection: isRow ? "row" : "column",
        gap: 0,
        width: "100%",
        flex: 1,
        minHeight: 0,
      }}
    >
      {group.children.map((child, idx) => (
        <LayoutRenderer
          key={
            child.type === "section"
              ? `s-${(child as SectionNode).id}`
              : `g-${idx}`
          }
          node={child}
          onSectionUpdate={onSectionUpdate}
          onSectionDrop={onSectionDrop}
          selectedSectionId={selectedSectionId}
          onSelectSection={onSelectSection}
        />
      ))}
    </div>
  );
};

export default LayoutRenderer;
