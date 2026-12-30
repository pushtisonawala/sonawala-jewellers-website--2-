import { route } from "@/server/http";
import { requestAppointment } from "@/server/services/appointments";
import { appointmentSchema } from "@/lib/schemas";

export const POST = route({ body: appointmentSchema, limit: [10, 3600] }, ({ body, user }) => requestAppointment(body, user?.id));
