export type ToolDef = { name: string; description: string; input_schema: { type: "object"; properties: Record<string, unknown>; required?: string[] } };
export type Turn = { role: "user" | "assistant"; content: string };
export type ModelReply = { text: string; inputTokens: number; outputTokens: number };

/** Implement this to add another LLM provider, then return it from `getModel` in index.ts. */
export interface StylistModel {
  provider: string;
  model: string;
  reply(input: { system: string; history: Turn[]; tools: ToolDef[]; callTool: (name: string, input: unknown) => Promise<unknown> }): Promise<ModelReply>;
}
