import { describe, expect, it } from "vitest";

import { richTextToPlainText } from "@/lib/rich-text";

describe("richTextToPlainText", () => {
  it("returns an empty string for empty or invalid input", () => {
    expect(richTextToPlainText(null)).toBe("");
    expect(richTextToPlainText("text")).toBe("");
    expect(richTextToPlainText({ type: "doc", content: [] })).toBe("");
  });

  it("joins inline text and ends block nodes with a newline", () => {
    const doc = {
      type: "doc",
      content: [
        { type: "heading", content: [{ type: "text", text: "Plan" }] },
        {
          type: "paragraph",
          content: [
            { type: "text", text: "Ship " },
            { type: "text", text: "it", marks: [{ type: "bold" }] },
          ],
        },
        {
          type: "bulletList",
          content: [
            {
              type: "listItem",
              content: [{ type: "paragraph", content: [{ type: "text", text: "One" }] }],
            },
          ],
        },
      ],
    };
    expect(richTextToPlainText(doc)).toBe("Plan\nShip it\nOne\n\n");
  });
});
