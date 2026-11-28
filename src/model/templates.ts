import type { Document, StudioNode } from "./types";
import { solid } from "./types";
import { CORE_COLLECTION, EASEUI_COLLECTION, makeInitialDocument } from "./fixtures";

let seq = 0;
function nid(): string {
  seq += 1;
  return `t${Date.now()}-${seq}`;
}

function frame(name: string, x: number, y: number, w: number, h: number, opts: Partial<StudioNode> = {}): StudioNode {
  return {
    id: nid(),
    name,
    kind: "frame",
    x,
    y,
    width: w,
    height: h,
    sizingW: "fixed",
    sizingH: "fixed",
    visible: true,
    devStatus: "design",
    style: { fills: [], effects: [] },
    children: [],
    ...opts,
  };
}

function text(name: string, str: string, size: number, weight = 400, color = "$easeui.text.primary"): StudioNode {
  return {
    id: nid(),
    name,
    kind: "text",
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    sizingW: "hug",
    sizingH: "hug",
    visible: true,
    devStatus: "design",
    text: { text: str, fontSize: size, fontWeight: weight, color, lineHeight: 1.3 },
    style: { fills: [], effects: [] },
    children: [],
  };
}

function doc(name: string, pages: StudioNode[]): Document {
  return {
    schemaVersion: 2,
    name,
    mode: "dark",
    collections: [CORE_COLLECTION, EASEUI_COLLECTION],
    pages,
  };
}

export function blankDocument(): Document {
  return doc("새 문서", [
    frame("Screen 1", 0, 0, 1440, 900, {
      style: { fills: [solid("#101418")], effects: [] },
    }),
  ]);
}

export function mobileDocument(): Document {
  const rows = ["주문 내역", "배송 조회", "찜한 상품", "설정"].map((label, i) =>
    frame(`목록 ${i + 1}`, 0, 0, 342, 64, {
      sizingW: "fixed",
      style: { fills: [solid("$easeui.bg.panel")], stroke: "$easeui.border.subtle", strokeWidth: 1, radius: 12, effects: [] },
      layout: { dir: "row", gap: 12, padding: [12, 14, 12, 14], align: "center", justify: "start" },
      children: [
        frame(`아이콘 ${i + 1}`, 0, 0, 40, 40, {
          style: { fills: [solid(i % 2 ? "$easeui.accent.violet" : "$easeui.accent.blue")], radius: 10, effects: [] },
        }),
        frame(`텍스트 열 ${i + 1}`, 0, 0, 0, 0, {
          sizingW: "hug",
          sizingH: "hug",
          style: { fills: [], effects: [] },
          layout: { dir: "column", gap: 2, padding: [0, 0, 0, 0], align: "start", justify: "start" },
          children: [
            text(`${label} 제목`, label, 14, 600),
            text(`${label} 설명`, "간단한 설명 텍스트", 12, 400, "$easeui.text.secondary"),
          ],
        }),
      ],
    })
  );

  const page = frame("모바일 - 홈", 0, 0, 390, 844, {
    style: { fills: [solid("$easeui.bg.panel")], effects: [] },
    layout: { dir: "column", gap: 16, padding: [24, 24, 24, 24], align: "start", justify: "start" },
    children: [
      frame("앱 헤더", 0, 0, 342, 56, {
        style: { fills: [], effects: [] },
        layout: { dir: "row", gap: 12, padding: [0, 0, 0, 0], align: "center", justify: "space-between" },
        children: [text("앱 이름", "내 앱", 18, 700), text("알림", "🔔", 16, 400)],
      }),
      frame("히어로 카드", 0, 0, 342, 96, {
        style: { fills: [solid("$easeui.accent.blue")], radius: 14, effects: [] },
        layout: { dir: "column", gap: 6, padding: [18, 18, 18, 18], align: "start", justify: "center" },
        children: [
          text("프로모션", "첫 구매 30% 할인", 16, 700, "#ffffff"),
          text("프로모션 설명", "지금 바로 사용해 보세요", 12, 400, "#ffffffcc"),
        ],
      }),
      ...rows,
    ],
  });
  return doc("모바일 앱", [page]);
}

