/* ───────────────────────────────────────────────
   FreeSection – absolute positioned children
   with drag anywhere + z‑index layer ordering.
   ─────────────────────────────────────────────── */

import React from "react";
import type { SectionFree, TextFree, ImageFree } from "../../types";
import TextElement from "../elements/TextElement";

interface Props {
  section: SectionFree;
  onSectionUpdate: (updated: SectionFree) => void;
}

const FreeSection: React.FC<Props> = ({ section, onSectionUpdate }) => {
  const handleElementUpdate = (idx: number, updated: TextFree | ImageFree) => {
    const children = [...section.children];
    children[idx] = updated as any;
    onSectionUpdate({ ...section, children });
  };

  const moveLayer = (idx: number, dir: "up" | "down") => {
    const children = [...section.children];
    const swap = dir === "up" ? idx + 1 : idx - 1;
    if (swap < 0 || swap >= children.length) return;
    [children[idx], children[swap]] = [children[swap], children[idx]];
    onSectionUpdate({ ...section, children });
  };

  return (
    <div
      className="free-section-inner"
      style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}
    >
      {section.children.map((child, idx) => (
        <div key={child.id} style={{ zIndex: idx }}>
          {child.type === "text" ? (
            <>
              <TextElement
                element={child as TextFree}
                onUpdate={(u) => handleElementUpdate(idx, u as TextFree)}
              />
              {/* Layer buttons */}
              <span
                className="layer-controls"
                style={{
                  position: "absolute",
                  left: (child as TextFree).xCords,
                  top: (child as TextFree).yCords - 18,
                  fontSize: 10,
                  display: "flex",
                  gap: 2,
                }}
              >
                <button onClick={() => moveLayer(idx, "up")} title="Layer up">▲</button>
                <button onClick={() => moveLayer(idx, "down")} title="Layer down">▼</button>
              </span>
            </>
          ) : (
            <div
              style={{
                position: "absolute",
                left: (child as ImageFree).xCords,
                top: (child as ImageFree).yCords,
                padding: 4,
                background: "#eee",
                borderRadius: 3,
                zIndex: idx,
              }}
            >
              [image {child.id}]
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default FreeSection;
