import { syntaxTree } from "@codemirror/language";
import { completeFromList, snippetCompletion } from "@codemirror/autocomplete";
import type { Completion, CompletionContext, CompletionResult, CompletionSource } from "@codemirror/autocomplete";
import type { EditorState } from "@codemirror/state";
import type { SyntaxNode, Tree } from "@lezer/common";

/// Snippets for the constructs people type most often.
export const snippets: readonly Completion[] = [
  snippetCompletion("function ${name}(${}) returns ${type} {\n\t${}\n}", {
    label: "function",
    detail: "definition",
    type: "keyword",
  }),
  snippetCompletion("public function main() returns error? {\n\t${}\n}", {
    label: "main",
    detail: "function",
    type: "keyword",
  }),
  snippetCompletion("if ${condition} {\n\t${}\n}", {
    label: "if",
    detail: "block",
    type: "keyword",
  }),
  snippetCompletion("if ${condition} {\n\t${}\n} else {\n\t${}\n}", {
    label: "if",
    detail: "/ else block",
    type: "keyword",
  }),
  snippetCompletion("foreach var ${item} in ${items} {\n\t${}\n}", {
    label: "foreach",
    detail: "loop",
    type: "keyword",
  }),
  snippetCompletion("foreach int ${i} in 0 ..< ${n} {\n\t${}\n}", {
    label: "foreach",
    detail: "range loop",
    type: "keyword",
  }),
  snippetCompletion("while ${condition} {\n\t${}\n}", {
    label: "while",
    detail: "loop",
    type: "keyword",
  }),
  snippetCompletion("match ${value} {\n\t${pattern} => {\n\t\t${}\n\t}\n\t_ => {\n\t}\n}", {
    label: "match",
    detail: "statement",
    type: "keyword",
  }),
  snippetCompletion("from var ${item} in ${items}\n\twhere ${condition}\n\tselect ${item}", {
    label: "from",
    detail: "query",
    type: "keyword",
  }),
  snippetCompletion("type ${Name} record {|\n\t${type} ${field};\n|};", {
    label: "type",
    detail: "record",
    type: "keyword",
  }),
  snippetCompletion("class ${Name} {\n\tfunction init(${}) {\n\t\t${}\n\t}\n}", {
    label: "class",
    detail: "definition",
    type: "keyword",
  }),
  snippetCompletion(
    "service ${/} on new http:Listener(${9090}) {\n\tresource function get ${path}() returns ${string} {\n\t\t${}\n\t}\n}",
    {
      label: "service",
      detail: "HTTP service",
      type: "keyword",
    }
  ),
  snippetCompletion("resource function ${get} ${path}(${}) returns ${type} {\n\t${}\n}", {
    label: "resource",
    detail: "function",
    type: "keyword",
  }),
  snippetCompletion("do {\n\t${}\n} on fail error ${e} {\n\t${}\n}", {
    label: "do",
    detail: "/ on fail block",
    type: "keyword",
  }),
  snippetCompletion("import ballerina/${io};", {
    label: "import",
    detail: "module",
    type: "keyword",
  }),
];

function words(list: string, type: string): Completion[] {
  return list
    .split(/\s+/)
    .filter(Boolean)
    .map((label) => ({ label, type }));
}

const keywords = words(
  "import as public private isolated transactional final configurable client remote abstract distinct " +
    "readonly function returns external type record object class enum const var listener service resource " +
    "annotation xmlns if else while foreach in match return break continue panic fail check checkpanic trap " +
    "do on lock transaction retry commit rollback fork worker wait start flush new typeof is let from where " +
    "select join outer equals order by ascending descending limit group collect self",
  "keyword"
);

const constants = words("true false null", "constant");

const types = words(
  "int float decimal string boolean byte json xml anydata any never handle error map table stream future typedesc",
  "type"
);

// Methods every value has, from lang.value.
const valueMethods =
  "toString toBalString toJson toJsonString clone cloneReadOnly cloneWithType ensureType isReadOnly " +
  "fromJsonWithType mergeJson";

