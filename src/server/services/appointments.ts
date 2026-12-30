import type { AppointmentStatus } from "@prisma/client";
import { db } from "../db";
import { env } from "../env";
import { AppError } from "../errors";
import { audit } from "./audit";
import { deliverSoon, queueEmail, queueStoreEmail } from "./notifications";
import { SLOT_CAPACITY } from "@/lib/brand";
import { fmtDay } from "@/lib/format";
import { openDays } from "@/lib/showroom-days";

export async function requestAppointment(input: { name: string; phone: string; date: string; slot: string; productId?: string }, userId?: string) {
  if (!openDays().some((d) => d.value === input.date)) throw new AppError("DAY_CLOSED", "Please choose one of the listed days. The showroom is closed on Sundays.");
  const date = new Date(`${input.date}T00:00:00Z`);
  const a = await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`${input.date}|${input.slot}`}))`;
    const taken = await tx.appointment.count({ where: { date, slot: input.slot, status: { in: ["REQUESTED", "CONFIRMED"] } } });
    const same = await tx.appointment.findUnique({ where: { phone_date_slot: { phone: input.phone, date, slot: input.slot } } });
    if (same && same.status !== "CANCELLED") throw new AppError("ALREADY_BOOKED", "You already have a booking for this time.", 409);
    if (taken >= SLOT_CAPACITY) throw new AppError("SLOT_FULL", "That time is full. Please choose another.", 409);
    const product = input.productId ? await tx.product.findUnique({ where: { id: input.productId }, select: { id: true, shortName: true } }) : null;
    const data = { userId, productId: product?.id, name: input.name, phone: input.phone, date, slot: input.slot, status: "REQUESTED" as const };
    const row = same ? await tx.appointment.update({ where: { id: same.id }, data }) : await tx.appointment.create({ data });
    await queueStoreEmail(`Try-on request: ${fmtDay(date)}, ${input.slot}`, `${input.name} (${input.phone}) would like to visit.${product ? ` Piece: ${product.shortName}.` : ""}\n\n${env().APP_URL}/admin/appointments`, tx);
    return row;
  });
  void deliverSoon();
  return { id: a.id, day: fmtDay(a.date), slot: a.slot };
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus, staffId: string) {
  const a = await db.appointment.update({ where: { id }, data: { status }, include: { user: true } });
  await audit(staffId, "appointment.status", "Appointment", id, { status });
  if (status === "CONFIRMED" && a.user) {
    await queueEmail(a.user.email, "Your showroom visit is confirmed", `Dear ${a.name},\n\nWe look forward to seeing you on ${fmtDay(a.date)}, ${a.slot}, at K-45/9, Bhaironath, Varanasi.`);
    void deliverSoon();
  }
  return a;
}
