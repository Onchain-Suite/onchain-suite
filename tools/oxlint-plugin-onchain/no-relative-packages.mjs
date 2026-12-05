// A relative import must not reach into node_modules (or another package's
// folder): import the package by name instead.

export const noRelativePackages = {
  meta: { type: "problem", schema: [] },
  create(context) {
    const check = (node) => {
      const { source } = node;
      if (
        source &&
        typeof source.value === "string" &&
        source.value.startsWith(".") &&
        /(^|\/)node_modules(\/|$)/.test(source.value)
      ) {
        context.report({
          node: source,
          message:
            "Relative import reaches into node_modules. Import the package by name.",
        });
      }
    };
    return {
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
    };
  },
};