// The langlib functions, by module. The `methods` can also be called with
// a dot, as in `s.length()`.
const langlib: Record<string, { methods: string; functions?: string; constants?: string; types?: string }> = {
  string: {
    methods:
      "length iterator concat getCodePoint substring codePointCompare indexOf lastIndexOf includes startsWith " +
      "endsWith toLowerAscii toUpperAscii equalsIgnoreCaseAscii trim toBytes toCodePointInts toCodePointInt " +
      "padStart padEnd padZero matches includesMatch",
    functions: "'join fromBytes fromCodePointInts fromCodePointInt",
    types: "Char",
  },
  int: {
    methods: "abs sum max min toHexString avg",
    functions: "fromString fromHexString range",
    constants:
      "MAX_VALUE MIN_VALUE SIGNED8_MAX_VALUE SIGNED8_MIN_VALUE SIGNED16_MAX_VALUE SIGNED16_MIN_VALUE " +
      "SIGNED32_MAX_VALUE SIGNED32_MIN_VALUE UNSIGNED8_MAX_VALUE UNSIGNED16_MAX_VALUE UNSIGNED32_MAX_VALUE",
    types: "Signed8 Signed16 Signed32 Unsigned8 Unsigned16 Unsigned32",
  },
  float: {
    methods:
      "isFinite isInfinite isNaN sum max min abs round floor ceil sqrt cbrt pow log log10 exp sin cos tan " +
      "asin acos atan atan2 sinh cosh tanh toHexString toBitsInt toFixedString toExpString avg",
    functions: "fromString fromHexString fromBitsInt",
    constants: "PI E NaN Infinity",
  },
  decimal: {
    methods: "sum max min abs round quantize floor ceil avg",
    functions: "fromString",
  },
  boolean: { methods: "", functions: "fromString" },
  array: {
    methods:
      "length iterator enumerate map forEach filter reduce some every slice remove removeAll setLength indexOf " +
      "lastIndexOf reverse sort pop push shift unshift toBase64 toBase16 toStream",
    functions: "fromBase64 fromBase16",
  },
  map: {
    methods: "length iterator get entries map forEach filter reduce remove removeIfHasKey removeAll hasKey keys toArray",
  },
  table: {
    methods:
      "length iterator get put add map forEach filter reduce remove removeIfHasKey removeAll hasKey keys toArray nextKey",
  },
  error: { methods: "message cause detail stackTrace" },
  xml: {
    methods:
      "length iterator get concat getName setName getChildren setChildren getAttributes elements children data " +
      "text getContent getTarget strip filter map forEach slice elementChildren",
    functions: "createElement createText createComment createProcessingInstruction fromString",
    types: "Element Text Comment ProcessingInstruction",
  },
  stream: { methods: "next close iterator map filter reduce forEach" },
  regexp: {
    methods:
      "find findGroups findAll findAllGroups matchAt matchGroupsAt isFullMatch fullMatchGroups replace replaceAll split",
    functions: "fromString",
    types: "RegExp",
  },
  value: { methods: valueMethods, functions: "fromJsonString fromBalString fromJsonStringWithType count first last" },
};

// Functions, types and constants of the standard library modules that
// solutions use most.
const modules: Record<string, { functions?: string; types?: string; constants?: string }> = {
  io: {
    functions:
      "print println fprint fprintln readln fileReadBytes fileWriteBytes fileReadString fileWriteString " +
      "fileReadLines fileWriteLines fileReadJson fileWriteJson fileReadXml fileWriteXml fileReadCsv fileWriteCsv " +
      "fileReadLinesAsStream fileReadCsvAsStream",
    types: "Error FileWriteOption",
    constants: "stdout stderr OVERWRITE APPEND",
  },
  http: {
    types:
      "Listener Client Request Response Caller Service Ok Created Accepted NoContent BadRequest Unauthorized " +
      "Forbidden NotFound MethodNotAllowed Conflict InternalServerError ClientError Payload Header Query " +
      "ServiceConfig ResourceConfig",
    constants:
      "STATUS_OK STATUS_CREATED STATUS_ACCEPTED STATUS_NO_CONTENT STATUS_BAD_REQUEST STATUS_UNAUTHORIZED " +
      "STATUS_FORBIDDEN STATUS_NOT_FOUND STATUS_CONFLICT STATUS_INTERNAL_SERVER_ERROR",
  },
  test: {
    functions:
      "assertEquals assertNotEquals assertTrue assertFalse assertExactEquals assertNotExactEquals assertFail " +
      "mock prepare when",
    types: "Config BeforeSuite AfterSuite BeforeEach AfterEach Mock",
  },
  log: { functions: "printDebug printInfo printWarn printError" },
  random: { functions: "createIntInRange createDecimal" },
  regex: { functions: "matches replace replaceAll replaceFirst split search searchAll", types: "Match" },
  uuid: { functions: "createType1AsString createType4AsString createRandomUuid" },
  time: {
    functions: "utcNow utcToString utcFromString utcAddSeconds utcDiffSeconds monotonicNow utcToCivil civilToString",
    types: "Utc Civil Date",
  },
};

