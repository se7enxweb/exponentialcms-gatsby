// The parts of Gatsby the documentation's code blocks use. Gatsby is not a dependency of this package (the plugin types
// Gatsby's objects structurally), so the doc check declares the few names a gatsby-node.ts or a page imports.
declare module 'gatsby' {
  export interface Actions {
    createPage(page: { path: string; component: string; context?: Record<string, unknown>; defer?: boolean }): void;
    createNode(node: unknown): void;
    touchNode(node: unknown): void;
    createTypes(typeDefs: string): void;
  }
  export interface Reporter {
    info(message: string): void;
    warn(message: string): void;
    panicOnBuild(message: string, error?: Error): void;
  }
  export interface CreatePagesArgs {
    graphql<T = unknown>(query: string, variables?: Record<string, unknown>): Promise<{ data?: T; errors?: unknown[] }>;
    actions: Actions;
    reporter: Reporter;
  }
  export interface GatsbyNode {
    createPages?(args: CreatePagesArgs): Promise<void> | void;
    sourceNodes?(args: never, options: never): Promise<void> | void;
    createSchemaCustomization?(args: { actions: Actions }): Promise<void> | void;
  }
  export interface GatsbyConfig {
    siteMetadata?: Record<string, unknown>;
    plugins?: (string | { resolve: string; options?: Record<string, unknown> })[];
  }
  export interface PageProps<TData = unknown, TContext = unknown> {
    data: TData;
    pageContext: TContext;
    path: string;
  }
  export function graphql(strings: TemplateStringsArray, ...values: unknown[]): string;
}

// JSX in the documentation's `tsx` blocks (templates): React is not a dependency of this package.
declare module 'react/jsx-runtime' {
  export const jsx: (...args: unknown[]) => unknown;
  export const jsxs: (...args: unknown[]) => unknown;
  export const Fragment: unknown;
}
declare namespace JSX {
  type Element = unknown;
  interface IntrinsicElements {
    [name: string]: Record<string, unknown>;
  }
}
