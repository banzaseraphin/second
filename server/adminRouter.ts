import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "./_core/trpc";
import { getDb } from "./db";
import {
  users,
  areas,
  guardAssignments,
  workerRequests,
  qrCodes,
} from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

/**
 * Get all controllers
 */
const getAllControllers = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only admins can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  const controllers = await db
    .select()
    .from(users)
    .where(eq(users.role, "controller"));

  return controllers;
});

/**
 * Get all guards
 */
const getAllGuards = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only admins can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  const guards = await db
    .select()
    .from(users)
    .where(eq(users.role, "guard"));

  return guards;
});

/**
 * Get all areas
 */
const getAllAreas = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only admins can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  const allAreas = await db.select().from(areas);
  return allAreas;
});

/**
 * Get all pending worker requests
 */
const getPendingRequests = protectedProcedure.query(async ({ ctx }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only admins can access this",
    });
  }

  const db = await getDb();
  if (!db) return [];

  const requests = await db
    .select({
      request: workerRequests,
      controller: users,
      guard: users,
      area: areas,
    })
    .from(workerRequests)
    .innerJoin(users, eq(workerRequests.controllerId, users.id))
    .innerJoin(users, eq(workerRequests.guardId, users.id))
    .innerJoin(areas, eq(workerRequests.areaId, areas.id))
    .where(eq(workerRequests.status, "pending"));

  return requests;
});

/**
 * Approve a worker request
 */
const approveRequest = protectedProcedure
  .input(z.object({ requestId: z.number() }))
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only admins can approve requests",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    // Get the request
    const request = await db
      .select()
      .from(workerRequests)
      .where(eq(workerRequests.id, input.requestId))
      .limit(1);

    if (request.length === 0) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Request not found",
      });
    }

    const req = request[0];

    // Update request status
    await db
      .update(workerRequests)
      .set({ status: "approved" })
      .where(eq(workerRequests.id, input.requestId));

    // If adding, create guard assignment
    if (req.requestType === "add") {
      await db.insert(guardAssignments).values({
        guardId: req.guardId,
        areaId: req.areaId,
        controllerId: req.controllerId,
        isActive: true,
      });
    }
    // If removing, deactivate guard assignment
    else if (req.requestType === "remove") {
      await db
        .update(guardAssignments)
        .set({ isActive: false })
        .where(
          and(
            eq(guardAssignments.guardId, req.guardId),
            eq(guardAssignments.areaId, req.areaId)
          )
        );
    }

    return { success: true, message: "Request approved" };
  });

/**
 * Reject a worker request
 */
const rejectRequest = protectedProcedure
  .input(z.object({ requestId: z.number() }))
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only admins can reject requests",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    await db
      .update(workerRequests)
      .set({ status: "rejected" })
      .where(eq(workerRequests.id, input.requestId));

    return { success: true, message: "Request rejected" };
  });

/**
 * Create a new area
 */
const createArea = protectedProcedure
  .input(
    z.object({
      name: z.string().min(1),
      description: z.string().optional(),
      location: z.string().optional(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only admins can create areas",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    const result = await db.insert(areas).values({
      name: input.name,
      description: input.description,
      location: input.location,
      createdBy: ctx.user.id,
    });

    return { success: true, areaId: result[0] };
  });

/**
 * Create QR codes for an area
 */
const createQRCodes = protectedProcedure
  .input(
    z.object({
      areaId: z.number(),
      count: z.number().min(1).max(5),
      checkpoints: z.array(z.string()).optional(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only admins can create QR codes",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    const createdQRCodes = [];
    for (let i = 0; i < input.count; i++) {
      const code = `QR-${input.areaId}-${Date.now()}-${i}`;
      const checkpoint = input.checkpoints?.[i] || `Checkpoint ${i + 1}`;

      await db.insert(qrCodes).values({
        areaId: input.areaId,
        code,
        checkpoint,
        sequence: i + 1,
      });

      createdQRCodes.push({ code, checkpoint });
    }

    return { success: true, qrCodes: createdQRCodes };
  });

/**
 * Assign a guard to an area
 */
const assignGuardToArea = protectedProcedure
  .input(
    z.object({
      guardId: z.number(),
      areaId: z.number(),
      controllerId: z.number(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "admin") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only admins can assign guards",
      });
    }

    const db = await getDb();
    if (!db) {
      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Database not available",
      });
    }

    await db.insert(guardAssignments).values({
      guardId: input.guardId,
      areaId: input.areaId,
      controllerId: input.controllerId,
      isActive: true,
    });

    return { success: true, message: "Guard assigned to area" };
  });

export const adminRouter = router({
  getAllControllers,
  getAllGuards,
  getAllAreas,
  getPendingRequests,
  approveRequest,
  rejectRequest,
  createArea,
  createQRCodes,
  assignGuardToArea,
});
