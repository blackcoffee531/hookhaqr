import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

async function main() {
  // Очищаем старые данные
  await prisma.session.deleteMany();
  await prisma.device.deleteMany();

  // Создаём 10 тестовых устройств
  const devices = await Promise.all(
    Array.from({ length: 10 }, (_, i) =>
      prisma.device.create({
        data: { name: `Кальян №${i + 1}` },
      })
    )
  );

  // Создаём активные сессии для первых 3 устройств
  const sampleIngredients = [
    JSON.stringify([
      { name: "Клубника", category: "berries", emoji: "🍓" },
      { name: "Манго", category: "fruits", emoji: "🍑" },
      { name: "Мята", category: "spicy", emoji: "🌶️" },
    ]),
    JSON.stringify([
      { name: "Персик", category: "fruits", emoji: "🍑" },
      { name: "Лимон", category: "citrus", emoji: "🍋" },
      { name: "Карамель", category: "dessert", emoji: "🍰" },
    ]),
    JSON.stringify([
      { name: "Виноград", category: "berries", emoji: "🍓" },
      { name: "Лаванда", category: "floral", emoji: "🌸" },
      { name: "Ром", category: "alcohol", emoji: "🍷" },
    ]),
  ];

  await prisma.session.create({
    data: {
      deviceId: devices[0].id,
      strength: "medium",
      description: "Летний микс — свежий и фруктовый",
      ingredients: sampleIngredients[0],
      mixNotes: "Клубника Burn 70% + манго Al Fakher 20% + мята ICE 10%. Забивка в 2 слоя, фольга с частыми проколами.",
      isActive: true,
    },
  });

  await prisma.session.create({
    data: {
      deviceId: devices[1].id,
      strength: "light",
      description: "Нежный фруктово-десертный микс",
      ingredients: sampleIngredients[1],
      isActive: true,
    },
  });

  await prisma.session.create({
    data: {
      deviceId: devices[2].id,
      strength: "strong",
      description: "Яркий виноградно-цветочный с ромом",
      ingredients: sampleIngredients[2],
      mixNotes: "Виноград Adalya 60% + роза Starbuzz 25% + ром Fumari 15%.",
      isActive: true,
    },
  });

  console.log(`✅ Создано ${devices.length} устройств, 3 активные сессии`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
