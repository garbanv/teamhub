import { createServer, type IncomingMessage } from "node:http";
import type { Duplex } from "node:stream";

import * as decoding from "lib0/decoding";
import * as encoding from "lib0/encoding";
import { WebSocketServer, type WebSocket } from "ws";
import * as awarenessProtocol from "y-protocols/awareness";
import * as syncProtocol from "y-protocols/sync";
import * as Y from "yjs";

import { auth } from "./auth";
import { loadBoardState, saveBoardState } from "./whiteboards";
import { getWorkspaceRole } from "./workspaces";

const MSG_SYNC = 0;
const MSG_AWARENESS = 1;
const MSG_SAVED = 2; // server -> clients: everything up to now is in the database
const SAVE_DELAY_MS = 1000;

type Room = {
  id: string;
  doc: Y.Doc;
  awareness: awarenessProtocol.Awareness;
  conns: Map<WebSocket, Set<number>>;
  lastUserId: string | null;
  saveTimer: ReturnType<typeof setTimeout> | null;
  dirty: boolean;
};

const rooms = new Map<string, Promise<Room>>();

/** Plain text of every text-bearing node, used for search. */
function extractText(doc: Y.Doc) {
  const parts: string[] = [];
  doc.getMap("nodes").forEach((value) => {
    const data = (value as { data?: Record<string, unknown> } | null)?.data;
    if (!data) return;
    for (const key of ["label", "text", "title", "url"]) {
      if (typeof data[key] === "string") parts.push(data[key] as string);
    }
    const rows = data.rows;
    if (Array.isArray(rows)) {
      for (const row of rows) {
        if (Array.isArray(row)) {
          parts.push(...row.filter((c): c is string => typeof c === "string"));
        }
      }
    }
  });
  return parts.join(" ").slice(0, 50_000);
}

async function persist(room: Room) {
  if (!room.dirty) return;
  room.dirty = false;
  try {
    await saveBoardState({
      boardId: room.id,
      ydoc: Y.encodeStateAsUpdate(room.doc),
      contentText: extractText(room.doc),
      userId: room.lastUserId,
    });
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MSG_SAVED);
    const message = encoding.toUint8Array(encoder);
    room.conns.forEach((_ids, conn) => send(conn, message));
  } catch (error) {
    room.dirty = true;
    console.error("[whiteboard] save failed", error);
  }
}

function scheduleSave(room: Room) {
  room.dirty = true;
  if (room.saveTimer) return;
  room.saveTimer = setTimeout(() => {
    room.saveTimer = null;
    void persist(room);
  }, SAVE_DELAY_MS);
}

async function createRoom(id: string): Promise<Room> {
  const state = await loadBoardState(id);
  const doc = new Y.Doc();
  if (state?.ydoc) Y.applyUpdate(doc, new Uint8Array(state.ydoc));
  const room: Room = {
    id,
    doc,
    awareness: new awarenessProtocol.Awareness(doc),
    conns: new Map(),
    lastUserId: null,
    saveTimer: null,
    dirty: false,
  };
  room.awareness.setLocalState(null);

  doc.on("update", (update: Uint8Array, origin: unknown) => {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MSG_SYNC);
    syncProtocol.writeUpdate(encoder, update);
    const message = encoding.toUint8Array(encoder);
    room.conns.forEach((_ids, conn) => send(conn, message));
    if (origin !== "load") scheduleSave(room);
  });

  room.awareness.on(
    "update",
    (
      { added, updated, removed }: { added: number[]; updated: number[]; removed: number[] },
      origin: unknown,
    ) => {
      const changed = [...added, ...updated, ...removed];
      if (origin && room.conns.has(origin as WebSocket)) {
        const ids = room.conns.get(origin as WebSocket)!;
        added.forEach((c) => ids.add(c));
        removed.forEach((c) => ids.delete(c));
      }
      const encoder = encoding.createEncoder();
      encoding.writeVarUint(encoder, MSG_AWARENESS);
      encoding.writeVarUint8Array(
        encoder,
        awarenessProtocol.encodeAwarenessUpdate(room.awareness, changed),
      );
      const message = encoding.toUint8Array(encoder);
      room.conns.forEach((_ids, conn) => send(conn, message));
    },
  );
  return room;
}

function send(conn: WebSocket, message: Uint8Array) {
  if (conn.readyState === conn.OPEN) {
    conn.send(message, (error) => {
      if (error) conn.close();
    });
  }
}

async function closeConn(room: Room, conn: WebSocket) {
  const ids = room.conns.get(conn);
  room.conns.delete(conn);
  if (ids) {
    awarenessProtocol.removeAwarenessStates(room.awareness, [...ids], null);
  }
  if (room.conns.size === 0) {
    if (room.saveTimer) clearTimeout(room.saveTimer);
    room.saveTimer = null;
    await persist(room);
    if (room.conns.size === 0) {
      rooms.delete(room.id);
      room.awareness.destroy();
      room.doc.destroy();
    }
  }
}

