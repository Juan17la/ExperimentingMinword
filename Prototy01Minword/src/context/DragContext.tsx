/* ───────────────────────────────────────────────
   DragContext – lightweight drag state shared
   across all drop targets via React context.
   ─────────────────────────────────────────────── */

import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { DropSide } from "../types";

interface DragState {
  draggingSectionId: number | null;
  overSectionId: number | null;
  dropSide: DropSide | null;
}

interface DragAPI {
  state: DragState;
  startDrag: (sectionId: number) => void;
  updateOver: (sectionId: number, side: DropSide) => void;
  clearOver: () => void;
  endDrag: () => void;
}

const DragCtx = createContext<DragAPI | null>(null);

export function useDrag(): DragAPI {
  const ctx = useContext(DragCtx);
  if (!ctx) throw new Error("useDrag must be inside DragProvider");
  return ctx;
}

export function DragProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DragState>({
    draggingSectionId: null,
    overSectionId: null,
    dropSide: null,
  });

  const startDrag = useCallback(
    (sectionId: number) =>
      setState({ draggingSectionId: sectionId, overSectionId: null, dropSide: null }),
    []
  );

  const updateOver = useCallback(
    (sectionId: number, side: DropSide) =>
      setState((s) => ({ ...s, overSectionId: sectionId, dropSide: side })),
    []
  );

  const clearOver = useCallback(
    () => setState((s) => ({ ...s, overSectionId: null, dropSide: null })),
    []
  );

  const endDrag = useCallback(
    () => setState({ draggingSectionId: null, overSectionId: null, dropSide: null }),
    []
  );

  return (
    <DragCtx.Provider value={{ state, startDrag, updateOver, clearOver, endDrag }}>
      {children}
    </DragCtx.Provider>
  );
}
