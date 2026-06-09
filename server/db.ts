import { eq, and, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  users,
  areas,
  qrCodes,
  guardAssignments,
  patrolScans,
  patrolHours,
  workerRequests,
  controllerAssignments,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

/**
 * Upsert user with role-based logic
 * Owner (by openId) is automatically promoted to admin
 */
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod", "passwordHash", "profilePictureUrl"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }

    // Set role: owner is always admin, otherwise use provided role or default to guard
    if (user.openId === ENV.ownerOpenId) {
      values.role = "admin";
      updateSet.role = "admin";
    } else if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    }

    if (user.isActive !== undefined) {
      values.isActive = user.isActive;
      updateSet.isActive = user.isActive;
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserByEmail(email: string) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function updateUser(id: number, data: Partial<InsertUser>) {
  const db = await getDb();
  if (!db) return undefined;

  const result = await db.update(users).set({
    ...data,
    updatedAt: new Date(),
  }).where(eq(users.id, id));

  return result;
}

/**
 * Get all guards assigned to a controller
 */
export async function getGuardsByController(controllerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      guard: users,
      assignment: guardAssignments,
      area: areas,
    })
    .from(guardAssignments)
    .innerJoin(users, eq(guardAssignments.guardId, users.id))
    .innerJoin(areas, eq(guardAssignments.areaId, areas.id))
    .where(and(eq(guardAssignments.controllerId, controllerId), eq(guardAssignments.isActive, true)));
}

/**
 * Get all areas assigned to a controller
 */
export async function getAreasByController(controllerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      id: areas.id,
      name: areas.name,
      description: areas.description,
      location: areas.location,
      createdBy: areas.createdBy,
      createdAt: areas.createdAt,
      updatedAt: areas.updatedAt,
    })
    .from(controllerAssignments)
    .innerJoin(areas, eq(controllerAssignments.areaId, areas.id))
    .where(eq(controllerAssignments.controllerId, controllerId));
}

/**
 * Get QR codes for an area
 */
export async function getQRCodesByArea(areaId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(qrCodes)
    .where(eq(qrCodes.areaId, areaId))
    .orderBy(qrCodes.sequence);
}

/**
 * Get patrol scans for a guard in a specific hour
 */
export async function getPatrolScansForHour(guardId: number, areaId: number, hour: Date) {
  const db = await getDb();
  if (!db) return [];

  const hourStart = new Date(hour);
  hourStart.setMinutes(0, 0, 0);
  const hourEnd = new Date(hourStart);
  hourEnd.setHours(hourEnd.getHours() + 1);

  return await db
    .select()
    .from(patrolScans)
    .where(
      and(
        eq(patrolScans.guardId, guardId),
        eq(patrolScans.areaId, areaId),
        // scannedAt >= hourStart AND scannedAt < hourEnd
      )
    );
}

/**
 * Get or create patrol hour record
 */
export async function getOrCreatePatrolHour(guardId: number, areaId: number, hour: Date) {
  const db = await getDb();
  if (!db) return null;

  const hourStart = new Date(hour);
  hourStart.setMinutes(0, 0, 0);

  const existing = await db
    .select()
    .from(patrolHours)
    .where(
      and(
        eq(patrolHours.guardId, guardId),
        eq(patrolHours.areaId, areaId),
        eq(patrolHours.hour, hourStart)
      )
    )
    .limit(1);

  if (existing.length > 0) {
    return existing[0];
  }

  // Create new patrol hour
  const qrCodeCount = await db
    .select()
    .from(qrCodes)
    .where(eq(qrCodes.areaId, areaId));

  const result = await db.insert(patrolHours).values({
    guardId,
    areaId,
    hour: hourStart,
    status: "red",
    scannedCount: 0,
    totalRequired: qrCodeCount.length,
  });

  return result;
}

/**
 * Get pending worker requests for admin approval
 */
export async function getPendingWorkerRequests() {
  const db = await getDb();
  if (!db) return [];

  return await db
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
    .where(sql`${workerRequests.status} = 'pending'`);
}

/**
 * Get worker requests for a controller
 */
export async function getWorkerRequestsByController(controllerId: number) {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select({
      request: workerRequests,
      guard: users,
      area: areas,
    })
    .from(workerRequests)
    .innerJoin(users, eq(workerRequests.guardId, users.id))
    .innerJoin(areas, eq(workerRequests.areaId, areas.id))
    .where(eq(workerRequests.controllerId, controllerId));
}

/**
 * Create a worker request (add or remove)
 */
export async function createWorkerRequest(data: {
  controllerId: number;
  guardId: number;
  areaId: number;
  requestType: "add" | "remove";
  reason?: string;
}) {
  const db = await getDb();
  if (!db) return null;

  const result = await db.insert(workerRequests).values({
    controllerId: data.controllerId,
    guardId: data.guardId,
    areaId: data.areaId,
    requestType: data.requestType,
    reason: data.reason,
    status: "pending",
  });

  return result;
}

/**
 * Approve or reject a worker request
 */
export async function updateWorkerRequest(
  requestId: number,
  status: "approved" | "rejected",
  approvedBy: number,
  approvalReason?: string
) {
  const db = await getDb();
  if (!db) return null;

  const request = await db
    .select()
    .from(workerRequests)
    .where(eq(workerRequests.id, requestId))
    .limit(1);

  if (request.length === 0) return null;

  const wr = request[0];

  // If approved and type is "add", create the guard assignment
  if (status === "approved" && wr.requestType === "add") {
    await db.insert(guardAssignments).values({
      guardId: wr.guardId,
      areaId: wr.areaId,
      controllerId: wr.controllerId,
      isActive: true,
    });
  }

  // If approved and type is "remove", deactivate the guard assignment
  if (status === "approved" && wr.requestType === "remove") {
    await db
      .update(guardAssignments)
      .set({ isActive: false })
      .where(
        and(
          eq(guardAssignments.guardId, wr.guardId),
          eq(guardAssignments.areaId, wr.areaId)
        )
      );
  }

  // Update the request status
  return await db
    .update(workerRequests)
    .set({
      status,
      approvedBy,
      approvalReason,
      updatedAt: new Date(),
    })
    .where(eq(workerRequests.id, requestId));
}

/**
 * Get all controllers (for admin dashboard)
 */
export async function getAllControllers() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(users)
    .where(sql`${users.role} = 'controller'`);
}

/**
 * Get all guards (for admin dashboard)
 */
export async function getAllGuards() {
  const db = await getDb();
  if (!db) return [];

  return await db
    .select()
    .from(users)
    .where(sql`${users.role} = 'guard'`);
}

/**
 * Get all areas (for admin dashboard)
 */
export async function getAllAreas() {
  const db = await getDb();
  if (!db) return [];

  return await db.select().from(areas);
}
