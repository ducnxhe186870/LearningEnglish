import { PrismaClient } from "@prisma/client";

/**
 * Pool-friendly singleton. In dev (hot-reload) a new PrismaClient per reload
 * would exhaust the connection pool, so we cache it on globalThis.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "production" ? ["error"] : ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
