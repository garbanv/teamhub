import { describe, expect, it } from "vitest";

import { findMentionedUserIds } from "@/lib/mentions";

const members = [
  { userId: "ann", name: "Ann" },
  { userId: "ann-lee", name: "Ann Lee" },
  { userId: "jose", name: "José (Ops)" },
];

describe("findMentionedUserIds", () => {
  it("finds mentions next to punctuation", () => {
    expect(findMentionedUserIds("Hi @Ann, ask @José (Ops)!", members)).toEqual([
      "ann",
      "jose",
    ]);
  });

  it("prefers the longest name", () => {
    expect(findMentionedUserIds("cc @Ann Lee", members)).toEqual(["ann-lee"]);
  });

  it("ignores longer words and plain names", () => {
    expect(findMentionedUserIds("@Anna and Ann", members)).toEqual([]);
    expect(findMentionedUserIds("@", [])).toEqual([]);
  });
});
