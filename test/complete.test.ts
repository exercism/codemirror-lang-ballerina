// These check which options the completion offers at a given place. The `|`
// in each snippet marks the cursor.

import { expect, test } from "bun:test";
import { EditorState } from "@codemirror/state";
import { ensureSyntaxTree } from "@codemirror/language";
import { CompletionContext } from "@codemirror/autocomplete";
import type { CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import { ballerina } from "../src/index";

// The cursor marker is a `|` that isn't part of `{|`, `|}` or `||`.
function complete(code: string, explicit = false) {
  const pos = code.search(/(?<![{|])\|(?![|}])/);
  const doc = code.slice(0, pos) + code.slice(pos + 1);
  let state = EditorState.create({ doc, selection: { anchor: pos }, extensions: [ballerina()] });
  // EditorState.create only parses for a short time. Finish the parse, then
  // update the state so that syntaxTree() returns the finished tree.
  ensureSyntaxTree(state, doc.length, 5000);
  state = state.update({}).state;
  const context = new CompletionContext(state, pos, explicit);
  const labels: string[] = [];
  for (const source of state.languageDataAt<CompletionSource>("autocomplete", pos)) {
    const result = source(context) as CompletionResult | null;
    if (result) for (const option of result.options) labels.push(option.label);
  }
  return labels;
}

function offers(code: string, ...labels: string[]) {
  const found = complete(code, true);
  for (const label of labels) expect(found, `${label} in ${JSON.stringify(code)}`).toContain(label);
}

function omits(code: string, ...labels: string[]) {
  const found = complete(code, true);
  for (const label of labels) expect(found, `${label} in ${JSON.stringify(code)}`).not.toContain(label);
}

const main = (body: string) => `import ballerina/io;\n\npublic function main() returns error? {\n${body}\n}\n`;

test("keywords, snippets and built-in types are offered", () => {
  offers(main("    fore|"), "foreach");
  offers(main("    ch|"), "check", "checkpanic");
  offers(main("    str|"), "string");
  offers("isol|", "isolated");
  offers("rec|", "record");
  expect(complete(main("    fore|")).filter((l) => l == "foreach").length).toBeGreaterThanOrEqual(2);
  expect(complete("fun|").filter((l) => l == "function").length).toBeGreaterThanOrEqual(2);
});

test("nothing is offered inside strings or comments", () => {
  expect(complete(main('    string s = "fo|";'))).toEqual([]);
  expect(complete(main("    // fo|"))).toEqual([]);
  expect(complete("# Returns the fo|")).toEqual([]);
  expect(complete(main("    string s = string `hello fo|`;"))).toEqual([]);
});

test("names are offered inside an interpolation", () => {
  offers(main("    string name = \"x\";\n    string s = string `hello ${na| }`;"), "name");
});

test("nothing is offered while naming something new", () => {
  expect(complete(main("    int tot|"))).toEqual([]);
  expect(complete("function ad|")).toEqual([]);
  expect(complete("function f(int amo|")).toEqual([]);
  expect(complete("type Pers|")).toEqual([]);
});

test("a variable is offered after its declaration, in its block", () => {
  offers(main("    int total = 1;\n    io:println(to|);"), "total");
  omits(main("    io:println(to|);\n    int total = 1;"), "total");
  omits(main("    if true {\n        int total = 1;\n    }\n    to|"), "total");
});

test("parameters are offered inside their function only", () => {
  offers("function f(int amount) returns int {\n    return am|;\n}", "amount");
  offers("function f(int amount) returns int => am|;", "amount");
  omits("function f(int amount) {\n}\nfunction g() {\n    am|\n}", "amount");
});

test("loop, query and match variables are offered in their scope", () => {
  offers(main("    foreach int letter in xs {\n        le|\n    }"), "letter");
  omits(main("    foreach int letter in xs {\n    }\n    le|"), "letter");
  offers(main("    var ys = from var item in xs where it| select item;"), "item");
  offers(main("    var ys = from var item in xs select it|;"), "item");
  offers(main("    match x {\n        var [first, second] => {\n            fi|\n        }\n    }"), "first");
  offers(main("    do {\n    } on fail error err {\n        er|\n    }"), "err");
  offers(main("    var f = (left, right) => le|;"), "left");
});

test("functions, types, constants and enum members declared at the top are offered", () => {
  const code =
    "const int LIMIT = 10;\nenum Color { RED, GREEN }\ntype Point record { int x; int y; };\n" +
    "class Counter {\n}\nfunction helper() {}\n\npublic function main() {\n    |\n}\n";
  const found = complete(code, true);
  for (const label of ["LIMIT", "Color", "RED", "GREEN", "Point", "Counter", "helper", "main"]) expect(found).toContain(label);
});

test("import prefixes are offered", () => {
  offers(main("    i|"), "io");
  offers("import ballerina/lang.array as arr;\nfunction f() { a| }", "arr");
});

test("a module prefix offers the module's functions", () => {
  offers(main("    io:|"), "println", "fileReadJson");
  offers(main("    int n = int:|"), "max", "fromString", "MAX_VALUE");
  offers(main("    string s = string:|"), "'join", "fromCodePointInts");
  offers("import ballerina/lang.array;\nfunction f() { array:| }", "sort", "push");
  offers("import ballerina/lang.array as arr;\nfunction f() { arr:| }", "sort", "push");
  omits(main("    io:|"), "while", "int:max");
});

test("after a dot, the methods for the value's type are offered", () => {
  offers(main("    string s = \"x\";\n    s.|"), "length", "toUpperAscii", "toString");
  omits(main("    string s = \"x\";\n    s.|"), "push", "keys");
  offers(main("    int[] xs = [];\n    xs.|"), "push", "sort", "length");
  omits(main("    int[] xs = [];\n    xs.|"), "toUpperAscii");
  offers(main("    map<int> m = {};\n    m.|"), "keys", "hasKey");
  offers("function f(string word) {\n    word.|\n}", "trim");
  offers(main('    "abc".|'), "substring");
  omits(main("    int total = 1;\n    xs.|"), "total", "while");
});

test("after a dot, the fields of a record type in the file are offered", () => {
  offers("type Point record { int x; int y; };\n\nfunction f(Point p) {\n    p.|\n}\n", "x", "y");
  offers("type Point record {| int x; int y; |};\n\nfunction f() {\n    Point p = {x: 1, y: 2};\n    p.|\n}\n", "x", "y");
});

test("after self, the fields and methods of the class are offered", () => {
  const code = "class Counter {\n    private int count = 0;\n    function add() {\n        self.|\n    }\n}\n";
  offers(code, "count", "add");
});

test("an import offers the standard library's modules", () => {
  offers("import ballerina/|", "ballerina/io", "ballerina/lang.array");
  omits("import ballerina/|", "string", "while");
});
