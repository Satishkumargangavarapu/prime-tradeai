import "dotenv/config";

import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const adminEmail = process.env.ADMIN_SEED_EMAIL ?? "admin@tradeai.dev";
const adminPassword = process.env.ADMIN_SEED_PASSWORD ?? "Admin@12345";

const main = async () => {
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      name: "System Admin",
      passwordHash,
      role: "ADMIN",
    },
    create: {
      name: "System Admin",
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
    },
  });

  console.log(`Seeded admin user: ${adminEmail}`);
};

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
