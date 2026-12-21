import { EventEmitter } from "node:events";

import * as decoding from "lib0/decoding";
import * as encoding from "lib0/encoding";
import { describe, expect, it, vi } from "vitest";
import * as syncProtocol from "y-protocols/sync";
import * as Y from "yjs";

const load = vi.hoisted(() => ({ resolve: null as null | ((v: unknown) => void) }));

vi.mock("@/lib/auth", () => ({ auth: {} }));
vi.mock("@/lib/workspaces", () => ({ getWorkspaceRole: vi.fn() }));
vi.mock("@/lib/whiteboards", () => ({
  saveBoardState: vi.fn(async () => {}),
  // Hold the room load open until the test releases it.
  loadBoardState: vi.fn(() => new Promise((resolve) => (load.resolve = resolve))),
}));

import { onConnection } from "@/lib/whiteboard-realtime";

class FakeSocket extends EventEmitter {
  OPEN = 1;
  readyState = 1;
  binaryType = "nodebuffer";
  sent: Uint8Array[] = [];
  send(data: Uint8Array, cb?: (error?: Error) => void) {
    this.sent.push(data);
    cb?.();
  }
  close() {
    this.readyState = 3;
    this.emit("close");
  }
}

const MSG_SYNC = 0;

function stepOne(doc: Y.Doc) {
  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, MSG_SYNC);
  syncProtocol.writeSyncStep1(encoder, doc);
  const bytes = encoding.toUint8Array(encoder);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

/** Apply every sync message the server sent, without answering it. */
function applyServerMessages(doc: Y.Doc, sent: Uint8Array[]) {
  for (const message of sent) {
    const decoder = decoding.createDecoder(message);
    if (decoding.readVarUint(decoder) !== MSG_SYNC) continue;
    syncProtocol.readSyncMessage(decoder, encoding.createEncoder(), doc, "server");
  }
}

describe("whiteboard realtime", () => {
  it("answers a sync request that arrives while the room is still loading", async () => {
    const stored = new Y.Doc();
    stored.getMap("nodes").set("n1", { data: { label: "Kickoff" } });

    const socket = new FakeSocket();
    const connected = onConnection(
      socket as never,
      "00000000-0000-4000-8000-000000000001",
      "user-1",
    );

    // The browser sends sync step 1 the moment the socket opens.
    const client = new Y.Doc();
    socket.emit("message", stepOne(client));

    load.resolve!({ ydoc: Buffer.from(Y.encodeStateAsUpdate(stored)), workspaceId: "w" });
    await connected;

    applyServerMessages(client, socket.sent);
    expect(client.getMap("nodes").get("n1")).toEqual({ data: { label: "Kickoff" } });

    socket.close();
  });

  it("releases the room when the socket closes before it loads", async () => {
    const socket = new FakeSocket();
    const connected = onConnection(
      socket as never,
      "00000000-0000-4000-8000-000000000002",
      "user-1",
    );
    socket.close();

    load.resolve!({ ydoc: null, workspaceId: "w" });
    await connected;

    expect(socket.sent).toHaveLength(0);
  });
});
