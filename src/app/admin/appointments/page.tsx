import { redirect } from "next/navigation";
import { ActionButton } from "@/components/api-form";
import { AdminPage, mono, Panel, Pill, small, statusTone, Table } from "@/components/admin/parts";
import { btn, cx } from "@/components/ui";
import { can, getUser } from "@/server/auth";
import { db } from "@/server/db";
import { fmtDateTime, fmtDay } from "@/lib/format";

export default async function Appointments() {
  if (!can(await getUser(), "appointments.manage")) redirect("/admin");
  const from = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()));
  const [visits, past, messages] = await Promise.all([
    db.appointment.findMany({ where: { date: { gte: from }, status: { not: "CANCELLED" } }, orderBy: [{ date: "asc" }, { slot: "asc" }], include: { product: { select: { shortName: true } } } }),
    db.appointment.count({ where: { date: { lt: from }, status: "COMPLETED" } }),
    db.contactMessage.findMany({ where: { isHandled: false }, orderBy: { createdAt: "desc" }, take: 50 }),
  ]);
  return (
    <AdminPage title="Try-Ons & Enquiries" text={`Bhaironath showroom diary • ${past} visits completed so far`}>
      <Panel title="Upcoming Visits"><Table head={["Day", "Time", "Guest", "Piece", "Status", ""]} empty="No visits are booked.">{visits.map((v) => { const url = `/api/admin/appointments/${v.id}`; return <tr key={v.id}><td className={mono}>{fmtDay(v.date)}</td><td className={mono}>{v.slot}</td><td className="text-title-md">{v.name}<a href={`tel:${v.phone}`} className="block font-mono text-mono-sm text-primary">{v.phone}</a></td><td>{v.product?.shortName ?? "—"}</td><td><Pill tone={statusTone(v.status)}>{v.status[0] + v.status.slice(1).toLowerCase()}</Pill></td><td><div className="flex justify-end gap-1">{v.status === "REQUESTED" && <ActionButton url={url} method="PATCH" body={{ status: "CONFIRMED" }} className={cx(btn.primary, small)}>Confirm</ActionButton>}{v.status === "CONFIRMED" && <ActionButton url={url} method="PATCH" body={{ status: "COMPLETED" }} className={cx(btn.outline, small)}>Completed</ActionButton>}{v.status !== "COMPLETED" && <ActionButton url={url} method="PATCH" body={{ status: "CANCELLED" }} confirm="Cancel this visit? Please call the guest to let them know." className={cx(btn.quiet, small)}>Cancel</ActionButton>}</div></td></tr>; })}</Table></Panel>
      <Panel title="Open Enquiries">{messages.length ? messages.map((m) => <article key={m.id} className="flex items-start justify-between gap-3 rounded-md border border-line bg-low p-3"><div><p className="text-title-md">{m.name} <span className="font-mono text-mono-sm text-muted">{fmtDateTime(m.createdAt)}</span></p><p className="whitespace-pre-line text-body-md">{m.message}</p><p className="text-label-md text-primary"><a href={`mailto:${m.email}`}>{m.email}</a>{m.phone && <> • <a href={`tel:${m.phone}`}>{m.phone}</a></>}</p></div><ActionButton url={`/api/admin/messages/${m.id}`} method="PATCH" className={cx(btn.outline, small)}>Mark Handled</ActionButton></article>) : <p className="text-body-md text-muted">No open enquiries.</p>}</Panel>
    </AdminPage>
  );
}
