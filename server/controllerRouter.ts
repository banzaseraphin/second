import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import {
  guardAssignments,
  areas,
  users,
  workerRequests,
  patrolHours,
} from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

/**
 * Get all guards managed by this controller
 */
const getManagedGuards = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "controller") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only controllers can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  // Get all guards assigned to this controller
  const guards = await db
    .select({
      guard: users,
      assignment: guardAssignments,
      area: areas,
    })
    .from(guardAssignments)
    .innerJoin(users, eq(guardAssignments.guardId, users.id))
    .innerJoin(areas, eq(guardAssignments.areaId, areas.id))
    .where(
      and(
        eq(guardAssignments.controllerId, ctx.user.id),
        eq(guardAssignments.isActive, true)
      )
    );

  return guards;
});

/**
 * Get today's patrol status for all managed guards
 */
const getTodayPatrolStatus = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "controller") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only controllers can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  // Get today's patrol hours for all guards managed by this controller
  const status = await db
    .select({
      hour: patrolHours,
      area: areas,
      guard: users,
    })
    .from(patrolHours)
    .innerJoin(areas, eq(patrolHours.areaId, areas.id))
    .innerJoin(users, eq(patrolHours.guardId, users.id))
    .innerJoin(guardAssignments, eq(guardAssignments.guardId, users.id))
    .where(
      and(
        eq(guardAssignments.controllerId, ctx.user.id),
        eq(guardAssignments.isActive, true)
      )
    );

  return status;
});

/**
 * Request to add a worker to an area
 */
const requestAddWorker = protectedProcedure
  .input(
    z.object({
      guardId: z.number(),
      areaId: z.number(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "controller") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only controllers can make requests",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    // Verify controller has access to this area
    const hasAccess = await db
      .select()
      .from(guardAssignments)
      .where(
        and(
          eq(guardAssignments.areaId, input.areaId),
          eq(guardAssignments.controllerId, ctx.user.id)
        )
      )
      .limit(1);

    if (hasAccess.length === 0) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You do not manage this area",
      });
    }

    // Create worker request
    await db.insert(workerRequests).values({
      controllerId: ctx.user.id,
      guardId: input.guardId,
      areaId: input.areaId,
      requestType: "add",
      status: "pending",
    });

    return { success: true, message: "Request submitted for approval" };
  });

/**
 * Request to remove a worker from an area
 */
const requestRemoveWorker = protectedProcedure
  .input(
    z.object({
      guardId: z.number(),
      areaId: z.number(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "controller") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only controllers can make requests",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    // Verify controller has access to this area
    const hasAccess = await db
      .select()
      .from(guardAssignments)
      .where(
        and(
          eq(guardAssignments.areaId, input.areaId),
          eq(guardAssignments.controllerId, ctx.user.id)
        )
      )
      .limit(1);

    if (hasAccess.length === 0) {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "You do not manage this area",
      });
    }

    // Create worker request
    await db.insert(workerRequests).values({
      controllerId: ctx.user.id,
      guardId: input.guardId,
      areaId: input.areaId,
      requestType: "remove",
      status: "pending",
    });

    return { success: true, message: "Request submitted for approval" };
  });

/**
 * Get pending requests for this controller
 */
const getPendingRequests = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "controller") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only controllers can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  const requests = await db
    .select({
      request: workerRequests,
      guard: users,
      area: areas,
    })
    .from(workerRequests)
    .innerJoin(users, eq(workerRequests.guardId, users.id))
    .innerJoin(areas, eq(workerRequests.areaId, areas.id))
    .where(
      and(
        eq(workerRequests.controllerId, ctx.user.id),
        eq(workerRequests.status, "pending")
      )
    );

  return requests;
});

export const controllerRouter = router({
  getManagedGuards,
  getTodayPatrolStatus,
  requestAddWorker,
  requestRemoveWorker,
  getPendingRequests,
});
