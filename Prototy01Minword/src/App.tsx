/* ───────────────────────────────────────────────
   App – central state, toolbar, JSON inspector
   ─────────────────────────────────────────────── */

import { useState, useCallback } from "react";
import type {
  LayoutNode,
  GroupColumn,
  SectionNode,
  SectionFlex,
  SectionFree,
  DropSide,
} from "./types";
import { moveSection, nextId, cloneTree, addElementToSection } from "./logic/layoutHelpers";
import { DragProvider } from "./context/DragContext";
import LayoutRenderer from "./components/layout/LayoutRenderer";
import "./index.css";

// ── Default document state ──────────────────────

const defaultStyles = {
  bold: false,
  italic: false,
  underline: false,
  textJustify: "left" as const,
  font: "sans-serif",
  color: "#222",
};

const INITIAL_TREE: GroupColumn = {
  type: "group",
  direction: "column",
  children: [
    {
      type: "section",
      mode: "flex",
      id: 1,
      children: [
        { type: "text", mode: "flex", id: 10, innerText: "Hello world", styles: { ...defaultStyles, bold: true } },
        { type: "text", mode: "flex", id: 11, innerText: "This is a flex paragraph.", styles: defaultStyles },
      ],
    } satisfies SectionFlex,
    {
      type: "section",
      mode: "flex",
      id: 2,
      children: [
        { type: "text", mode: "flex", id: 20, innerText: "Second section", styles: defaultStyles },
      ],
    } satisfies SectionFlex,
    {
      type: "section",
      mode: "free",
      id: 3,
      children: [
        { type: "text", mode: "free", id: 30, xCords: 20, yCords: 20, innerText: "Free text A", styles: defaultStyles },
        { type: "text", mode: "free", id: 31, xCords: 160, yCords: 50, innerText: "Free text B", styles: { ...defaultStyles, italic: true } },
      ],
    } satisfies SectionFree,
  ],
};

// ── App ─────────────────────────────────────────

function App() {
  const [tree, setTree] = useState<LayoutNode>(INITIAL_TREE);
  const [showJson, setShowJson] = useState(false);
  const [selectedSectionId, setSelectedSectionId] = useState<number | null>(null);

  /* ── Section drag‑and‑drop handler ─────────── */

  const handleSectionDrop = useCallback(
    (dragId: number, targetId: number, side: DropSide) => {
      setTree((prev) => moveSection(prev, dragId, targetId, side));
    },
    []
  );

  /* ── Section content update (elements) ─────── */

  const handleSectionUpdate = useCallback(
    (updated: SectionNode) => {
      setTree((prev) => {
        const next = cloneTree(prev);
        replaceSection(next, updated);
        return next;
      });
    },
    []
  );

  /* ── Toolbar: add sections ─────────────────── */

  const addFlexSection = () => {
    const id = nextId();
    const sec: SectionFlex = {
      type: "section",
      mode: "flex",
      id,
      children: [
        { type: "text", mode: "flex", id: nextId(), innerText: "New flex text", styles: defaultStyles },
      ],
    };
    setTree((prev) => {
      const t = cloneTree(prev) as GroupColumn;
      t.children.push(sec);
      return t;
    });
  };

  const addFreeSection = () => {
    const id = nextId();
    const sec: SectionFree = {
      type: "section",
      mode: "free",
      id,
      children: [
        { type: "text", mode: "free", id: nextId(), xCords: 10, yCords: 10, innerText: "New free text", styles: defaultStyles },
      ],
    };
    setTree((prev) => {
      const t = cloneTree(prev) as GroupColumn;
      t.children.push(sec);
      return t;
    });
  };

  const addTextToSelected = () => {
    if (selectedSectionId === null) return;
    setTree((prev) =>
      addElementToSection(prev, selectedSectionId, {
        type: "text",
        mode: "flex",
        id: nextId(),
        innerText: "New text",
        styles: defaultStyles,
      })
    );
  };

  return (
    <DragProvider>
      <div className="app-root">
        {/* ── Toolbar ───────────────────────── */}
        <header className="toolbar">
          <span className="toolbar-title">MinWord – Layout Editor</span>
          <button onClick={addFlexSection}>+ Flex Section</button>
          <button onClick={addFreeSection}>+ Free Section</button>
          <button
            onClick={addTextToSelected}
            disabled={selectedSectionId === null}
            title={selectedSectionId === null ? "Select a section first" : `Add text to section #${selectedSectionId}`}
          >
            + Text
          </button>
          <button onClick={() => setShowJson((v) => !v)}>
            {showJson ? "Hide" : "Show"} JSON
          </button>
        </header>

        {/* ── Document sheet ────────────────── */}
        <main className="document-sheet">
          <LayoutRenderer
            node={tree}
            onSectionUpdate={handleSectionUpdate}
            onSectionDrop={handleSectionDrop}
            selectedSectionId={selectedSectionId}
            onSelectSection={setSelectedSectionId}
          />
        </main>

        {/* ── JSON inspector ────────────────── */}
        {showJson && (
          <aside className="json-panel">
            <pre>{JSON.stringify(tree, null, 2)}</pre>
          </aside>
        )}
      </div>
    </DragProvider>
  );
}

// ── Helpers ─────────────────────────────────────

function replaceSection(node: LayoutNode, updated: SectionNode): boolean {
  if (node.type === "section") {
    // Can't replace self at this level; parent does it.
    return false;
  }
  const group = node as GroupColumn;
  for (let i = 0; i < group.children.length; i++) {
    const child = group.children[i];
    if (child.type === "section" && (child as SectionNode).id === updated.id) {
      (group.children as LayoutNode[])[i] = updated;
      return true;
    }
    if (child.type === "group") {
      if (replaceSection(child, updated)) return true;
    }
  }
  return false;
}

export default App;
