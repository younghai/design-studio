import React from "react";
import type { DevStatus } from "../model/types";
import { useStore } from "../state/store";
import "./panels.css";

const COLUMNS: { id: DevStatus; label: string }[] = [
  { id: "design", label: "설계중" },
  { id: "ready", label: "개발준비" },
  { id: "done", label: "완료" },
];

/** Kanban over pages by devStatus — a toggle view, not a canvas replacement. */
export default function StatusBoard(): React.ReactElement {
  const { state, dispatch } = useStore();

  function openPage(pageId: string): void {
    dispatch({ type: "select", id: pageId });
    dispatch({ type: "set-view", view: "canvas" });
    // CanvasView remounts with the board unmounted; its window listener needs
    // a beat before the fit-selection event reaches it.
    window.setTimeout(() => window.dispatchEvent(new Event("ds-fit-selection")), 80);
  }

  return (
    <div className="status-board" role="list" aria-label="화면 상태 보드">
      {COLUMNS.map((col) => {
        const pages = state.doc.pages.filter((p) => p.devStatus === col.id);
        return (
          <div key={col.id} className="board-column" data-status={col.id}>
            <h4>
              {col.label} <span>{pages.length}</span>
            </h4>
            {pages.map((p) => (
              <div key={p.id} className="board-card" role="listitem" onClick={() => openPage(p.id)}>
                <strong>{p.name}</strong>
                <span className="board-meta">{p.children.length}개 노드</span>
                <select
                  value={p.devStatus}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => dispatch({ type: "set-status", ids: [p.id], status: e.target.value as DevStatus })}
                >
                  {COLUMNS.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
            ))}
            {pages.length === 0 && <p className="board-empty">화면 없음</p>}
          </div>
        );
      })}
    </div>
  );
}