// The modules offered after `import`.
const importable = words(
  "ballerina/io ballerina/http ballerina/log ballerina/test ballerina/random ballerina/regex ballerina/time " +
    "ballerina/uuid ballerina/lang.array ballerina/lang.value ballerina/lang.regexp ballerina/lang.runtime " +
    "ballerina/lang.'int ballerina/lang.'string ballerina/lang.'float ballerina/lang.'decimal ballerina/lang.'map " +
    "ballerina/lang.'xml ballerina/sql",
  "namespace"
);

function moduleOptions(name: string): Completion[] | null {
  const lang = langlib[name];
  if (lang) {
    return [
      ...words(lang.methods + " " + (lang.functions ?? ""), "function"),
      ...words(lang.constants ?? "", "constant"),
      ...words(lang.types ?? "", "type"),
    ];
  }
  const mod = modules[name];
  if (mod) {
    return [
      ...words(mod.functions ?? "", "function"),
      ...words(mod.constants ?? "", "constant"),
      ...words(mod.types ?? "", "type"),
    ];
  }
  return null;
}

const Identifier = /^'?[\w¡-￿]*$/;

const textNodes = new Set(["String", "LineComment", "DocComment", "TemplateString", "ByteArrayLiteral"]);

// Nodes that name something new. Nothing is offered while one is typed.
const definitionNodes = new Set([
  "VariableDefinition",
  "FunctionName",
  "TypeDefinition",
  "FieldDefinition",
  "ImportPrefix",
  "AccessorName",
  "PathSegment",
]);

interface Definition {
  label: string;
  type: string;
  // Where the name is written, so the word being typed isn't offered as a
  // completion of itself.
  at: number;
  // The name can be used from `from` up to `to`.
  from: number;
  to: number;
  // The declared type, for completion after a dot.
  typeText?: string;
}

interface FileNames {
  definitions: Definition[];
  // The type and class declarations in the file, by name.
  typeDefs: Map<string, SyntaxNode>;
  // The prefixes made by the imports, with the module each one names.
  imports: Map<string, string>;
}

const cache = new WeakMap<Tree, FileNames>();

const functionNodes = new Set(["FunctionDeclaration", "ResourceFunctionDeclaration", "FunctionExpression"]);

const queryNodes = new Set(["QueryExpression", "QueryAction"]);

const binders = new Set([
  "VariableDeclaration",
  "ModuleVariableDeclaration",
  "ConstDeclaration",
  "ListenerDeclaration",
  "EnumMember",
  "XmlnsDeclaration",
  "Parameter",
  "ResourceParameter",
  "ArrowFunction",
  "ForeachStatement",
  "FromClause",
  "JoinClause",
  "LetVariable",
  "GroupingKey",
  "MatchClause",
  "OnFailClause",
  "WorkerDeclaration",
]);

function ancestor(node: SyntaxNode, names: Set<string>) {
  for (let p = node.parent; p; p = p.parent) if (names.has(p.name)) return p;
  return null;
}

