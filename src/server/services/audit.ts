import type { Prisma } from "@prisma/client";
import { db, type Tx } from "../db";

export const audit = (userId: string, action: string, entity: string, entityId?: string, details?: Prisma.InputJsonValue, tx: Tx = db) =>
  tx.auditLog.create({ data: { userId, action, entity, entityId, details } });
