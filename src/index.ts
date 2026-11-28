import { parser } from "./syntax.grammar";
import {
  LRLanguage,
  LanguageSupport,
  continuedIndent,
  delimitedIndent,
  foldInside,
  foldNodeProp,
  indentNodeProp,
} from "@codemirror/language";
import { styleTags, tags as t } from "@lezer/highlight";
import { ballerinaCompletion, localCompletionSource, snippets } from "./complete";

export { ballerinaCompletion, localCompletionSource, snippets };

const braces = delimitedIndent({ closing: "}" });

export const ballerinaLanguage = LRLanguage.define({
  name: "ballerina",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        "Block ClassBody EnumBody MatchBody MappingConstructor ForkStatement": braces,
        RecordType: (context) => {
          const closed = /^\s*\|?\}/.test(context.textAfter);
          return context.baseIndent + (closed ? 0 : context.unit);
        },
        "ParamList ArgList InferredParamList": delimitedIndent({ closing: ")" }),
        "ListConstructor TupleType ListBindingPattern TableConstructor": delimitedIndent({ closing: "]" }),
        "VariableDeclaration ModuleVariableDeclaration AssignmentStatement ExpressionStatement ReturnStatement ConstDeclaration TypeDeclaration":
          continuedIndent(),
      }),
      foldNodeProp.add({
        "Block ClassBody EnumBody MatchBody MappingConstructor ListConstructor RecordType ParamList ArgList TableConstructor":
          foldInside,
      }),
      styleTags({
        "import as": t.moduleKeyword,
        "function type class service resource listener const enum annotation xmlns var worker object record":
          t.definitionKeyword,
        "public private isolated transactional final configurable client remote abstract distinct readonly external":
          t.modifier,
        "if else while foreach in match return break continue panic fail do lock transaction retry rollback commit fork":
          t.controlKeyword,
        "from where select collect let join outer on equals order by ascending descending limit group conflict key":
          t.keyword,
        "check checkpanic trap start wait flush": t.controlKeyword,
        "new typeof is": t.operatorKeyword,
        "returns source parameter field": t.keyword,
        "string xml re base16 base64": t.keyword,
        "int float decimal boolean byte json anydata any never handle error map table stream future typedesc":
          t.standard(t.typeName),
        "BuiltinType/...": t.standard(t.typeName),
        "true false": t.bool,
        "NilLiteral! null": t.null,
        self: t.self,
        Number: t.number,
        String: t.string,
        "TemplateString ByteArrayLiteral": t.special(t.string),
        "InterpolationStart InterpolationEnd": t.special(t.brace),
        LineComment: t.lineComment,
        DocComment: t.docComment,
        VariableName: t.variableName,
        "VariableDefinition ArgumentName": t.definition(t.variableName),
        FunctionName: t.function(t.definition(t.variableName)),
        "CallExpression/VariableName CallExpression/QualifiedName/VariableName": t.function(t.variableName),
        "CallExpression/MemberExpression/PropertyName! CallExpression/RemoteCallExpression/PropertyName!":
          t.function(t.propertyName),
        "PropertyName!": t.propertyName,
        FieldDefinition: t.definition(t.propertyName),
        TypeName: t.typeName,
        TypeDefinition: t.definition(t.typeName),
        "ModulePrefix ImportPrefix OrgName ModuleName": t.namespace,
        "AccessorName PathSegment": t.labelName,
        "XmlName/...": t.tagName,
        "Annotation/TypeName Annotation/QualifiedType/TypeName Annotation/QualifiedType/ModulePrefix": t.annotation,
        '"@"': t.annotation,
        '"+" "-" "*" "/" "%" "<<" "~"': t.arithmeticOperator,
        '"==" "!=" "===" "!==" "<" ">" "<=" ">="': t.compareOperator,
        '"&&" "||" "!"': t.logicOperator,
        '"&" "|" "^"': t.bitwiseOperator,
        '"=" CompoundAssignOp': t.definitionOperator,
        '"..." "..<" "?:" "?"': t.operator,
        '"=>" "->" "->>" "<-"': t.punctuation,
        '"." "?." ".@"': t.derefOperator,
        '"," ";"': t.separator,
        '":"': t.punctuation,
        "( )": t.paren,
        "[ ]": t.squareBracket,
        '"{" "}" "{|" "|}"': t.brace,
      }),
    ],
  }),
  languageData: {
    commentTokens: { line: "//" },
    closeBrackets: { brackets: ["(", "[", "{", '"', "`"] },
    indentOnInput: /^\s*(\}|\]|\)|\|\})$/,
  },
});

export function ballerina() {
  return new LanguageSupport(ballerinaLanguage, [
    ballerinaLanguage.data.of({ autocomplete: localCompletionSource }),
    ballerinaLanguage.data.of({ autocomplete: ballerinaCompletion }),
  ]);
}
