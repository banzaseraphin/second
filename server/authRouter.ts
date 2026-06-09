import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  getUserByEmail,
  getUserById,
  upsertUser,
  updateUser,
} from "./db";
import {
  hashPassword,
  verifyPassword,
  validatePasswordStrength,
  validateEmail,
} from "./auth";
import { createSessionToken } from "./session";
import { ENV } from "./_core/env";

/**
 * Guard sign-up procedure
 */
const guardSignUp = publicProcedure
  .input(
    z.object({
      email: z.string().email("Invalid email format"),
      password: z.string(),
      name: z.string().min(2, "Name must be at least 2 characters"),
    })
  )
  .mutation(async ({ input }) => {
    // Validate password strength
    const passwordValidation = validatePasswordStrength(input.password);
    if (!passwordValidation.valid) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: passwordValidation.message,
      });
    }

    // Check if user already exists
    const existingUser = await getUserByEmail(input.email);
    if (existingUser) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Email already registered",
      });
    }

    // Hash password
    const passwordHash = await hashPassword(input.password);

    // Create user with local auth (no openId initially)
    await upsertUser({
      openId: `local-guard-${Date.now()}-${Math.random()}`,
      email: input.email,
      name: input.name,
      passwordHash,
      role: "guard",
      isActive: true,
    });

    return { success: true, message: "Guard account created successfully" };
  });

/**
 * Guard sign-in procedure
 */
const guardSignIn = publicProcedure
  .input(
    z.object({
      email: z.string().email("Invalid email format"),
      password: z.string(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    const user = await getUserByEmail(input.email);

    if (!user || user.role !== "guard") {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    if (!user.passwordHash) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    const passwordValid = await verifyPassword(input.password, user.passwordHash);
    if (!passwordValid) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    // Update last signed in
    await updateUser(user.id, { lastSignedIn: new Date() });

    // Create session token
    const sessionToken = await createSessionToken({
      userId: user.id,
      email: user.email || "",
      role: user.role,
    });

    // Set session cookie
    ctx.res.cookie("local_session", sessionToken, {
      httpOnly: true,
      secure: ENV.isProduction,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: "/",
    });

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profilePictureUrl: user.profilePictureUrl,
      },
    };
  });

/**
 * Controller sign-up procedure
 */
const controllerSignUp = publicProcedure
  .input(
    z.object({
      email: z.string().email("Invalid email format"),
      password: z.string(),
      name: z.string().min(2, "Name must be at least 2 characters"),
    })
  )
  .mutation(async ({ input }) => {
    // Validate password strength
    const passwordValidation = validatePasswordStrength(input.password);
    if (!passwordValidation.valid) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: passwordValidation.message,
      });
    }

    // Check if user already exists
    const existingUser = await getUserByEmail(input.email);
    if (existingUser) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Email already registered",
      });
    }

    // Hash password
    const passwordHash = await hashPassword(input.password);

    // Create user with local auth
    await upsertUser({
      openId: `local-controller-${Date.now()}-${Math.random()}`,
      email: input.email,
      name: input.name,
      passwordHash,
      role: "controller",
      isActive: true,
    });

    return { success: true, message: "Controller account created successfully" };
  });

/**
 * Controller sign-in procedure
 */
const controllerSignIn = publicProcedure
  .input(
    z.object({
      email: z.string().email("Invalid email format"),
      password: z.string(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    const user = await getUserByEmail(input.email);

    if (!user || user.role !== "controller") {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    if (!user.passwordHash) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    const passwordValid = await verifyPassword(input.password, user.passwordHash);
    if (!passwordValid) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid email or password",
      });
    }

    // Update last signed in
    await updateUser(user.id, { lastSignedIn: new Date() });

    // Create session token
    const sessionToken = await createSessionToken({
      userId: user.id,
      email: user.email || "",
      role: user.role,
    });

    // Set session cookie
    ctx.res.cookie("local_session", sessionToken, {
      httpOnly: true,
      secure: ENV.isProduction,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: "/",
    });

    return {
      success: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        profilePictureUrl: user.profilePictureUrl,
      },
    };
  });

/**
 * Admin login procedure (system ID based)
 * Admin account is pre-seeded with a unique system ID
 */
const adminLogin = publicProcedure
  .input(
    z.object({
      systemId: z.string(),
      password: z.string(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    // Check if system ID matches the pre-configured admin
    if (input.systemId !== ENV.ownerOpenId) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid system ID or password",
      });
    }

    // Get the admin user (should exist from pre-seeding)
    const adminUser = await getUserByEmail("admin@system.local");

    if (!adminUser || adminUser.role !== "admin") {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid system ID or password",
      });
    }

    if (!adminUser.passwordHash) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid system ID or password",
      });
    }

    const passwordValid = await verifyPassword(input.password, adminUser.passwordHash);
    if (!passwordValid) {
      throw new TRPCError({
        code: "UNAUTHORIZED",
        message: "Invalid system ID or password",
      });
    }

    // Update last signed in
    await updateUser(adminUser.id, { lastSignedIn: new Date() });

    // Create session token
    const sessionToken = await createSessionToken({
      userId: adminUser.id,
      email: adminUser.email || "",
      role: adminUser.role,
    });

    // Set session cookie
    ctx.res.cookie("local_session", sessionToken, {
      httpOnly: true,
      secure: ENV.isProduction,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: "/",
    });

    return {
      success: true,
      user: {
        id: adminUser.id,
        email: adminUser.email,
        name: adminUser.name,
        role: adminUser.role,
        profilePictureUrl: adminUser.profilePictureUrl,
      },
    };
  });

/**
 * Update guard profile (protected)
 */
const updateGuardProfile = protectedProcedure
  .input(
    z.object({
      name: z.string().min(2, "Name must be at least 2 characters").optional(),
      password: z.string().optional(),
      profilePictureUrl: z.string().optional(),
    })
  )
  .mutation(async ({ ctx, input }) => {
    if (ctx.user.role !== "guard") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only guards can update their profile",
      });
    }

    const updateData: any = {};

    if (input.name) {
      updateData.name = input.name;
    }

    if (input.password) {
      const passwordValidation = validatePasswordStrength(input.password);
      if (!passwordValidation.valid) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: passwordValidation.message,
        });
      }
      updateData.passwordHash = await hashPassword(input.password);
    }

    if (input.profilePictureUrl) {
      updateData.profilePictureUrl = input.profilePictureUrl;
    }

    await updateUser(ctx.user.id, updateData);

    return { success: true, message: "Profile updated successfully" };
  });

/**
 * Get current user profile (protected)
 */
const getCurrentProfile = protectedProcedure.query(async ({ ctx }) => {
  const user = await getUserById(ctx.user.id);

  if (!user) {
    throw new TRPCError({
      code: "NOT_FOUND",
      message: "User not found",
    });
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    profilePictureUrl: user.profilePictureUrl,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
});

/**
 * Logout procedure - clear local session
 */
const logoutLocal = publicProcedure.mutation(({ ctx }) => {
  ctx.res.clearCookie("local_session", {
    httpOnly: true,
    secure: ENV.isProduction,
    sameSite: "strict",
    path: "/",
  });
  return { success: true };
});

export const authRouter = router({
  guardSignUp,
  guardSignIn,
  controllerSignUp,
  controllerSignIn,
  adminLogin,
  updateGuardProfile,
  getCurrentProfile,
  logoutLocal,
});

