// These check the indentation the editor gives a new or retyped line, and
// what folds. The `¦` in each snippet marks the cursor.

import { expect, test } from "bun:test";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree, foldable, getIndentation, indentUnit } from "@codemirror/language";
import { ballerina } from "../src/index";

function stateFor(doc: string) {
  let state = EditorState.create({ doc, extensions: [ballerina(), indentUnit.of("    ")] });
  // EditorState.create only parses for a short time. Finish the parse, then
  // update the state so that syntaxTree() returns the finished tree.
  ensureSyntaxTree(state, doc.length, 5000);
  return state.update({}).state;
}

function indentAt(code: string) {
  const pos = code.indexOf("¦");
  const doc = code.slice(0, pos) + code.slice(pos + 1);
  return getIndentation(stateFor(doc), pos);
}

test("a line inside braces is indented", () => {
  expect(indentAt("function f() {\n¦\n}")).toBe(4);
  expect(indentAt("function f() {\n    if x {\n¦\n    }\n}")).toBe(8);
  expect(indentAt("class C {\n¦\n}")).toBe(4);
  expect(indentAt("service / on ep {\n¦\n}")).toBe(4);
  expect(indentAt("type R record {|\n¦\n|};")).toBe(4);
  expect(indentAt("function f() {\n    match x {\n¦\n    }\n}")).toBe(8);
});

test("a closing brace lines up with its opening line", () => {
  expect(indentAt("function f() {\n    int x = 1;\n¦}")).toBe(0);
  expect(indentAt("type R record {|\n    int a;\n¦|};")).toBe(0);
});

test("a line inside brackets is indented", () => {
  expect(indentAt("function f() {\n    int[] xs = [\n¦\n    ];\n}")).toBe(8);
  expect(indentAt("function f() {\n    g(1,\n¦\n}")).toBeGreaterThan(4);
});

test("a statement that goes on to the next line is indented", () => {
  expect(indentAt("function f() {\n    int x = 1 +\n¦\n}")).toBe(8);
});

test("blocks and records fold", () => {
  const doc = "function f() {\n    int x = 1;\n}\ntype R record {|\n    int a;\n|};\n";
  const state = stateFor(doc);
  expect(foldable(state, 0, doc.indexOf("\n"))).toEqual({ from: doc.indexOf("{") + 1, to: doc.indexOf("}") });
  const line = doc.indexOf("type");
  expect(foldable(state, line, doc.indexOf("\n", line))).not.toBeNull();
});
