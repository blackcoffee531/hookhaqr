import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.session.deleteMany();
  await prisma.device.deleteMany();

  for (let i = 1; i <= 30; i++) {
    await prisma.device.create({ data: { name: `QR ${i}` } });
  }

  console.log("✅ Создано 19 QR-кодов");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
