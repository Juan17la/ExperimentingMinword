/* ───────────────────────────────────────────────
   SectionWrapper – wraps each section with a
   drag handle and drop‑zone detection using
   pointer events (no external libs).
   ─────────────────────────────────────────────── */

import React, { useRef, useCallback } from "react";
import type { SectionNode, DropSide } from "../../types";
import { detectDropSide } from "../../logic/layoutHelpers";
import { useDrag } from "../../context/DragContext";
import FlexSection from "../sections/FlexSection";
import FreeSection from "../sections/FreeSection";
import type { SectionFlex, SectionFree } from "../../types";

interface Props {
  section: SectionNode;
  onSectionUpdate: (updated: SectionNode) => void;
  onDrop: (dragId: number, targetId: number, side: DropSide) => void;
  selected: boolean;
  onSelect: (id: number | null) => void;
}

const SectionWrapper: React.FC<Props> = ({ section, onSectionUpdate, onDrop, selected, onSelect }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const { state, startDrag, updateOver, clearOver, endDrag } = useDrag();

  const isDragging = state.draggingSectionId === section.id;
  const isOver = state.overSectionId === section.id;
  const dropSide = isOver ? state.dropSide : null;

  /* ── Drag handle (pointer down) ──────────── */

  const handleDragStart = useCallback(
    (e: React.PointerEvent) => {
      e.stopPropagation();
      startDrag(section.id);
    },
    [section.id, startDrag]
  );

  /* ── Drop zone detection ─────────────────── */

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (state.draggingSectionId === null) return;
      if (state.draggingSectionId === section.id) return;
      const rect = wrapperRef.current?.getBoundingClientRect();
      if (!rect) return;
      const side = detectDropSide(rect, e.clientX, e.clientY);
      updateOver(section.id, side);
    },
    [section.id, state.draggingSectionId, updateOver]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (state.draggingSectionId === null) return;
      if (state.draggingSectionId === section.id) {
        endDrag();
        return;
      }
      const rect = wrapperRef.current?.getBoundingClientRect();
      if (!rect) { endDrag(); return; }
      const side = detectDropSide(rect, e.clientX, e.clientY);
      onDrop(state.draggingSectionId, section.id, side);
      endDrag();
    },
    [section.id, state.draggingSectionId, endDrag, onDrop]
  );

  const handlePointerLeave = useCallback(() => {
    if (state.overSectionId === section.id) clearOver();
  }, [section.id, state.overSectionId, clearOver]);

  /* ── Drop indicator style ────────────────── */

  const indicatorStyle = (): React.CSSProperties => {
    if (!dropSide) return {};
    const base: React.CSSProperties = {};
    const color = "5px solid #4a90d9";
    switch (dropSide) {
      case "top":    base.borderTop = color; break;
      case "bottom": base.borderBottom = color; break;
      case "left":   base.borderLeft = color; break;
      case "right":  base.borderRight = color; break;
    }
    return base;
  };

  /* ── Render inner section by mode ────────── */

  const renderInner = () => {
    if (section.mode === "flex") {
      return (
        <FlexSection
          section={section as SectionFlex}
          onSectionUpdate={(u) => onSectionUpdate(u)}
        />
      );
    }
    return (
      <FreeSection
        section={section as SectionFree}
        onSectionUpdate={(u) => onSectionUpdate(u)}
      />
    );
  };

  /* ── Select / deselect ────────────────────── */

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onSelect(section.id);
    },
    [section.id, onSelect]
  );

  // Deselect when clicking outside
  React.useEffect(() => {
    if (!selected) return;
    const handler = (e: PointerEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        onSelect(null);
      }
    };
    document.addEventListener("pointerdown", handler);
    return () => document.removeEventListener("pointerdown", handler);
  }, [selected, onSelect]);

  return (
    <div
      ref={wrapperRef}
      className={`section-wrapper${selected ? " selected" : ""}${isDragging ? " dragging" : ""}`}
      style={{
        ...indicatorStyle(),
        opacity: isDragging ? 0.45 : 1,
        flex: 1,
        position: "relative",
      }}
      onClick={handleClick}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
    >
      {/* Drag handle — only visible when selected */}
      {selected && (
        <div
          className="section-drag-handle"
          onPointerDown={handleDragStart}
          title={`Drag section ${section.id}`}
        >
          ⠿ 
        </div>
      )}

      {renderInner()}
    </div>
  );
};

export default SectionWrapper;
