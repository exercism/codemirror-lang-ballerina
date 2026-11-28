// Reads a module prefix, such as `io` in `io:println` or `int` in
// `int:max`. Ballerina allows no space around the colon of a qualified
// name, so `a ? b : c` and `{a: b}` stay as they are.
import { ExternalTokenizer } from "@lezer/lr";
import { ModulePrefix } from "./syntax.grammar.terms";

const colon = 58, quote = 39, backslash = 92;

function isIdentifierChar(ch) {
  return (ch >= 48 && ch <= 57) || (ch >= 65 && ch <= 90) || (ch >= 97 && ch <= 122) || ch == 95 || ch >= 161;
}

function isIdentifierStart(ch) {
  return (ch >= 65 && ch <= 90) || (ch >= 97 && ch <= 122) || ch == 95 || ch >= 161 || ch == quote || ch == backslash;
}

export const modulePrefix = new ExternalTokenizer((input, stack) => {
  let pos = 0;
  if (input.next == quote) pos++;
  else if (!isIdentifierStart(input.next) || input.next == backslash) return;
  while (isIdentifierChar(input.peek(pos))) pos++;
  if (pos == 0 || (pos == 1 && input.next == quote)) return;
  if (input.peek(pos) != colon || !isIdentifierStart(input.peek(pos + 1))) return;
  if (!stack.canShift(ModulePrefix)) return;
  input.acceptToken(ModulePrefix, pos);
});
