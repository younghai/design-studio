import React, { useEffect, useRef, useState } from "react";
import { StoreProvider, useStore } from "./state/store";
import { loadLocal, saveLocal } from "./io/documentIo";
import Toolbar from "./panels/Toolbar";
import LayersPanel from "./panels/LayersPanel";
import Inspector from "./panels/Inspector";
import VariablesPanel from "./panels/VariablesPanel";
import CommandPalette from "./panels/CommandPalette";
import Welcome from "./panels/Welcome";
import StatusBoard from "./panels/StatusBoard";
import CanvasView from "./canvas/CanvasView";
import { installTextMeasurer } from "./canvas/measureBridge";
import CodegenPanel from "./devmode/CodegenPanel";
import { useShortcuts } from "./app/shortcuts";
import ErrorBoundary from "./app/ErrorBoundary";

function AppInner(): React.ReactElement {
  const { state, dispatch } = useStore();
  const [variablesOpen, setVariablesOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [measureTick, setMeasureTick] = useState(0);
  // Boot-time gate: only users with no document and no prior choice see it.
  const [welcomeOpen, setWelcomeOpen] = useState(() => {
    try {
      return !localStorage.getItem("design-studio-doc-v1") && !localStorage.getItem("design-studio-welcomed");
    } catch {
      return false;
    }
  });
  const restoredRef = useRef(false);
  useShortcuts();

  useEffect(() => {
    let cancelled = false;
    installTextMeasurer().then(() => {
      if (!cancelled) setMeasureTick((t) => t + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const saved = loadLocal();
    if (saved) {
      dispatch({ type: "restore", doc: saved });
      if (!localStorage.getItem("design-studio-backup-hint")) {
        localStorage.setItem("design-studio-backup-hint", "1");
        dispatch({
          type: "toast",
          message: "문서는 이 브라우저에만 저장됩니다. '내보내기'로 JSON 백업을 만들어 보세요.",
        });
        window.setTimeout(() => dispatch({ type: "toast", message: null }), 6000);
      }
    }
  }, [dispatch]);

  useEffect(() => {
    const timer = window.setTimeout(() => saveLocal(state.doc), 500);
    return () => window.clearTimeout(timer);
  }, [state.doc]);

  return (
    <div className="app-shell">
      <Toolbar variablesOpen={variablesOpen} onToggleVariables={() => setVariablesOpen((v) => !v)} />
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <LayersPanel />
        {state.view === "board" ? <StatusBoard /> : <CanvasView measureTick={measureTick} />}
        {state.devMode ? <CodegenPanel /> : <Inspector />}
      </div>
      {variablesOpen && <VariablesPanel onClose={() => setVariablesOpen(false)} />}
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} />}
      {welcomeOpen && (
        <Welcome
          onPick={(doc) => {
            dispatch({ type: "load-document", doc });
            try {
              localStorage.setItem("design-studio-welcomed", "1");
            } catch {
              // private mode — welcome may reappear; harmless
            }
            setWelcomeOpen(false);
          }}
        />
      )}
      {state.toast && <div className="toast">{state.toast}</div>}
    </div>
  );
}

export default function App(): React.ReactElement {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppInner />
      </StoreProvider>
    </ErrorBoundary>
  );
}