function handleMessage(room: Room, conn: WebSocket, data: Uint8Array, userId: string) {
  const decoder = decoding.createDecoder(data);
  const type = decoding.readVarUint(decoder);
  if (type === MSG_SYNC) {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, MSG_SYNC);
    room.lastUserId = userId;
    syncProtocol.readSyncMessage(decoder, encoder, room.doc, conn);
    if (encoding.length(encoder) > 1) send(conn, encoding.toUint8Array(encoder));
  } else if (type === MSG_AWARENESS) {
    awarenessProtocol.applyAwarenessUpdate(
      room.awareness,
      decoding.readVarUint8Array(decoder),
      conn,
    );
  }
}

function allowedOrigin(origin: string | undefined, hostHeader: string | undefined) {
  if (!origin) return false;
  // The realtime port shares a hostname with the app, so a page served from
  // the same host (any port) is same-site. Cross-site origins never match.
  try {
    const originHost = new URL(origin).hostname;
    const requestHost = (hostHeader ?? "").replace(/:\d+$/, "").replace(/^\[|\]$/g, "");
    if (requestHost && originHost.replace(/^\[|\]$/g, "") === requestHost) return true;
  } catch {
    return false;
  }
  const allowed = new Set(
    [
      process.env.BETTER_AUTH_URL,
      process.env.NEXT_PUBLIC_APP_URL,
      ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(","),
    ]
      .map((o) => o?.trim().replace(/\/$/, ""))
      .filter(Boolean),
  );
  if (process.env.NODE_ENV !== "production") {
    allowed.add("http://localhost:3000");
  }
  return allowed.has(origin.replace(/\/$/, ""));
}

async function authorize(request: IncomingMessage) {
  if (!allowedOrigin(request.headers.origin, request.headers.host)) {
    console.warn("[whiteboard] rejected origin", request.headers.origin);
    return null;
  }
  const url = new URL(request.url ?? "", "http://localhost");
  const match = url.pathname.match(/^\/ws\/whiteboards\/([0-9a-f-]{36})$/i);
  if (!match) return null;

  const session = await auth.api.getSession({
    headers: new Headers({ cookie: request.headers.cookie ?? "" }),
  });
  if (!session?.user) return null;

  const board = await loadBoardState(match[1]);
  if (!board) return null;
  const role = await getWorkspaceRole(board.workspaceId, session.user.id);
  if (!role) return null;
  return { boardId: match[1], userId: session.user.id };
}

const globalForRealtime = globalThis as unknown as { hubRealtime?: boolean };

export function startWhiteboardRealtime() {
  if (globalForRealtime.hubRealtime) return;
  globalForRealtime.hubRealtime = true;

  const port = Number.parseInt(process.env.REALTIME_PORT ?? "3001", 10);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 * 1024 });
  const server = createServer((_req, res) => {
    res.writeHead(404).end();
  });

  server.on("upgrade", (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    authorize(request)
      .then((ctx) => {
        if (!ctx) {
          socket.write("HTTP/1.1 401 Unauthorized\r\n\r\n");
          socket.destroy();
          return;
        }
        wss.handleUpgrade(request, socket, head, (conn) => {
          void onConnection(conn, ctx.boardId, ctx.userId);
        });
      })
      .catch((error) => {
        console.error("[whiteboard] upgrade failed", error);
        socket.destroy();
      });
  });

  server.on("error", (error) => {
    console.error("[whiteboard] realtime server error", error);
  });
  server.listen(port, () => {
    console.log(`[whiteboard] realtime listening on :${port}`);
  });
}

export async function onConnection(conn: WebSocket, boardId: string, userId: string) {
  conn.binaryType = "arraybuffer";

  // Listen before the room has loaded: the client sends sync step 1 as soon as
  // the socket opens, and a message that arrives with no listener is dropped,
  // which leaves the board empty until a reload. Queue until the room is ready.
  let room: Room | null = null;
  let closed = false;
  const queued: Uint8Array[] = [];
  const receive = (data: Uint8Array) => {
    try {
      handleMessage(room!, conn, data, userId);
    } catch (error) {
      console.error("[whiteboard] bad message", error);
    }
  };
  conn.on("message", (data: ArrayBuffer) => {
    const bytes = new Uint8Array(data);
    if (room) receive(bytes);
    else queued.push(bytes);
  });
  conn.on("close", () => {
    closed = true;
    if (room) void closeConn(room, conn);
  });
  conn.on("error", () => conn.close());

  let promise = rooms.get(boardId);
  if (!promise) {
    promise = createRoom(boardId);
    rooms.set(boardId, promise);
    promise.catch(() => rooms.delete(boardId));
  }
  let loaded: Room;
  try {
    loaded = await promise;
  } catch {
    conn.close();
    return;
  }

  if (closed) {
    // Gone while the room loaded: release the room if nobody else holds it.
    void closeConn(loaded, conn);
    return;
  }

  room = loaded;
  room.conns.set(conn, new Set());
  for (const data of queued.splice(0)) receive(data);

  // Initial sync step 1 + current awareness.
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MSG_SYNC);
  syncProtocol.writeSyncStep1(encoder, room.doc);
  send(conn, encoding.toUint8Array(encoder));
  const states = room.awareness.getStates();
  if (states.size > 0) {
    const aw = encoding.createEncoder();
    encoding.writeVarUint(aw, MSG_AWARENESS);
    encoding.writeVarUint8Array(
      aw,
      awarenessProtocol.encodeAwarenessUpdate(room.awareness, [...states.keys()]),
    );
    send(conn, encoding.toUint8Array(aw));
  }
}
