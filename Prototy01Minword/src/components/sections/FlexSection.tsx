/* ───────────────────────────────────────────────
   FlexSection – recursive inner layout for
   elements.  Items stack in column by default;
   dragging left/right wraps them in a row group.
   ─────────────────────────────────────────────── */

import React, { useRef, useCallback, useState } from "react";
import type {
  SectionFlex,
  FlexChild,
  FlexElement,
  FlexElementGroup,
  TextFlex,
  DropSide,
} from "../../types";
import { detectDropSide, moveFlexChild } from "../../logic/layoutHelpers";
import TextElement from "../elements/TextElement";

/* ── Props ───────────────────────────────────── */

interface SectionProps {
  section: SectionFlex;
  onSectionUpdate: (updated: SectionFlex) => void;
}

/* ── FlexSection (entry point) ───────────────── */

const FlexSection: React.FC<SectionProps> = ({ section, onSectionUpdate }) => {
  const [dragId, setDragId] = useState<number | null>(null);
  const [overId, setOverId] = useState<number | null>(null);
  const [overSide, setOverSide] = useState<DropSide | null>(null);

  const handleDrop = useCallback(
    (targetId: number, side: DropSide) => {
      if (dragId === null || dragId === targetId) return;
      const newChildren = moveFlexChild(section.children, dragId, targetId, side);
      onSectionUpdate({ ...section, children: newChildren });
      setDragId(null);
      setOverId(null);
      setOverSide(null);
    },
    [dragId, section, onSectionUpdate]
  );

  const handleElementUpdate = useCallback(
    (updated: FlexElement) => {
      const patch = (list: FlexChild[]): FlexChild[] =>
        list.map((c) => {
          if ((c.type === "text" || c.type === "image") && c.id === updated.id) return updated;
          if (c.type === "element-group") return { ...c, children: patch(c.children) };
          return c;
        });
      onSectionUpdate({ ...section, children: patch(section.children) });
    },
    [section, onSectionUpdate]
  );

  return (
    <div className="flex-section-inner">
      <FlexChildList
        children={section.children}
        direction="column"
        dragId={dragId}
        overId={overId}
        overSide={overSide}
        onDragStart={setDragId}
        onDragEnd={() => { setDragId(null); setOverId(null); setOverSide(null); }}
        onOver={(id, side) => { setOverId(id); setOverSide(side); }}
        onClearOver={() => { setOverId(null); setOverSide(null); }}
        onDrop={handleDrop}
        onElementUpdate={handleElementUpdate}
      />
    </div>
  );
};

export default FlexSection;

/* ── Recursive child renderer ────────────────── */

interface ChildListProps {
  children: FlexChild[];
  direction: "row" | "column";
  dragId: number | null;
  overId: number | null;
  overSide: DropSide | null;
  onDragStart: (id: number) => void;
  onDragEnd: () => void;
  onOver: (id: number, side: DropSide) => void;
  onClearOver: () => void;
  onDrop: (targetId: number, side: DropSide) => void;
  onElementUpdate: (updated: FlexElement) => void;
}

const FlexChildList: React.FC<ChildListProps> = ({
  children,
  direction,
  dragId,
  overId,
  overSide,
  onDragStart,
  onDragEnd,
  onOver,
  onClearOver,
  onDrop,
  onElementUpdate,
}) => {
  return (
    <div
      className={`flex-inner-group flex-inner-${direction}`}
      style={{
        display: "flex",
        flexDirection: direction,
        gap: 0,
        flex: 1,
        minHeight: 0,
        minWidth: 0,
      }}
    >
      {children.map((child) =>
        child.type === "element-group" ? (
          <FlexChildList
            key={`eg-${child.id}`}
            children={(child as FlexElementGroup).children}
            direction={(child as FlexElementGroup).direction}
            dragId={dragId}
            overId={overId}
            overSide={overSide}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onOver={onOver}
            onClearOver={onClearOver}
            onDrop={onDrop}
            onElementUpdate={onElementUpdate}
          />
        ) : (
          <FlexElementWrapper
            key={`el-${child.id}`}
            element={child as FlexElement}
            dragId={dragId}
            overId={overId}
            overSide={overSide}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onOver={onOver}
            onClearOver={onClearOver}
            onDrop={onDrop}
            onElementUpdate={onElementUpdate}
          />
        )
      )}
    </div>
  );
};

/* ── Single element wrapper with DnD ─────────── */

interface ElementWrapperProps {
  element: FlexElement;
  dragId: number | null;
  overId: number | null;
  overSide: DropSide | null;
  onDragStart: (id: number) => void;
  onDragEnd: () => void;
  onOver: (id: number, side: DropSide) => void;
  onClearOver: () => void;
  onDrop: (targetId: number, side: DropSide) => void;
  onElementUpdate: (updated: FlexElement) => void;
}

const FlexElementWrapper: React.FC<ElementWrapperProps> = ({
  element,
  dragId,
  overId,
  overSide,
  onDragStart,
  onDragEnd,
  onOver,
  onClearOver,
  onDrop,
  onElementUpdate,
}) => {
  const ref = useRef<HTMLDivElement>(null);

  const isBeingDragged = dragId === element.id;
  const isTarget = overId === element.id;

  /* indicator */
  const indicator = (): React.CSSProperties => {
    if (!isTarget || !overSide) return {};
    const color = "3px solid #4a90d9";
    switch (overSide) {
      case "top":    return { borderTop: color };
      case "bottom": return { borderBottom: color };
      case "left":   return { borderLeft: color };
      case "right":  return { borderRight: color };
    }
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    onDragStart(element.id);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragId === null || dragId === element.id) return;
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const side = detectDropSide(rect, e.clientX, e.clientY);
    onOver(element.id, side);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (dragId === null) return;
    if (dragId === element.id) { onDragEnd(); return; }
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) { onDragEnd(); return; }
    const side = detectDropSide(rect, e.clientX, e.clientY);
    onDrop(element.id, side);
  };

  const handlePointerLeave = () => {
    if (overId === element.id) onClearOver();
  };

  return (
    <div
      ref={ref}
      className="flex-element-wrapper"
      style={{
        ...indicator(),
        opacity: isBeingDragged ? 0.4 : 1,
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        cursor: "grab",
        transition: "border-color 0.12s, opacity 0.12s",
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
    >
      {element.type === "text" ? (
        <TextElement
          element={element as TextFlex}
          onUpdate={(u) => onElementUpdate(u as FlexElement)}
        />
      ) : (
        <div style={{ padding: 4, background: "#eee", borderRadius: 3 }}></div>
      )}
    </div>
  );
};
