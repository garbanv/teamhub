"use client";

import * as React from "react";

export type BoardApi = {
  updateNodeData: (id: string, patch: Record<string, unknown>) => void;
  readOnly: boolean;
};

export const BoardContext = React.createContext<BoardApi | null>(null);

export function useBoard() {
  const ctx = React.useContext(BoardContext);
  if (!ctx) throw new Error("useBoard must be used inside BoardContext");
  return ctx;
}

/** Only http(s) and mailto links are ever rendered as clickable. */
export function safeUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}
