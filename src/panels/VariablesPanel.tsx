import React, { useRef, useState } from "react";
import { useStore } from "../state/store";
import { downloadDtcg, readDtcgFile } from "../io/dtcg";
import { lintHardcodedColors } from "../model/lint";
import type { LintFix } from "../model/lint";
import "./panels.css";

interface VariablesPanelProps {
  onClose: () => void;
}

export default function VariablesPanel({ onClose }: VariablesPanelProps): React.ReactElement {
  const { state, dispatch } = useStore();
  const dtcgInputRef = useRef<HTMLInputElement>(null);
  const [findings, setFindings] = useState<LintFix[] | null>(null);

  function toast(message: string): void {
    dispatch({ type: "toast", message });
    window.setTimeout(() => dispatch({ type: "toast", message: null }), 2600);
  }

  function runLint(): void {
    setFindings(lintHardcodedColors(state.doc));
  }

  function fixAll(): void {
    if (!findings || findings.length === 0) return;
    dispatch({ type: "lint-fix-colors", fixes: findings });
    setFindings([]);
  }

  return (
    <div className="variables-overlay" onClick={onClose}>
      <div className="variables-modal" onClick={(e) => e.stopPropagation()}>
        <h3>변수 — 디자인 토큰</h3>
        <div className="toolbar-group">
          <button
            className={state.doc.mode === "light" ? "active" : ""}
            onClick={() => dispatch({ type: "set-mode", mode: "light" })}
          >
            Light
          </button>
          <button
            className={state.doc.mode === "dark" ? "active" : ""}
            onClick={() => dispatch({ type: "set-mode", mode: "dark" })}
          >
            Dark
          </button>
          <button title="W3C DTCG 토큰 내보내기" onClick={() => downloadDtcg(state.doc)}>
            DTCG 내보내기
          </button>
          <button title="W3C DTCG 토큰 가져오기" onClick={() => dtcgInputRef.current?.click()}>
            DTCG 가져오기
          </button>
          <button title="변수값과 같은 하드코딩 색 찾기" onClick={runLint}>
            디자인 검사
          </button>
        </div>
        <input
          ref={dtcgInputRef}
          id="dtcg-import"
          type="file"
          accept="application/json"
          hidden
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            try {
              const collections = await readDtcgFile(file);
              dispatch({ type: "import-collections", collections });
              toast(`토큰 가져오기 완료: ${collections.length}개 컬렉션`);
            } catch (err) {
              toast(`토큰 거부: ${(err as Error).message}`);
            }
          }}
        />
        {state.doc.collections.map((c) => (
          <div key={c.id}>
            <div className="collection-name">{c.name}</div>
            {Object.entries(c.variables).map(([path, value]) => (
              <div className="variable-row" key={path}>
                <span className="path">${c.name}.{path}</span>
                <label>
                  Light
                  <input
                    type="color"
                    value={value.light}
                    onChange={(e) =>
                      dispatch({
                        type: "set-variable",
                        collection: c.name,
                        path,
                        mode: "light",
                        value: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Dark
                  <input
                    type="color"
                    value={value.dark}
                    onChange={(e) =>
                      dispatch({
                        type: "set-variable",
                        collection: c.name,
                        path,
                        mode: "dark",
                        value: e.target.value,
                      })
                    }
                  />
                </label>
              </div>
            ))}
          </div>
        ))}

        {findings !== null && (
          <div className="lint-section">
            <div className="collection-name">
              디자인 검사 — 하드코딩 색 {findings.length}건
              {findings.length > 0 && (
                <button className="lint-fix" onClick={fixAll}>
                  모두 치환
                </button>
              )}
            </div>
            <div className="lint-list">
              {findings.map((f, i) => (
                <div className="lint-row" key={`${f.id}-${f.field}-${i}`}>
                  <span className="lint-node">{f.name}</span>
                  <span className="lint-field">
                    {f.field === "fill" ? "채움" : f.field === "stroke" ? "테두리" : "텍스트"} {f.raw}
                  </span>
                  <span className="lint-arrow">→</span>
                  <span className="lint-alias">{f.alias}</span>
                </div>
              ))}
              {findings.length === 0 && <p className="board-empty">하드코딩 색이 없습니다</p>}
            </div>
          </div>
        )}

        <div className="modal-actions">
          <button onClick={onClose}>닫기</button>
        </div>
      </div>
    </div>
  );
}
