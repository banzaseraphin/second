import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  boolean,
  json,
  datetime,
} from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow with role-based access control.
 * Roles: guard, controller, admin
 */
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }).unique(),
  passwordHash: text("passwordHash"),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["guard", "controller", "admin"]).default("guard").notNull(),
  profilePictureUrl: text("profilePictureUrl"),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Areas/Zones table: represents locations where patrols occur
 * Each area can have multiple QR codes
 */
export const areas = mysqlTable("areas", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  location: varchar("location", { length: 255 }),
  createdBy: int("createdBy").notNull(), // Admin user ID
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Area = typeof areas.$inferSelect;
export type InsertArea = typeof areas.$inferInsert;

/**
 * QR Codes table: individual QR codes assigned to areas
 * Up to 5 QR codes per area for patrol checkpoints
 */
export const qrCodes = mysqlTable("qr_codes", {
  id: int("id").autoincrement().primaryKey(),
  areaId: int("areaId").notNull(),
  code: varchar("code", { length: 255 }).notNull().unique(), // Unique QR code identifier
  checkpoint: varchar("checkpoint", { length: 255 }), // e.g., "Entrance", "Building A", etc.
  sequence: int("sequence").default(1), // Order of checkpoints
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type QRCode = typeof qrCodes.$inferSelect;
export type InsertQRCode = typeof qrCodes.$inferInsert;

/**
 * Guard Assignments: links guards to areas they patrol
 * A guard can be assigned to multiple areas
 */
export const guardAssignments = mysqlTable("guard_assignments", {
  id: int("id").autoincrement().primaryKey(),
  guardId: int("guardId").notNull(), // User ID of guard
  areaId: int("areaId").notNull(),
  controllerId: int("controllerId").notNull(), // Controller who manages this guard
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GuardAssignment = typeof guardAssignments.$inferSelect;
export type InsertGuardAssignment = typeof guardAssignments.$inferInsert;

/**
 * Patrol Scans: records each QR code scan by a guard
 * Used to track patrol progress and calculate hourly status
 */
export const patrolScans = mysqlTable("patrol_scans", {
  id: int("id").autoincrement().primaryKey(),
  guardId: int("guardId").notNull(), // User ID of guard
  qrCodeId: int("qrCodeId").notNull(),
  areaId: int("areaId").notNull(),
  scannedAt: datetime("scannedAt").notNull(), // Timestamp of scan
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type PatrolScan = typeof patrolScans.$inferSelect;
export type InsertPatrolScan = typeof patrolScans.$inferInsert;

/**
 * Patrol Hours: tracks hourly status for each guard in each area
 * Status: "green" (all QR codes scanned), "red" (missing scans)
 */
export const patrolHours = mysqlTable("patrol_hours", {
  id: int("id").autoincrement().primaryKey(),
  guardId: int("guardId").notNull(),
  areaId: int("areaId").notNull(),
  hour: datetime("hour").notNull(), // Start of the hour (e.g., 2026-01-15 10:00:00)
  status: mysqlEnum("status", ["green", "red"]).default("red").notNull(),
  scannedCount: int("scannedCount").default(0).notNull(), // Number of QR codes scanned
  totalRequired: int("totalRequired").default(0).notNull(), // Total QR codes in area
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PatrolHour = typeof patrolHours.$inferSelect;
export type InsertPatrolHour = typeof patrolHours.$inferInsert;

/**
 * Worker Requests: tracks controller requests to add/remove guards
 * Status: "pending" (awaiting admin approval), "approved", "rejected"
 */
export const workerRequests = mysqlTable("worker_requests", {
  id: int("id").autoincrement().primaryKey(),
  controllerId: int("controllerId").notNull(), // Controller making request
  guardId: int("guardId").notNull(), // Guard being added/removed
  areaId: int("areaId").notNull(), // Area for assignment
  requestType: mysqlEnum("requestType", ["add", "remove"]).notNull(),
  status: mysqlEnum("status", ["pending", "approved", "rejected"]).default("pending").notNull(),
  reason: text("reason"), // Optional reason for request
  approvedBy: int("approvedBy"), // Admin who approved/rejected
  approvalReason: text("approvalReason"), // Admin's reason for approval/rejection
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type WorkerRequest = typeof workerRequests.$inferSelect;
export type InsertWorkerRequest = typeof workerRequests.$inferInsert;

/**
 * Controller Assignments: links controllers to areas they manage
 * A controller oversees guards assigned to specific areas
 */
export const controllerAssignments = mysqlTable("controller_assignments", {
  id: int("id").autoincrement().primaryKey(),
  controllerId: int("controllerId").notNull(), // User ID of controller
  areaId: int("areaId").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ControllerAssignment = typeof controllerAssignments.$inferSelect;
export type InsertControllerAssignment = typeof controllerAssignments.$inferInsert;
