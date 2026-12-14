"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Background,
  ConnectionMode,
  Controls,
  getNodesBounds,
  getViewportForBounds,
  MarkerType,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  ViewportPortal,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { toPng } from "html-to-image";
import {
  ArrowLeft,
  Circle,
  Diamond,
  Download,
  Frame,
  ImagePlus,
  Link2,
  Redo2,
  Square,
  StickyNote,
  Table2,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { WebsocketProvider } from "y-websocket";
import * as Y from "yjs";

import { Button } from "@/components/ui/button";
import type { WhiteboardListItem } from "@/lib/types";
import { cn } from "@/lib/utils";
import { BoardContext, type BoardApi } from "./board-context";
import { nodeTypes, STICKY_COLORS } from "./nodes";

const LOCAL = "local";
const CURSOR_COLORS = ["#ef4444", "#f97316", "#10b981", "#06b6d4", "#6366f1", "#d946ef"];

type Props = {
  board: WhiteboardListItem;
  workspaceId: string;
  workspaceSlug: string;
  currentUser: { id: string; name: string };
  canDelete: boolean;
};

type Peer = { name: string; color: string; cursor: { x: number; y: number } | null };

function realtimeBase() {
  const configured = process.env.NEXT_PUBLIC_REALTIME_URL;
  if (configured) return configured.replace(/\/$/, "");
  const { protocol, hostname, host } = window.location;
  const ws = protocol === "https:" ? "wss:" : "ws:";
  // `next dev` has no reverse proxy, so talk to the realtime port directly.
  // Everywhere else the proxy routes /ws/* to the realtime server.
  return process.env.NODE_ENV === "development"
    ? `${ws}//${hostname}:3001`
    : `${ws}//${host}`;
}

function colorFor(id: string) {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return CURSOR_COLORS[h % CURSOR_COLORS.length];
}

function strip<T extends Node | Edge>(item: T): T {
  const { selected, dragging, measured, ...rest } = item as T & {
    selected?: boolean;
    dragging?: boolean;
    measured?: unknown;
  };
  void selected;
  void dragging;
  void measured;
  return rest as T;
}

function Canvas({ board, workspaceId, workspaceSlug, currentUser, canDelete }: Props) {
  const router = useRouter();
  const flow = useReactFlow();
  const [nodes, setNodes] = React.useState<Node[]>([]);
  const [edges, setEdges] = React.useState<Edge[]>([]);
  const [status, setStatus] = React.useState<"connecting" | "connected" | "disconnected">("connecting");
  const [synced, setSynced] = React.useState(false);
  const [saveState, setSaveState] = React.useState<"saved" | "saving">("saved");
  const [peers, setPeers] = React.useState<Map<number, Peer>>(new Map());
  const [title, setTitle] = React.useState(board.title);
  const [canUndo, setCanUndo] = React.useState(false);
  const [canRedo, setCanRedo] = React.useState(false);
  const fileRef = React.useRef<HTMLInputElement>(null);
  const fittedRef = React.useRef(false);
  const flowRef = React.useRef(flow);
  flowRef.current = flow;
  const wrapperRef = React.useRef<HTMLDivElement>(null);

  const docRef = React.useRef<Y.Doc | null>(null);
  const providerRef = React.useRef<WebsocketProvider | null>(null);
  const undoRef = React.useRef<Y.UndoManager | null>(null);
  const selectedRef = React.useRef<{ nodes: Set<string>; edges: Set<string> }>({
    nodes: new Set(),
    edges: new Set(),
  });

  React.useEffect(() => {
    const doc = new Y.Doc();
    const yNodes = doc.getMap<Node>("nodes");
    const yEdges = doc.getMap<Edge>("edges");
    docRef.current = doc;

    const syncNodes = () =>
      setNodes((prev) => {
        const measured = new Map(prev.map((n) => [n.id, n.measured]));
        return Array.from(yNodes.values()).map((n) => ({
          ...n,
          selected: selectedRef.current.nodes.has(n.id),
          measured: measured.get(n.id),
        }));
      });
    const syncEdges = () =>
      setEdges(
        Array.from(yEdges.values()).map((e) => ({
          ...e,
          selected: selectedRef.current.edges.has(e.id),
        })),
      );
    yNodes.observe(syncNodes);
    yEdges.observe(syncEdges);

    const undo = new Y.UndoManager([yNodes, yEdges], {
      trackedOrigins: new Set([LOCAL]),
      captureTimeout: 400,
    });
    const refreshUndo = () => {
      setCanUndo(undo.undoStack.length > 0);
      setCanRedo(undo.redoStack.length > 0);
    };
    undo.on("stack-item-added", refreshUndo);
    undo.on("stack-item-popped", refreshUndo);
    undoRef.current = undo;

    const provider = new WebsocketProvider(`${realtimeBase()}/ws/whiteboards`, board.id, doc);
    providerRef.current = provider;
    // Server -> client message 2: the latest changes are stored in the database.
    provider.messageHandlers[2] = () => setSaveState("saved");
    doc.on("update", (_update: Uint8Array, origin: unknown) => {
      if (origin === LOCAL) setSaveState("saving");
    });
    provider.on("status", ({ status: s }: { status: "connecting" | "connected" | "disconnected" }) =>
      setStatus(s),
    );
    provider.on("sync", (isSynced: boolean) => {
      if (isSynced) {
        setSynced(true);
        syncNodes();
        syncEdges();
        if (!fittedRef.current) {
          fittedRef.current = true;
          setTimeout(() => {
            if (flowRef.current.getNodes().length > 0) {
              void flowRef.current.fitView({ padding: 0.2, maxZoom: 1 });
            }
          }, 100);
        }
      }
    });

    const awareness = provider.awareness;
    awareness.setLocalStateField("user", {
      name: currentUser.name,
      color: colorFor(currentUser.id),
    });
    const onAwareness = () => {
      const next = new Map<number, Peer>();
      awareness.getStates().forEach((state, clientId) => {
        if (clientId === doc.clientID || !state.user) return;
        next.set(clientId, {
          name: state.user.name,
          color: state.user.color,
          cursor: state.cursor ?? null,
        });
      });
      setPeers(next);
    };
    awareness.on("change", onAwareness);

    return () => {
      awareness.off("change", onAwareness);
      provider.destroy();
      undo.destroy();
      doc.destroy();
      docRef.current = null;
      providerRef.current = null;
      undoRef.current = null;
    };
  }, [board.id, currentUser.id, currentUser.name]);

  const transact = React.useCallback((fn: (n: Y.Map<Node>, e: Y.Map<Edge>) => void) => {
    const doc = docRef.current;
    if (!doc) return;
    doc.transact(() => fn(doc.getMap<Node>("nodes"), doc.getMap<Edge>("edges")), LOCAL);
  }, []);

  const api = React.useMemo<BoardApi>(
    () => ({
      readOnly: false,
      updateNodeData: (id, patch) =>
        transact((n) => {
          const node = n.get(id);
          if (node) n.set(id, { ...node, data: { ...node.data, ...patch } });
        }),
    }),
    [transact],
  );

  const onNodesChange = React.useCallback(
    (changes: NodeChange[]) => {
      for (const c of changes) {
        if (c.type === "select") {
          if (c.selected) selectedRef.current.nodes.add(c.id);
          else selectedRef.current.nodes.delete(c.id);
        }
      }
      setNodes((prev) => applyNodeChanges(changes, prev));
      transact((n) => {
        for (const c of changes) {
          const node = n.get(c.type === "add" || c.type === "replace" ? "" : c.id);
          if (c.type === "position" && c.position && node) {
            n.set(c.id, { ...node, position: c.position });
          } else if (c.type === "dimensions" && c.setAttributes && c.dimensions && node) {
            n.set(c.id, { ...node, width: c.dimensions.width, height: c.dimensions.height });
          } else if (c.type === "remove") {
            n.delete(c.id);
          }
        }
      });
    },
    [transact],
  );

  const onEdgesChange = React.useCallback(
    (changes: EdgeChange[]) => {
      for (const c of changes) {
        if (c.type === "select") {
          if (c.selected) selectedRef.current.edges.add(c.id);
          else selectedRef.current.edges.delete(c.id);
        }
      }
      setEdges((prev) => applyEdgeChanges(changes, prev));
      transact((_n, e) => {
        for (const c of changes) if (c.type === "remove") e.delete(c.id);
      });
    },
    [transact],
  );

  const onConnect = React.useCallback(
    (connection: Connection) => {
      const [edge] = addEdge(
        { ...connection, type: "smoothstep", markerEnd: { type: MarkerType.ArrowClosed } },
        [],
      );
      if (edge) transact((_n, e) => e.set(edge.id, strip(edge)));
    },
    [transact],
  );

  const onEdgeDoubleClick = React.useCallback(
    (_: React.MouseEvent, edge: Edge) => {
      const label = window.prompt("Connector label", typeof edge.label === "string" ? edge.label : "");
      if (label === null) return;
      transact((_n, e) => {
        const current = e.get(edge.id);
        if (current) e.set(edge.id, { ...current, label });
      });
    },
    [transact],
  );

  const center = React.useCallback(() => {
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    const offset = (Math.random() - 0.5) * 240;
    return flow.screenToFlowPosition({
      x: rect.left + rect.width / 2 + offset,
      y: rect.top + rect.height / 2 + offset,
    });
  }, [flow]);

  const add = React.useCallback(
    (partial: Partial<Node> & { type: string }, size: { width: number; height?: number }) => {
      const pos = center();
      const id = crypto.randomUUID();
      const node: Node = {
        id,
        position: { x: pos.x - size.width / 2, y: pos.y - (size.height ?? 60) / 2 },
        data: {},
        width: size.width,
        ...(size.height ? { height: size.height } : {}),
        ...partial,
      };
      selectedRef.current.nodes = new Set([id]);
      transact((n) => n.set(id, node));
    },
    [center, transact],
  );

  async function uploadImage(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Choose an image file.");
      return;
    }
    const form = new FormData();
    form.set("file", file);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/docs/upload`, {
        method: "POST",
        body: form,
      });
      const data = (await res.json()) as { file?: { url: string; name: string }; error?: string };
      if (!res.ok || !data.file) throw new Error(data.error || "Upload failed.");
      const dims = await new Promise<{ w: number; h: number }>((resolve) => {
        const img = new window.Image();
        img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
        img.onerror = () => resolve({ w: 320, h: 220 });
        img.src = URL.createObjectURL(file);
      });
      const width = Math.min(360, dims.w);
      add(
        { type: "image", data: { url: data.file.url, name: data.file.name } },
        { width, height: Math.round((width * dims.h) / dims.w) },
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed.");
    }
  }

  // Paste from anywhere (FigJam, docs, screenshots): images become image
  // nodes, a lone URL becomes a link, other text becomes sticky notes laid
  // out in a grid around the viewport centre. Pastes into a focused field
  // are left alone so node text stays editable.
  const pasteRef = React.useRef<(event: ClipboardEvent) => void>(() => {});
  pasteRef.current = (event: ClipboardEvent) => {
    const target = event.target as HTMLElement | null;
    if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
    const data = event.clipboardData;
    if (!data) return;

    const images = Array.from(data.files).filter((f) => f.type.startsWith("image/"));
    if (images.length > 0) {
      event.preventDefault();
      images.forEach((file) => void uploadImage(file));
      return;
    }

    const text = data.getData("text/plain").replace(/\r\n?/g, "\n").trim();
    if (!text) {
      if (data.types.includes("text/html")) {
        toast.error("Nothing to paste as text. Copy plain text or an image instead.");
      }
      return;
    }
    event.preventDefault();

    if (/^https?:\/\/\S+$/.test(text)) {
      add({ type: "link", data: { title: "", url: text } }, { width: 288 });
      return;
    }

    // Blank lines separate notes; without any, each line is its own note.
    const chunks = (/\n\s*\n/.test(text) ? text.split(/\n\s*\n/) : text.split("\n"))
      .map((c) => c.trim())
      .filter(Boolean)
      .slice(0, 50);
    const size = 160;
    const gap = 20;
    const cols = Math.min(chunks.length, Math.ceil(Math.sqrt(chunks.length)));
    const rows = Math.ceil(chunks.length / cols);
    const rect = wrapperRef.current?.getBoundingClientRect();
    const mid = rect
      ? flow.screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
      : { x: 0, y: 0 };
    const originX = mid.x - (cols * size + (cols - 1) * gap) / 2;
    const originY = mid.y - (rows * size + (rows - 1) * gap) / 2;
    const ids: string[] = [];
    transact((n) => {
      chunks.forEach((chunk, i) => {
        const id = crypto.randomUUID();
        ids.push(id);
        n.set(id, {
          id,
          type: "sticky",
          position: {
            x: originX + (i % cols) * (size + gap),
            y: originY + Math.floor(i / cols) * (size + gap),
          },
          width: size,
          height: size,
          data: { text: chunk, color: STICKY_COLORS[i % STICKY_COLORS.length] },
        });
      });
    });
    selectedRef.current.nodes = new Set(ids);
    if (chunks.length > 1) toast.success(`Pasted ${chunks.length} sticky notes.`);
  };

  React.useEffect(() => {
    const onPaste = (event: ClipboardEvent) => pasteRef.current(event);
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  async function exportPng() {
    const all = flow.getNodes();
    if (all.length === 0) return toast.error("The board is empty.");
    const bounds = getNodesBounds(all);
    const width = 1600;
    const height = Math.max(400, Math.round((width * bounds.height) / Math.max(bounds.width, 1)));
    const viewport = getViewportForBounds(bounds, width, height, 0.2, 4, 0.1);
    const el = wrapperRef.current?.querySelector<HTMLElement>(".react-flow__viewport");
    if (!el) return;
    try {
      const dataUrl = await toPng(el, {
        width,
        height,
        backgroundColor: "#ffffff",
        style: {
          width: `${width}px`,
          height: `${height}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
      });
      const a = document.createElement("a");
      a.download = `${title || "board"}.png`;
      a.href = dataUrl;
      a.click();
    } catch {
      toast.error("Could not export the board.");
    }
  }

  async function saveTitle() {
    const next = title.trim();
    if (!next || next === board.title) {
      setTitle(next || board.title);
      return;
    }
    const res = await fetch(`/api/workspaces/${workspaceId}/whiteboards/${board.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: next }),
    });
    if (!res.ok) toast.error("Could not rename the board.");
    else router.refresh();
  }

  async function deleteBoard() {
    if (!window.confirm("Delete this board for everyone?")) return;
    const res = await fetch(`/api/workspaces/${workspaceId}/whiteboards/${board.id}`, {
      method: "DELETE",
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return toast.error(data.error || "Could not delete the board.");
    router.push(`/w/${workspaceSlug}/whiteboards`);
    router.refresh();
  }

  const onPointerMove = React.useCallback(
    (event: React.PointerEvent) => {
      const awareness = providerRef.current?.awareness;
      if (!awareness) return;
      awareness.setLocalStateField(
        "cursor",
        flow.screenToFlowPosition({ x: event.clientX, y: event.clientY }),
      );
    },
    [flow],
  );

  const tool = (label: string, icon: React.ReactNode, onClick: () => void, disabled = false) => (
    <Button
      key={label}
      type="button"
      variant="ghost"
      size="icon"
      title={label}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="size-8"
    >
      {icon}
    </Button>
  );

  return (
    <BoardContext.Provider value={api}>
      <div className="flex h-[calc(100dvh-3.5rem)] min-h-96 flex-col">
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border/70 px-3">
          <Link
            href={`/w/${workspaceSlug}/whiteboards`}
            aria-label="All boards"
            className="text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" />
          </Link>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={saveTitle}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            maxLength={200}
            aria-label="Board title"
            className="min-w-0 max-w-sm flex-1 truncate rounded bg-transparent px-1.5 py-1 text-[0.8125rem] font-semibold outline-none focus:bg-muted/50"
          />
          <span
            className={cn(
              "ml-1 inline-flex items-center gap-1.5 text-[0.625rem]",
              status === "connected" ? "text-emerald-600" : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "size-1.5 rounded-full",
                status === "connected" ? "bg-emerald-500" : "animate-pulse bg-amber-500",
              )}
            />
            {status === "connected" ? "Live" : status === "connecting" ? "Connecting…" : "Offline"}
          </span>
          {status === "connected" && (
            <span className="text-[0.625rem] text-muted-foreground" aria-live="polite">
              {saveState === "saving" ? "Saving…" : "All changes saved"}
            </span>
          )}
          <div className="ml-auto flex items-center gap-1">
            <div className="mr-2 flex -space-x-1.5">
              {Array.from(peers.values()).slice(0, 5).map((p, i) => (
                <span
                  key={i}
                  title={p.name}
                  className="flex size-6 items-center justify-center rounded-full border-2 border-background text-[0.5625rem] font-semibold text-white"
                  style={{ background: p.color }}
                >
                  {p.name.slice(0, 1).toUpperCase()}
                </span>
              ))}
            </div>
            {canDelete && (
              <Button type="button" variant="ghost" size="sm" onClick={deleteBoard}>
                <Trash2 className="size-3.5" /> Delete
              </Button>
            )}
          </div>
        </div>

        <div ref={wrapperRef} className="relative min-h-0 flex-1" onPointerMove={onPointerMove}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onEdgeDoubleClick={onEdgeDoubleClick}
            connectionMode={ConnectionMode.Loose}
            snapToGrid
            snapGrid={[10, 10]}
            minZoom={0.1}
            maxZoom={3}
            defaultViewport={{ x: 120, y: 80, zoom: 1 }}
            deleteKeyCode={["Backspace", "Delete"]}
            multiSelectionKeyCode="Shift"
            selectionOnDrag
            panOnDrag={[1, 2]}
            proOptions={{ hideAttribution: true }}
            onKeyDown={(e) => {
              const mod = e.metaKey || e.ctrlKey;
              const target = e.target as HTMLElement;
              if (!mod || ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
              if (e.key.toLowerCase() === "z") {
                e.preventDefault();
                if (e.shiftKey) undoRef.current?.redo();
                else undoRef.current?.undo();
              }
            }}
          >
            <Background gap={20} />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable className="!bg-card" />
            <Panel position="top-left" className="!m-3">
              <div className="flex flex-col gap-0.5 rounded-xl border border-border bg-card p-1 shadow-md">
                {tool("Sticky note", <StickyNote className="size-4" />, () =>
                  add(
                    { type: "sticky", data: { text: "", color: STICKY_COLORS[Math.floor(Math.random() * STICKY_COLORS.length)] } },
                    { width: 160, height: 160 },
                  ),
                )}
                {tool("Text", <Type className="size-4" />, () =>
                  add({ type: "text", data: { text: "" } }, { width: 200, height: 40 }),
                )}
                {tool("Rectangle", <Square className="size-4" />, () =>
                  add({ type: "shape", data: { shape: "round", color: "#dbeafe" } }, { width: 160, height: 90 }),
                )}
                {tool("Ellipse", <Circle className="size-4" />, () =>
                  add({ type: "shape", data: { shape: "ellipse", color: "#dcfce7" } }, { width: 150, height: 100 }),
                )}
                {tool("Diamond", <Diamond className="size-4" />, () =>
                  add({ type: "shape", data: { shape: "diamond", color: "#fef9c3" } }, { width: 160, height: 120 }),
                )}
                {tool("Table", <Table2 className="size-4" />, () =>
                  add(
                    { type: "table", data: { rows: [["Column 1", "Column 2", "Column 3"], ["", "", ""], ["", "", ""]] } },
                    { width: 340 },
                  ),
                )}
                {tool("Link", <Link2 className="size-4" />, () =>
                  add({ type: "link", data: { title: "", url: "" } }, { width: 288 }),
                )}
                {tool("Image", <ImagePlus className="size-4" />, () => fileRef.current?.click())}
                {tool("Frame", <Frame className="size-4" />, () =>
                  add({ type: "frame", zIndex: -1, data: { label: "" } }, { width: 480, height: 320 }),
                )}
                <div className="my-0.5 h-px bg-border" />
                {tool("Undo", <Undo2 className="size-4" />, () => undoRef.current?.undo(), !canUndo)}
                {tool("Redo", <Redo2 className="size-4" />, () => undoRef.current?.redo(), !canRedo)}
                {tool("Export PNG", <Download className="size-4" />, exportPng)}
              </div>
            </Panel>

            <ViewportPortal>
              {Array.from(peers.entries()).map(([id, p]) =>
                p.cursor ? (
                  <div
                    key={id}
                    className="pointer-events-none absolute z-50"
                    style={{ transform: `translate(${p.cursor.x}px, ${p.cursor.y}px)` }}
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill={p.color} aria-hidden>
                      <path d="M1 1l5.5 13 2-5.5L14 6.5z" />
                    </svg>
                    <span
                      className="ml-3 rounded px-1.5 py-0.5 text-[0.5625rem] font-medium text-white"
                      style={{ background: p.color }}
                    >
                      {p.name}
                    </span>
                  </div>
                ) : null,
              )}
            </ViewportPortal>
          </ReactFlow>

          {status !== "connected" && (
            <div
              role="alert"
              className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center"
            >
              <p className="rounded-lg border border-amber-500/40 bg-amber-50 px-3 py-1.5 text-[0.6875rem] font-medium text-amber-900 shadow-sm dark:bg-amber-950 dark:text-amber-100">
                {status === "connecting"
                  ? "Connecting to the board…"
                  : "Offline — changes are not being saved. Reconnecting…"}
              </p>
            </div>
          )}

          {synced && nodes.length === 0 && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <p className="rounded-lg bg-card/80 px-4 py-2 text-[0.75rem] text-muted-foreground">
                Empty board. Add a sticky note, shape, table, link or image from the toolbar.
              </p>
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/gif,image/webp,image/avif"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void uploadImage(file);
            }}
          />
        </div>
      </div>
    </BoardContext.Provider>
  );
}

export function WhiteboardEditor(props: Props) {
  return (
    <ReactFlowProvider>
      <Canvas {...props} />
    </ReactFlowProvider>
  );
}
