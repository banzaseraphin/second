import { drizzle } from "drizzle-orm/mysql2";
import bcrypt from "bcryptjs";
import { users } from "./drizzle/schema.ts";

const db = drizzle(process.env.DATABASE_URL);

async function seedAdmin() {
  try {
    // Hash the default admin password
    const defaultPassword = "AdminPassword123";
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    // Create or update admin user
    await db.insert(users).values({
      openId: process.env.OWNER_OPEN_ID || "system-admin-001",
      email: "admin@system.local",
      name: "System Administrator",
      passwordHash,
      role: "admin",
      isActive: true,
    }).onDuplicateKeyUpdate({
      set: {
        passwordHash,
        name: "System Administrator",
        isActive: true,
      }
    });

    console.log("✓ Admin account seeded successfully");
    console.log("System ID:", process.env.OWNER_OPEN_ID || "system-admin-001");
    console.log("Email: admin@system.local");
    console.log("Password:", defaultPassword);
  } catch (error) {
    console.error("Error seeding admin:", error);
    process.exit(1);
  }
}

seedAdmin().then(() => process.exit(0));
