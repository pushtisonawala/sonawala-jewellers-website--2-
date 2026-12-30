import { redirect } from "next/navigation";
import { AdminPage, mono, Panel, Table } from "@/components/admin/parts";
import { AiForm } from "@/components/admin/simple-forms";
import { Notice } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { env, has } from "@/server/env";
import { tokensToday } from "@/server/services/ai";
import { getSetting } from "@/server/services/settings";
import { fmtDateTime } from "@/lib/format";

export default async function AiAdmin() {
  if (!can(await getUser(), "ai.manage")) redirect("/admin");
  const since = new Date(Date.now() - 7 * 86_400_000), week = { role: "assistant", createdAt: { gte: since } };
  const [settings, used, byProvider, problems, chats, recent] = await Promise.all([
    getSetting("ai"), tokensToday(), db.aiMessage.groupBy({ by: ["provider"], where: week, _count: true, _sum: { inputTokens: true, outputTokens: true }, _avg: { latencyMs: true } }),
    db.aiMessage.findMany({ where: { ...week, error: { not: null } }, orderBy: { createdAt: "desc" }, take: 10 }), db.aiConversation.count({ where: { updatedAt: { gte: since } } }),
    db.aiMessage.findMany({ where: { role: "user" }, orderBy: { createdAt: "desc" }, take: 15, select: { id: true, content: true, createdAt: true } }),
  ]);
  const n = (x: number | null) => Math.round(x ?? 0).toLocaleString("en-IN");
  return (
    <AdminPage title="AI Stylist" text={has.anthropic() ? `Anthropic • ${env().AI_MODEL}` : "Catalogue matching only"}>
      {!has.anthropic() && <Notice>No Anthropic key is set. The stylist answers from catalogue-matching rules and is labelled that way to customers. Add ANTHROPIC_API_KEY to use the language model.</Notice>}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="Settings"><AiForm {...settings} /></Panel>
        <Panel title="Last 7 Days"><p className="text-body-md">{chats} conversations. {n(used)} of {n(settings.dailyTokenBudget)} tokens used in the last 24 hours.</p><Table head={["Answered by", "Replies", "Tokens in", "Tokens out", "Avg time"]} empty="No conversations yet.">{byProvider.map((p) => <tr key={p.provider}><td>{p.provider}</td><td className={mono}>{p._count}</td><td className={mono}>{n(p._sum.inputTokens)}</td><td className={mono}>{n(p._sum.outputTokens)}</td><td className={mono}>{((p._avg.latencyMs ?? 0) / 1000).toFixed(1)}s</td></tr>)}</Table></Panel>
        <Panel title="What Customers Ask"><p className="text-body-md text-muted">Shown without names. Conversations are deleted after 30 days.</p><ul className="divide-y divide-line">{recent.map((m) => <li key={m.id} className="py-2 text-body-md"><span className="mr-2 font-mono text-mono-sm text-muted">{fmtDateTime(m.createdAt)}</span>{m.content}</li>)}</ul></Panel>
        <Panel title="Replies Replaced or Failed"><Table head={["When", "Reason"]} empty="None in the last 7 days.">{problems.map((m) => <tr key={m.id}><td className={mono}>{fmtDateTime(m.createdAt)}</td><td>{m.error}</td></tr>)}</Table></Panel>
      </div>
    </AdminPage>
  );
}
