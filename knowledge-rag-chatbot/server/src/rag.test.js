import test from "node:test";
import assert from "node:assert/strict";
import { splitIntoChunks } from "./rag.js";

test("splits long text into overlapping chunks", () => {
  const text = ("RAG retrieves relevant document passages before generation. ").repeat(60);
  const chunks = splitIntoChunks(text, 300, 50);
  assert.ok(chunks.length > 2);
  assert.ok(chunks.every(chunk => chunk.length > 40 && chunk.length <= 310));
});

test("returns no chunks for empty text", () => {
  assert.deepEqual(splitIntoChunks("   "), []);
});
