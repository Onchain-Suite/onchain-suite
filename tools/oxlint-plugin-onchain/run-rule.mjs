// Tiny harness for rule unit tests: builds a rule with a fake context and
// replays hand-made AST nodes through its visitors, returning reported messages.

export const importNode = (source, extra = {}) => ({
  type: "ImportDeclaration",
  source: { type: "Literal", value: source },
  ...extra,
});

export const literalNode = (value) => ({ type: "Literal", value });

export const templateNode = (raw) => ({
  type: "TemplateElement",
  value: { raw },
});

export const runRule = (rule, filename, nodes) => {
  const messages = [];
  const visitors = rule.create({
    filename,
    report: ({ message }) => messages.push(message),
  });
  for (const node of nodes) visitors[node.type]?.(node);
  return messages;
};
