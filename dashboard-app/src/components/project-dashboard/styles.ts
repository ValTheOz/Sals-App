import type { CSSProperties } from "react";

export const DASH_BG = "#0a0f1a";
export const CARD_BG = "#0c0c1a";
export const BORDER = "rgba(255,255,255,0.06)";
export const FONT = "'Monaco','SF Mono','Menlo',monospace";

export const cardStyle: CSSProperties = {
  padding: "10px 12px",
  background: CARD_BG,
  borderRadius: 8,
  textAlign: "center" as const,
  cursor: "pointer",
  transition: "all 0.15s",
};

export const tabBarStyle: CSSProperties = {
  display: "flex",
  gap: 0,
  borderBottom: `1px solid ${BORDER}`,
  padding: "0 8px",
  background: "rgba(5,5,16,0.6)",
  flexShrink: 0,
};

export const hdrStyle = (color: string): CSSProperties => ({
  display: "flex",
  alignItems: "center",
  gap: 8,
  padding: "8px 12px",
  borderBottom: `1px solid ${BORDER}`,
  background: "rgba(5,5,16,0.8)",
  flexShrink: 0,
});

export const spinnerCSS = `@keyframes ozSpin { to { transform: rotate(360deg); } }`;
