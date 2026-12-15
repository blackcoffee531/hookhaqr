import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function purgeInactiveSessions() {
  const { count } = await prisma.session.deleteMany({ where: { isActive: false } });
  console.log(`Deleted ${count} inactive sessions.`);
}

purgeInactiveSessions()
  .catch((error) => {
    console.error("Could not delete inactive sessions.", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
