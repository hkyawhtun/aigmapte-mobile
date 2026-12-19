export type ToolRoute =
  | { name: 'hub' }
  | { name: 'materials'; typeName?: string }
  | { name: 'marking' }
  | { name: 'blog' }
  | { name: 'post'; id: number }
  | { name: 'help' }
  | { name: 'results' };

export type ToolNav = { push: (r: ToolRoute) => void; back: () => void; openPlans: () => void };
