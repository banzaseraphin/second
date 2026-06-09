import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "./_core/trpc";
import {
  getQRCodesByArea,
  getDb,
} from "./db";
import {
  patrolScans,
  patrolHours,
  guardAssignments,
  areas,
  qrCodes,
} from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

/**
 * Get guard's assigned areas
 */
const getAssignedAreas = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "guard") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only guards can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  const assignments = await db
    .select({
      area: areas,
      assignment: guardAssignments,
    })
    .from(guardAssignments)
    .innerJoin(areas, eq(guardAssignments.areaId, areas.id))
    .where(
      and(
        eq(guardAssignments.guardId, ctx.user.id),
        eq(guardAssignments.isActive, true)
      )
    );

  return assignments;
});

/**
 * Get QR codes for a specific area
 */
const getAreaQRCodes = protectedProcedure
  .input(z.object({ areaId: z.number() }))
  .query(async ({ ctx, input }) => {
    if (ctx.user.role !== "guard") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only guards can access this",
      });
    }

    // Verify guard has access to this area
    const db = await getDb();
    if (!db) return [];

    const hasAccess = await db
      .select()
      .from(guardAssignments)
      .where(
        and(
          eq(guardAssignments.guardId, ctx.user.id),
          eq(guardAssignments.areaId, input.areaId),
          eq(guardAssignments.isActive, true)
        )
      )
      .limit(1);

    if (hasAccess.length === 0) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You do not have access to this area",
      });
    }

    return await getQRCodesByArea(input.areaId);
  });

/**
 * Record a QR code scan
 */
const scanQRCode = protectedProcedure
  .input(
    z.object({
      qrCodeId: z.number(),
      areaId: z.number(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "guard") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only guards can scan QR codes",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    // Verify guard has access to this area
    const hasAccess = await db
      .select()
      .from(guardAssignments)
      .where(
        and(
          eq(guardAssignments.guardId, ctx.user.id),
          eq(guardAssignments.areaId, input.areaId),
          eq(guardAssignments.isActive, true)
        )
      )
      .limit(1);

    if (hasAccess.length === 0) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You do not have access to this area",
      });
    }

    // Verify QR code exists and belongs to the area
    const qrCode = await db
      .select()
      .from(qrCodes)
      .where(
        and(eq(qrCodes.id, input.qrCodeId), eq(qrCodes.areaId, input.areaId))
      )
      .limit(1);

    if (qrCode.length === 0) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "QR code not found",
      });
    }

    // Record the scan
    const now = new Date();
    await db.insert(patrolScans).values({
      guardId: ctx.user.id,
      qrCodeId: input.qrCodeId,
      areaId: input.areaId,
      scannedAt: now,
    });

    // Update patrol hour status
    const hourStart = new Date(now);
    hourStart.setMinutes(0, 0, 0);

    const existingHour = await db
      .select()
      .from(patrolHours)
      .where(
        and(
          eq(patrolHours.guardId, ctx.user.id),
          eq(patrolHours.areaId, input.areaId),
          eq(patrolHours.hour, hourStart)
        )
      )
      .limit(1);

    // Get total QR codes in area
    const totalQRCodes = await db
      .select()
      .from(qrCodes)
      .where(eq(qrCodes.areaId, input.areaId));

    // Get scans in current hour
    const hourEnd = new Date(hourStart);
    hourEnd.setHours(hourEnd.getHours() + 1);

    const scansThisHour = await db
      .select()
      .from(patrolScans)
      .where(
        and(
          eq(patrolScans.guardId, ctx.user.id),
          eq(patrolScans.areaId, input.areaId)
          // scannedAt >= hourStart AND scannedAt < hourEnd
        )
      );

    const uniqueQRCodes = new Set(scansThisHour.map((s) => s.qrCodeId));
    const scannedCount = uniqueQRCodes.size;
    const status = scannedCount === totalQRCodes.length ? "green" : "red";

    if (existingHour.length > 0) {
      // Update existing hour
      await db
        .update(patrolHours)
        .set({
          scannedCount,
          status,
          updatedAt: new Date(),
        })
        .where(eq(patrolHours.id, existingHour[0].id));
    } else {
      // Create new hour record
      await db.insert(patrolHours).values({
        guardId: ctx.user.id,
        areaId: input.areaId,
        hour: hourStart,
        scannedCount,
        totalRequired: totalQRCodes.length,
        status,
      });
    }

    return {
      success: true,
      message: "QR code scanned successfully",
      scannedCount,
      totalRequired: totalQRCodes.length,
      status,
    };
  });

/**
 * Get today's patrol status for a guard
 */
const getTodayPatrolStatus = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "guard") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only guards can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const todayStatus = await db
    .select({
      hour: patrolHours,
      area: areas,
    })
    .from(patrolHours)
    .innerJoin(areas, eq(patrolHours.areaId, areas.id))
    .where(
      and(
        eq(patrolHours.guardId, ctx.user.id)
        // hour >= today AND hour < tomorrow
      )
    );

  return todayStatus;
});

/**
 * Get patrol history for a specific date
 */
const getPatrolHistory = protectedProcedure
  .input(z.object({ date: z.date() }))
  .query(async ({ ctx, input }) => {
    if (ctx.user.role !== "guard") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only guards can access this",
      });
    }

    const db = await getDb();
    if (!db) return [];

    const startDate = new Date(input.date);
    startDate.setHours(0, 0, 0, 0);
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);

    const history = await db
      .select({
        hour: patrolHours,
        area: areas,
      })
      .from(patrolHours)
      .innerJoin(areas, eq(patrolHours.areaId, areas.id))
      .where(
        and(
          eq(patrolHours.guardId, ctx.user.id)
          // hour >= startDate AND hour < endDate
        )
      );

    return history;
  });

export const guardRouter = router({
  getAssignedAreas,
  getAreaQRCodes,
  scanQRCode,
  getTodayPatrolStatus,
  getPatrolHistory,
});