export function dashboardDocument(): Document {
  const stat = (label: string, value: string, accent: string): StudioNode =>
    frame(`${label} 카드`, 0, 0, 0, 0, {
      sizingW: "fill",
      sizingH: "hug",
      style: { fills: [solid("$easeui.bg.panel")], stroke: "$easeui.border.subtle", strokeWidth: 1, radius: 12, effects: [] },
      layout: { dir: "column", gap: 8, padding: [18, 18, 18, 18], align: "start", justify: "start" },
      children: [
        text(`${label} 라벨`, label, 12, 500, "$easeui.text.secondary"),
        text(`${label} 값`, value, 24, 700, accent),
      ],
    });

  const menu = ["개요", "분석", "고객", "주문", "설정"].map((m) =>
    frame(`메뉴 ${m}`, 0, 0, 0, 0, {
      sizingW: "hug",
      sizingH: "hug",
      style: { fills: [], effects: [] },
      layout: { dir: "row", gap: 8, padding: [8, 12, 8, 12], align: "center", justify: "start" },
      children: [text(m, m, 13, m === "개요" ? 600 : 400, m === "개요" ? "$easeui.text.primary" : "$easeui.text.secondary")],
    })
  );

  const page = frame("대시보드", 0, 0, 1440, 900, {
    style: { fills: [solid("#101418")], effects: [] },
    layout: { dir: "column", gap: 20, padding: [24, 28, 24, 28], align: "start", justify: "start" },
    children: [
      frame("상단 바", 0, 0, 1384, 52, {
        style: { fills: [], effects: [] },
        layout: { dir: "row", gap: 12, padding: [0, 0, 0, 0], align: "center", justify: "space-between" },
        children: [text("타이틀", "운영 대시보드", 18, 700), text("기간", "최근 30일", 12, 400, "$easeui.text.secondary")],
      }),
      frame("본문", 0, 0, 1384, 760, {
        style: { fills: [], effects: [] },
        layout: { dir: "row", gap: 20, padding: [0, 0, 0, 0], align: "start", justify: "start" },
        children: [
          frame("사이드바", 0, 0, 200, 760, {
            style: { fills: [solid("$easeui.bg.panel")], radius: 14, effects: [] },
            layout: { dir: "column", gap: 4, padding: [16, 10, 16, 10], align: "start", justify: "start" },
            children: menu,
          }),
          frame("메인 열", 0, 0, 0, 760, {
            sizingW: "fill",
            sizingH: "fixed",
            style: { fills: [], effects: [] },
            layout: { dir: "column", gap: 20, padding: [0, 0, 0, 0], align: "start", justify: "start" },
            children: [
              frame("지표 행", 0, 0, 0, 0, {
                sizingW: "fill",
                sizingH: "hug",
                style: { fills: [], effects: [] },
                layout: { dir: "row", gap: 20, padding: [0, 0, 0, 0], align: "start", justify: "start" },
                children: [
                  stat("매출", "₩128M", "$easeui.accent.emerald"),
                  stat("주문", "1,204", "$easeui.accent.blue"),
                  stat("이탈", "3.2%", "$easeui.accent.orange"),
                ],
              }),
              frame("차트 카드", 0, 0, 0, 0, {
                sizingW: "fill",
                sizingH: "fill",
                style: { fills: [solid("$easeui.bg.panel")], stroke: "$easeui.border.subtle", strokeWidth: 1, radius: 14, effects: [] },
                layout: { dir: "column", gap: 12, padding: [20, 20, 20, 20], align: "start", justify: "start" },
                children: [
                  text("차트 제목", "주간 추이", 14, 600),
                  text("차치 플레이스홀더", "이 영역에 차트를 배치합니다", 12, 400, "$easeui.text.muted"),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });
  return doc("대시보드", [page]);
}

export { makeInitialDocument as easeuiDocument };
