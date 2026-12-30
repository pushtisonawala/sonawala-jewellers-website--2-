import { z } from "zod";
import { route } from "@/server/http";
import { setAppointmentStatus } from "@/server/services/appointments";

export const PATCH = route({ permission: "appointments.manage", body: z.object({ status: z.enum(["CONFIRMED", "COMPLETED", "CANCELLED"]) }) }, async ({ params, body, user }) => {
  await setAppointmentStatus(params.id, body.status, user.id);
});
