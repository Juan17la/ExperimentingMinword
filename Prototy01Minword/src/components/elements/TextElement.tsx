/* ───────────────────────────────────────────────
   TextElement – renders a text node in both
   flex and free modes.
   ─────────────────────────────────────────────── */

import type { TextFlex, TextFree } from "../../types";
import React, { useRef, useState } from "react";

interface Props {
  element: TextFlex | TextFree;
  onUpdate?: (updated: TextFlex | TextFree) => void;
}

const TextElement: React.FC<Props> = ({ element, onUpdate }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<{ x: number; y: number } | null>(null);

  const baseStyle: React.CSSProperties = {
    fontWeight: element.styles.bold ? "bold" : "normal",
    fontStyle: element.styles.italic ? "italic" : "normal",
    textDecoration: element.styles.underline ? "underline" : "none",
    textAlign: element.styles.textJustify,
    fontFamily: element.styles.font || "inherit",
    color: element.styles.color || "inherit",
    padding: "4px 6px",
    minWidth: 40,
    cursor: element.mode === "free" ? "grab" : "default",
    userSelect: "text",
    border: "1px solid transparent",
    borderRadius: 3,
  };

  if (element.mode === "free") {
    const free = element as TextFree;
    Object.assign(baseStyle, {
      position: "absolute" as const,
      left: free.xCords,
      top: free.yCords,
      opacity: isDragging ? 0.5 : 1,
    });
  }

  /* ── Free‑mode drag (pointer events) ─────── */

  const onPointerDown = (e: React.PointerEvent) => {
    if (element.mode !== "free") return;
    e.stopPropagation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragStart.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!isDragging || !dragStart.current || element.mode !== "free") return;
    const free = element as TextFree;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    dragStart.current = { x: e.clientX, y: e.clientY };

    // Clamp within the section (parent with position:relative + overflow:hidden)
    const parentRect = ref.current?.parentElement?.closest(".free-section-inner")?.getBoundingClientRect();
    let newX = free.xCords + dx;
    let newY = free.yCords + dy;
    if (parentRect && ref.current) {
      const elW = ref.current.offsetWidth;
      const elH = ref.current.offsetHeight;
      newX = Math.max(0, Math.min(newX, parentRect.width - elW));
      newY = Math.max(0, Math.min(newY, parentRect.height - elH));
    }

    onUpdate?.({
      ...free,
      xCords: newX,
      yCords: newY,
    });
  };

  const onPointerUp = () => {
    setIsDragging(false);
    dragStart.current = null;
  };

  return (
    <div
      ref={ref}
      className="text-element"
      style={baseStyle}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onDoubleClick={() => {
        // Inline edit: contentEditable toggle could go here
      }}
      contentEditable
      suppressContentEditableWarning
      onBlur={(e) => {
        if (onUpdate) {
          onUpdate({ ...element, innerText: e.currentTarget.textContent ?? "" });
        }
      }}
    >
      {element.innerText}
    </div>
  );
};

export default TextElement;
