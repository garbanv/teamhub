"use client";

import * as React from "react";
import {
  Handle,
  NodeResizer,
  Position,
  type NodeProps,
} from "@xyflow/react";
import { ExternalLink, Link2, Plus, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { safeUrl, useBoard } from "../board-context";

export const STICKY_COLORS = ["#fde68a", "#fecaca", "#bbf7d0", "#bfdbfe", "#e9d5ff", "#fed7aa"];

type Data = Record<string, unknown>;
const str = (v: unknown, fallback = "") => (typeof v === "string" ? v : fallback);

function Handles() {
  const sides = [Position.Top, Position.Right, Position.Bottom, Position.Left];
  return (
    <>
      {sides.map((side) => (
        <Handle
          key={side}
          id={side}
          type="source"
          position={side}
          className="!size-2.5 !border-primary/60 !bg-background opacity-0 transition-opacity group-hover/node:opacity-100"
        />
      ))}
    </>
  );
}

function Resizer({ selected, min = 60 }: { selected?: boolean; min?: number }) {
  const { readOnly } = useBoard();
  return (
    <NodeResizer
      isVisible={Boolean(selected) && !readOnly}
      minWidth={min}
      minHeight={min / 1.5}
      lineClassName="!border-primary/50"
      handleClassName="!size-2 !rounded-sm !border-primary !bg-background"
    />
  );
}

function Editable({
  id,
  field,
  value,
  placeholder,
  className,
  style,
}: {
  id: string;
  field: string;
  value: string;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  const { updateNodeData, readOnly } = useBoard();
  return (
    <textarea
      value={value}
      readOnly={readOnly}
      placeholder={placeholder}
      onChange={(e) => updateNodeData(id, { [field]: e.target.value })}
      className={cn(
        "nodrag nowheel nopan size-full resize-none bg-transparent outline-none placeholder:opacity-40",
        className,
      )}
      style={style}
    />
  );
}

export function StickyNode({ id, data, selected }: NodeProps) {
  const d = data as Data;
  return (
    <div
      className="group/node size-full rounded-sm p-3 shadow-md"
      style={{ background: str(d.color, STICKY_COLORS[0]) }}
    >
      <Resizer selected={selected} min={90} />
      <Handles />
      <Editable
        id={id}
        field="text"
        value={str(d.text)}
        placeholder="Type…"
        className="text-[0.8125rem] leading-5 text-neutral-900"
      />
    </div>
  );
}

export function TextNode({ id, data, selected }: NodeProps) {
  const d = data as Data;
  return (
    <div
      className={cn(
        "group/node size-full rounded p-1",
        selected && "outline outline-1 outline-primary/40",
      )}
    >
      <Resizer selected={selected} min={60} />
      <Handles />
      <Editable
        id={id}
        field="text"
        value={str(d.text)}
        placeholder="Text"
        className="text-[1.125rem] font-medium leading-7 text-foreground"
      />
    </div>
  );
}

export function ShapeNode({ id, data, selected }: NodeProps) {
  const d = data as Data;
  const shape = str(d.shape, "rect");
  const fill = str(d.color, "#dbeafe");
  return (
    <div className="group/node relative size-full">
      <Resizer selected={selected} min={80} />
      <Handles />
      <svg
        className="absolute inset-0 size-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        {shape === "ellipse" ? (
          <ellipse cx="50" cy="50" rx="49" ry="49" fill={fill} stroke="#475569" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        ) : shape === "diamond" ? (
          <polygon points="50,1 99,50 50,99 1,50" fill={fill} stroke="#475569" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        ) : (
          <rect x="1" y="1" width="98" height="98" rx={shape === "round" ? 14 : 2} fill={fill} stroke="#475569" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
      <div className={cn("absolute inset-0 flex items-center justify-center", shape === "diamond" ? "p-[22%]" : "p-3")}>
        <Editable
          id={id}
          field="label"
          value={str(d.label)}
          placeholder="Label"
          className="text-center text-[0.8125rem] leading-5 text-neutral-900"
          style={{ height: "auto", minHeight: "1.5rem", fieldSizing: "content" } as React.CSSProperties}
        />
      </div>
    </div>
  );
}

export function FrameNode({ id, data, selected }: NodeProps) {
  const { updateNodeData, readOnly } = useBoard();
  const d = data as Data;
  return (
    <div className="group/node size-full rounded-lg border-2 border-dashed border-border bg-muted/20">
      <Resizer selected={selected} min={160} />
      <div className="h-8 px-2 pt-1">
        <input
          value={str(d.label)}
          placeholder="Frame"
          readOnly={readOnly}
          onChange={(e) => updateNodeData(id, { label: e.target.value })}
          className="nodrag w-full bg-transparent text-[0.75rem] font-semibold text-muted-foreground outline-none"
        />
      </div>
    </div>
  );
}

export function TableNode({ id, data, selected }: NodeProps) {
  const { updateNodeData, readOnly } = useBoard();
  const d = data as Data;
  const rows: string[][] = Array.isArray(d.rows) && d.rows.length
    ? (d.rows as unknown[]).map((r) => (Array.isArray(r) ? r.map((c) => str(c)) : []))
    : [["", ""], ["", ""]];
  const cols = Math.max(...rows.map((r) => r.length), 1);

  const set = (next: string[][]) => updateNodeData(id, { rows: next });
  const setCell = (r: number, c: number, value: string) =>
    set(rows.map((row, ri) => (ri === r ? Array.from({ length: cols }, (_, ci) => (ci === c ? value : row[ci] ?? "")) : row)));

  return (
    <div className="group/node rounded-md border border-border bg-card shadow-md">
      <Resizer selected={selected} min={160} />
      <Handles />
      <table className="border-collapse text-[0.75rem]">
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className={r === 0 ? "bg-muted/60 font-semibold" : ""}>
              {Array.from({ length: cols }, (_, c) => (
                <td key={c} className="min-w-24 border border-border/70 p-0">
                  <input
                    value={row[c] ?? ""}
                    readOnly={readOnly}
                    onChange={(e) => setCell(r, c, e.target.value)}
                    className="nodrag h-7 w-full bg-transparent px-2 outline-none"
                  />
                </td>
              ))}
              {!readOnly && (
                <td className="w-5 border-0 p-0 pl-1">
                  <button
                    type="button"
                    aria-label="Remove row"
                    disabled={rows.length <= 1}
                    onClick={() => set(rows.filter((_, i) => i !== r))}
                    className="nodrag text-muted-foreground/40 opacity-0 hover:text-destructive group-hover/node:opacity-100"
                  >
                    <X className="size-3" />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {!readOnly && (
        <div className="flex gap-1 border-t border-border/60 p-1 opacity-0 group-hover/node:opacity-100">
          <button
            type="button"
            onClick={() => set([...rows, Array(cols).fill("")])}
            className="nodrag inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.625rem] text-muted-foreground hover:bg-muted"
          >
            <Plus className="size-3" /> Row
          </button>
          <button
            type="button"
            onClick={() => set(rows.map((row) => [...Array.from({ length: cols }, (_, i) => row[i] ?? ""), ""]))}
            className="nodrag inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[0.625rem] text-muted-foreground hover:bg-muted"
          >
            <Plus className="size-3" /> Column
          </button>
          <button
            type="button"
            disabled={cols <= 1}
            onClick={() => set(rows.map((row) => row.slice(0, cols - 1)))}
            className="nodrag ml-auto rounded px-1.5 py-0.5 text-[0.625rem] text-muted-foreground hover:bg-muted"
          >
            − Column
          </button>
        </div>
      )}
    </div>
  );
}

export function LinkNode({ id, data, selected }: NodeProps) {
  const { updateNodeData, readOnly } = useBoard();
  const d = data as Data;
  const href = safeUrl(d.url);
  return (
    <div className="group/node w-72 rounded-lg border border-border bg-card p-3 shadow-md">
      <Resizer selected={selected} min={200} />
      <Handles />
      <div className="flex items-center gap-2">
        <Link2 className="size-4 shrink-0 text-primary" />
        <input
          value={str(d.title)}
          readOnly={readOnly}
          placeholder="Link title"
          onChange={(e) => updateNodeData(id, { title: e.target.value })}
          className="nodrag min-w-0 flex-1 bg-transparent text-[0.8125rem] font-medium outline-none"
        />
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Open link"
            className="nodrag text-muted-foreground hover:text-primary"
          >
            <ExternalLink className="size-3.5" />
          </a>
        )}
      </div>
      <input
        value={str(d.url)}
        readOnly={readOnly}
        placeholder="https://…"
        onChange={(e) => updateNodeData(id, { url: e.target.value })}
        className="nodrag mt-2 w-full truncate bg-transparent text-[0.6875rem] text-muted-foreground outline-none"
      />
    </div>
  );
}

export function ImageNode({ data, selected }: NodeProps) {
  const d = data as Data;
  const url = str(d.url);
  // Only same-origin uploaded files are rendered.
  const ok = url.startsWith("/api/workspaces/");
  return (
    <div className="group/node size-full overflow-hidden rounded-md border border-border bg-card shadow-md">
      <Resizer selected={selected} min={80} />
      <Handles />
      {ok ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={str(d.name, "Board image")}
          draggable={false}
          className="size-full object-contain"
        />
      ) : (
        <div className="flex size-full items-center justify-center text-[0.6875rem] text-muted-foreground">
          Image unavailable
        </div>
      )}
    </div>
  );
}

export const nodeTypes = {
  sticky: StickyNode,
  text: TextNode,
  shape: ShapeNode,
  frame: FrameNode,
  table: TableNode,
  link: LinkNode,
  image: ImageNode,
};
