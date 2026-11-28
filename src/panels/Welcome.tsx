import React from "react";
import type { Document } from "../model/types";
import { blankDocument, dashboardDocument, easeuiDocument, mobileDocument } from "../model/templates";
import "./panels.css";

export interface WelcomeOption {
  id: string;
  title: string;
  desc: string;
  make: () => Document;
}

const OPTIONS: WelcomeOption[] = [
  { id: "blank", title: "빈 문서", desc: "흰 캔버스에서 직접 시작", make: blankDocument },
  { id: "mobile", title: "모바일 앱", desc: "390×844 홈 화면 레이아웃", make: mobileDocument },
  { id: "dashboard", title: "대시보드", desc: "사이드바 + 지표 카드 구성", make: dashboardDocument },
  { id: "easeui", title: "EaseUI 데모", desc: "에이전트 콘솔 예시 화면", make: easeuiDocument },
];

export default function Welcome({ onPick }: { onPick: (doc: Document) => void }): React.ReactElement {
  return (
    <div className="variables-overlay" role="dialog" aria-label="시작하기">
      <div className="welcome-modal">
        <h2>DESIGN Studio</h2>
        <p className="welcome-sub">로컬 퍼스트 디자인 스튜디오 · 모든 데이터는 브라우저에만 저장됩니다</p>
        <div className="welcome-grid">
          {OPTIONS.map((o) => (
            <button key={o.id} className="welcome-option" onClick={() => onPick(o.make())}>
              <strong>{o.title}</strong>
              <span>{o.desc}</span>
            </button>
          ))}
        </div>
        <p className="welcome-hint">⌘K 명령 팔레트 · 우클릭 메뉴 · Shift+1 전체 보기</p>
      </div>
    </div>
  );
}
