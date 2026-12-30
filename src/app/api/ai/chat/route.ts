import { z } from "zod";
import { aiToken, clearAiToken } from "@/server/auth";
import { route } from "@/server/http";
import { rateLimit } from "@/server/rate-limit";
import { askStylist, conversationHistory, deleteConversation } from "@/server/services/ai";
import { digest } from "@/server/crypto";

export const maxDuration = 120;

export const GET = route({}, async () => conversationHistory(await aiToken()));

export const POST = route({ body: z.object({ message: z.string().trim().min(2, "Please type a question.").max(600, "Please keep it under 600 characters."), compact: z.boolean().default(false) }), limit: [40, 600] }, async ({ body, user }) => {
  const token = await aiToken(true);
  await rateLimit(`ai:${digest(token)}`, 20, 600);
  return askStylist({ token, userId: user?.id, text: body.message, compact: body.compact });
});

export const DELETE = route({}, async () => {
  const token = await aiToken();
  if (token) await deleteConversation(token);
  await clearAiToken();
});