// The type written before a declared name. For `var`, a guess from the
// value it is given.
function declaredType(state: EditorState, binder: SyntaxNode, def: SyntaxNode): string | undefined {
  if (def.parent != binder) return undefined;
  const before = def.prevSibling;
  if (!before) return undefined;
  if (before.name == "var") {
    let value = def.nextSibling;
    if (value?.name == "=") value = value.nextSibling;
    switch (value?.name) {
      case "String":
      case "TemplateString":
        return "string";
      case "ListConstructor":
        return "any[]";
      case "MappingConstructor":
        return "map";
      case "Number":
        return /[.eEfFdD]/.test(state.sliceDoc(value.from, value.to)) ? "float" : "int";
    }
    return undefined;
  }
  // Keywords such as `final` or `foreach` have lower-case node names.
  if (/^[a-z]/.test(before.name)) return undefined;
  return state.sliceDoc(before.from, before.to);
}

function collect(state: EditorState, tree: Tree): FileNames {
  const cached = cache.get(tree);
  if (cached) return cached;
  const doc = state.doc;
  const end = doc.length;
  const names: FileNames = { definitions: [], typeDefs: new Map(), imports: new Map() };
  const define = (node: SyntaxNode, type: string, from: number, to: number, typeText?: string) => {
    const label = doc.sliceString(node.from, node.to);
    if (/^'?[\w¡-￿]+$/.test(label)) names.definitions.push({ label, type, at: node.from, from, to, typeText });
  };

  tree.iterate({
    enter: (ref) => {
      const node = ref.node;
      switch (node.name) {
        case "ImportDeclaration": {
          const module = node.getChild("ModuleName");
          if (!module) break;
          const path = doc.sliceString(module.from, module.to);
          const alias = node.getChild("ImportPrefix");
          const prefix = alias ? doc.sliceString(alias.from, alias.to) : path.split(".").pop()!;
          names.imports.set(prefix.replace(/^'/, ""), path.replace(/^lang\./, "").replace(/'/g, ""));
          names.definitions.push({ label: prefix, type: "namespace", at: alias ? alias.from : -1, from: 0, to: end });
          break;
        }
        case "FunctionName":
          // Methods are reached through `self.`, so only module-level
          // functions are offered by name.
          if (node.parent?.parent?.name == "Program") define(node, "function", 0, end);
          break;
        case "TypeDefinition":
          define(node, node.parent?.name == "ClassDeclaration" ? "class" : "type", 0, end);
          names.typeDefs.set(doc.sliceString(node.from, node.to), node.parent!);
          break;
        case "VariableDefinition":
          defineVariable(state, node, define);
          break;
      }
    },
  });
  cache.set(tree, names);
  return names;
}

function defineVariable(
  state: EditorState,
  node: SyntaxNode,
  define: (node: SyntaxNode, type: string, from: number, to: number, typeText?: string) => void
) {
  const binder = ancestor(node, binders);
  if (!binder) return;
  const end = state.doc.length;
  const typeText = declaredType(state, binder, node);
  switch (binder.name) {
    case "ModuleVariableDeclaration":
    case "ListenerDeclaration":
      define(node, "variable", 0, end, typeText);
      break;
    case "ConstDeclaration":
    case "EnumMember":
      define(node, "constant", 0, end, typeText);
      break;
    case "XmlnsDeclaration":
    case "VariableDeclaration":
    case "WorkerDeclaration": {
      // A declaration in a block lasts to the end of the block.
      const scope = binder.parent;
      const top = !scope || scope.name == "Program";
      define(node, "variable", top ? 0 : binder.name == "WorkerDeclaration" ? binder.from : binder.to, top ? end : scope.to, typeText);
      break;
    }
    case "Parameter": {
      const fn = binder.parent?.parent;
      if (fn && functionNodes.has(fn.name)) define(node, "variable", binder.parent!.from, fn.to, typeText);
      break;
    }
    case "ResourceParameter": {
      const fn = ancestor(binder, functionNodes);
      if (fn) define(node, "variable", fn.from, fn.to, typeText);
      break;
    }
    case "ArrowFunction":
      define(node, "variable", binder.from, binder.to);
      break;
    case "ForeachStatement":
    case "OnFailClause": {
      const body = binder.getChild("Block");
      if (body) define(node, "variable", body.from, body.to, typeText);
      break;
    }
    case "MatchClause":
      define(node, "variable", node.to, binder.to);
      break;
    case "FromClause":
    case "JoinClause":
    case "GroupingKey": {
      const query = ancestor(binder, queryNodes);
      if (query) define(node, "variable", binder.to, query.to, typeText);
      break;
    }
    case "LetVariable": {
      const owner = binder.parent!;
      const scope = owner.name == "LetExpression" ? owner : ancestor(owner, queryNodes);
      if (scope) define(node, "variable", binder.to, scope.to, typeText);
      break;
    }
  }
}

// Text inside a string or comment gets no completion, and nor does a name
// being declared. An interpolation in a template string is code again.
function skip(state: EditorState, node: SyntaxNode, pos: number) {
  for (let n: SyntaxNode | null = node; n; n = n.parent) {
    if (n.name == "Interpolation") return false;
    // A template's `string` prefix can be read before the backtick is typed.
    if (n.name == "TemplateString" && !state.sliceDoc(n.from, pos).includes("`")) continue;
    if (textNodes.has(n.name) || definitionNodes.has(n.name)) return true;
  }
  return false;
}

function inImport(node: SyntaxNode) {
  for (let n: SyntaxNode | null = node; n; n = n.parent) if (n.name == "ImportDeclaration") return true;
  return false;
}

function wordBefore(context: CompletionContext) {
  return context.matchBefore(/'?[\w¡-￿]*$/)!;
}

// The langlib module for a type, such as `array` for `int[]`.
function typeModule(names: FileNames, state: EditorState, typeText: string, depth = 0): string | null {
  const parts = typeText
    .replace(/\breadonly\s*&|&\s*readonly\b/g, "")
    .split("|")
    .map((p) => p.trim().replace(/\?$/, ""))
    .filter((p) => p && p != "()" && p != "error");
  const t = parts[0] ?? typeText.trim();
  if (/\]$/.test(t)) return "array";
  if (/^map\b/.test(t)) return "map";
  if (/^table\b/.test(t)) return "table";
  if (/^stream\b/.test(t)) return "stream";
  if (/^(string|string:Char)$/.test(t)) return "string";
  if (/^(int|byte|int:\w+)$/.test(t)) return "int";
  if (t == "float" || t == "decimal" || t == "boolean" || t == "error") return t;
  if (/^xml\b/.test(t)) return "xml";
  if (/^(regexp|string):RegExp$/.test(t)) return "regexp";
  const decl = names.typeDefs.get(t);
  if (decl?.name == "TypeDeclaration" && depth < 3) {
    const body = decl.getChild("TypeDefinition")?.nextSibling;
    if (body && body.name != "RecordType") return typeModule(names, state, state.sliceDoc(body.from, body.to), depth + 1);
  }
  return null;
}

// The fields of a record type declared in the file, or the fields and
// methods of a class declared in the file.
function membersOf(names: FileNames, state: EditorState, typeText: string, depth = 0): Completion[] {
  const t = typeText.replace(/\breadonly\s*&|&\s*readonly\b/g, "").replace(/\?$/, "").trim();
  const decl = names.typeDefs.get(t);
  if (!decl) return [];
  const body = decl.name == "ClassDeclaration" ? decl.getChild("ClassBody") : decl.getChild("TypeDefinition")?.nextSibling;
  if (!body) return [];
  if (body.name == "TypeName" && depth < 3) return membersOf(names, state, state.sliceDoc(body.from, body.to), depth + 1);
  const options: Completion[] = [];
  for (let child = body.firstChild; child; child = child.nextSibling) {
    if (child.name == "FieldDeclaration") {
      const field = child.getChild("FieldDefinition");
      if (field) options.push({ label: state.sliceDoc(field.from, field.to), type: "property" });
    } else if (child.name == "FunctionDeclaration") {
      const fn = child.getChild("FunctionName");
      const label = fn && state.sliceDoc(fn.from, fn.to);
      if (label && label != "init") options.push({ label, type: "method" });
    }
  }
  return options;
}

function visible(names: FileNames, pos: number) {
  const seen = new Set<string>();
  const found: Definition[] = [];
  // Inner scopes are found later in the tree, so going backwards lets an
  // inner name hide an outer one with the same name.
  for (let i = names.definitions.length - 1; i >= 0; i--) {
    const def = names.definitions[i];
    if (pos < def.from || pos > def.to) continue;
    if (def.at <= pos && pos <= def.at + def.label.length) continue;
    if (seen.has(def.label)) continue;
    seen.add(def.label);
    found.push(def);
  }
  return found;
}

// What to offer after `x.`: the fields of x's record type or class, and the
// langlib methods for x's type. If the type is unknown, it offers the
// methods of the common types.
function dotOptions(context: CompletionContext, names: FileNames, before: string, inner: SyntaxNode): Completion[] {
  const state = context.state;
  const recv = /('?[\w¡-￿]+|"(?:[^"\\]|\\.)*")\s*\??\.$/.exec(before)?.[1];
  const lists: Completion[][] = [];
  if (recv == "self") {
    const owner = ancestor(inner, new Set(["ClassDeclaration"]));
    const name = owner?.getChild("TypeDefinition");
    return name ? membersOf(names, state, state.sliceDoc(name.from, name.to)) : [];
  }
  let module: string | null = null;
  if (recv?.startsWith('"')) module = "string";
  else if (recv) {
    const typeText = visible(names, context.pos).find((d) => d.label == recv)?.typeText;
    if (typeText) {
      module = typeModule(names, state, typeText);
      lists.push(membersOf(names, state, typeText));
    }
  }
  if (module) lists.push(words(langlib[module].methods, "method"));
  else for (const m of ["string", "array", "map", "int", "float", "error"]) lists.push(words(langlib[m].methods, "method"));
  lists.push(words(valueMethods, "method"));
  const seen = new Set<string>();
  return lists.flat().filter((option) => !seen.has(option.label) && !!seen.add(option.label));
}

/// Completes names declared in the file (functions, types, variables,
/// parameters, constants and import prefixes), each only where it is in
/// scope. After a dot it offers the fields of record types and classes
/// declared in the file, and the langlib methods for the value's type.
/// After a module prefix such as `io:` or `int:` it offers that module's
/// functions, types and constants.
export const localCompletionSource: CompletionSource = (context: CompletionContext): CompletionResult | null => {
  const tree = syntaxTree(context.state);
  const inner = tree.resolveInner(context.pos, -1);
  if (skip(context.state, inner, context.pos) || inImport(inner)) return null;
  const word = wordBefore(context);
  const before = context.state.sliceDoc(Math.max(0, word.from - 200), word.from);
  const names = collect(context.state, tree);

  if (/[\w')\]"]\s*\??\.$/.test(before) && !/\.\.$/.test(before)) {
    return { from: word.from, options: dotOptions(context, names, before, inner), validFor: Identifier };
  }

  const prefix = /('?[\w¡-￿]+):$/.exec(before);
  if (prefix) {
    const name = prefix[1].replace(/^'/, "");
    // Langlib prefixes such as `int:` need no import.
    const options = moduleOptions(names.imports.get(name) ?? name);
    return options ? { from: word.from, options, validFor: Identifier } : null;
  }

  if (word.from == word.to && !context.explicit) return null;
  const options: Completion[] = visible(names, context.pos).map((def) => ({ label: def.label, type: def.type }));
  return { from: word.from, options, validFor: Identifier };
};

const globalCompletion = completeFromList([...snippets, ...keywords, ...constants, ...types]);

/// Completes keywords, snippets, built-in types and constants. After
/// `import` it offers the standard library's modules.
export const ballerinaCompletion: CompletionSource = (context: CompletionContext) => {
  const inner = syntaxTree(context.state).resolveInner(context.pos, -1);
  if (skip(context.state, inner, context.pos)) return null;
  const line = context.state.doc.lineAt(context.pos);
  if (/^\s*import\s+[\w/.']*$/.test(context.state.sliceDoc(line.from, context.pos))) {
    const m = context.matchBefore(/[\w/.']*$/)!;
    return { from: m.from, options: importable, validFor: /^[\w/.']*$/ };
  }
  if (inImport(inner)) return null;
  const word = wordBefore(context);
  if (/[.:]$/.test(context.state.sliceDoc(Math.max(0, word.from - 1), word.from))) return null;
  return globalCompletion(context);
};
