// No inline object types (CLAUDE.md Section 16.2). An object type literal with
// two or more members is flagged where it types:
//   - a function parameter, destructured props included
//       function Row({ a, b }: { a: string; b: number })
//   - a function return value
//       function useThing(): { data: X; isLoading: boolean }
//   - a generic argument
//       useState<{ a: string; b: number }>(), Promise<{ ... }>, Array<{ ... }>
// including the array forms `{ ... }[]` of those. Declare a named interface
// instead, reusing an existing type (extends, Pick, a contract) rather than
// redeclaring one. A one-member literal stays allowed: the trivial callback
// parameter the rule in CLAUDE.md permits.

const FUNCTION_TYPES = new Set([
  "FunctionDeclaration",
  "FunctionExpression",
  "ArrowFunctionExpression",
  "TSDeclareFunction",
  "TSMethodSignature",
  "TSFunctionType",
  "TSEmptyBodyFunctionExpression",
]);

const PARAM_WRAPPERS = new Set([
  "Identifier",
  "ObjectPattern",
  "ArrayPattern",
  "RestElement",
  "AssignmentPattern",
  "TSParameterProperty",
]);

const MESSAGE =
  "Declare a named interface instead of an inline object type (reuse an existing type where one fits) - CLAUDE.md Section 16.2.";

const isFunction = (node) => Boolean(node) && FUNCTION_TYPES.has(node.type);

// The node a literal "stands in" for: skips `{ ... }[]` and `readonly { ... }[]`.
const outerOf = (node) => {
  let current = node;
  while (
    current.parent &&
    (current.parent.type === "TSArrayType" ||
      (current.parent.type === "TSTypeOperator" &&
        current.parent.operator === "readonly"))
  ) {
    current = current.parent;
  }
  return current;
};

export const isInlinePosition = (literal) => {
  const outer = outerOf(literal);
  const { parent } = outer;
  if (!parent) return false;
  if (parent.type === "TSTypeParameterInstantiation") return true;
  if (parent.type !== "TSTypeAnnotation") return false;
  const owner = parent.parent;
  if (!owner) return false;
  if (isFunction(owner) && owner.returnType === parent) return true;
  if (!PARAM_WRAPPERS.has(owner.type)) return false;
  let param = owner;
  if (param.parent?.type === "AssignmentPattern") param = param.parent;
  if (param.parent?.type === "TSParameterProperty") param = param.parent;
  return isFunction(param.parent) && param.parent.params?.includes(param);
};

export const noInlineObjectTypes = {
  meta: { type: "suggestion", schema: [] },
  create(context) {
    return {
      TSTypeLiteral(node) {
        if ((node.members?.length ?? 0) < 2) return;
        if (isInlinePosition(node)) context.report({ node, message: MESSAGE });
      },
    };
  },
};
