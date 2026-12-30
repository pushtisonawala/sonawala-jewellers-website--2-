import Anthropic from "@anthropic-ai/sdk";
import { env } from "../../env";
import type { StylistModel } from "./types";

const MAX_STEPS = 6;

export function anthropicModel(): StylistModel {
  const client = new Anthropic({ apiKey: env().ANTHROPIC_API_KEY, timeout: 45_000, maxRetries: 1 });
  const model = env().AI_MODEL;
  return {
    provider: "anthropic",
    model,
    async reply({ system, history, tools, callTool }) {
      const messages: Anthropic.MessageParam[] = history.map((t) => ({ role: t.role, content: t.content }));
      let inputTokens = 0, outputTokens = 0;
      for (let step = 0; step < MAX_STEPS; step++) {
        const res = await client.messages.create({ model, max_tokens: 4096, system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }], tools, messages });
        inputTokens += res.usage.input_tokens + (res.usage.cache_creation_input_tokens ?? 0) + (res.usage.cache_read_input_tokens ?? 0);
        outputTokens += res.usage.output_tokens;
        if (res.stop_reason === "refusal") throw new Error("model declined");
        if (res.stop_reason !== "tool_use") {
          const text = res.content.flatMap((b) => (b.type === "text" ? b.text : [])).join("\n").trim();
          if (!text) throw new Error(`empty reply (${res.stop_reason})`);
          return { text, inputTokens, outputTokens };
        }
        // The whole turn goes back unchanged; thinking blocks must accompany their tool calls.
        messages.push({ role: "assistant", content: res.content });
        const results: Anthropic.ToolResultBlockParam[] = [];
        for (const b of res.content) {
          if (b.type !== "tool_use") continue;
          try {
            results.push({ type: "tool_result", tool_use_id: b.id, content: JSON.stringify(await callTool(b.name, b.input)) });
          } catch (e) {
            results.push({ type: "tool_result", tool_use_id: b.id, is_error: true, content: (e as Error).message });
          }
        }
        messages.push({ role: "user", content: results });
      }
      throw new Error("too many tool steps");
    },
  };
}
