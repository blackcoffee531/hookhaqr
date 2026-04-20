export interface Ingredient {
  name: string;
  category: string;
  emoji: string;
}

export interface IngredientCategory {
  id: string;
  name: string;
  emoji: string;
  color: string;
  ingredients: string[];
}

export const INGREDIENT_CATEGORIES: IngredientCategory[] = [
  {
    id: "berries",
    name: "Ягоды",
    emoji: "🍓",
    color: "from-pink-500/20 to-red-500/20",
    ingredients: [
      "Клубника", "Малина", "Черника", "Ежевика", "Вишня",
      "Смородина", "Крыжовник", "Голубика", "Клюква", "Виноград",
    ],
  },
  {
    id: "fruits",
    name: "Фрукты",
    emoji: "🍑",
    color: "from-orange-500/20 to-yellow-500/20",
    ingredients: [
      "Персик", "Манго", "Арбуз", "Дыня", "Слива",
      "Груша", "Яблоко", "Банан", "Ананас", "Папайя",
    ],
  },
  {
    id: "citrus",
    name: "Цитрусовые",
    emoji: "🍋",
    color: "from-yellow-500/20 to-lime-500/20",
    ingredients: [
      "Лимон", "Лайм", "Апельсин", "Грейпфрут", "Мандарин",
      "Бергамот", "Юзу", "Помело",
    ],
  },
  {
    id: "dessert",
    name: "Десертные",
    emoji: "🍰",
    color: "from-amber-500/20 to-orange-400/20",
    ingredients: [
      "Ваниль", "Карамель", "Шоколад", "Сливки", "Мёд",
      "Кокос", "Фисташка", "Миндаль", "Маршмеллоу", "Тирамису",
    ],
  },
  {
    id: "drinks",
    name: "Напитки",
    emoji: "🧃",
    color: "from-cyan-500/20 to-blue-500/20",
    ingredients: [
      "Колола", "Лимонад", "Мохито", "Энергетик", "Чай",
      "Кофе", "Молоко", "Кокосовая вода", "Смузи",
    ],
  },
  {
    id: "alcohol",
    name: "Алкогольные",
    emoji: "🍷",
    color: "from-purple-500/20 to-violet-500/20",
    ingredients: [
      "Ром", "Виски", "Вино", "Пиво", "Мартини",
      "Текила", "Ликёр", "Бурбон", "Джин", "Самбука",
    ],
  },
  {
    id: "spicy",
    name: "Пряные",
    emoji: "🌶️",
    color: "from-red-500/20 to-orange-500/20",
    ingredients: [
      "Мята", "Корица", "Имбирь", "Кардамон", "Анис",
      "Базилик", "Эвкалипт", "Тимьян",
    ],
  },
  {
    id: "floral",
    name: "Цветочные",
    emoji: "🌸",
    color: "from-rose-400/20 to-pink-400/20",
    ingredients: [
      "Роза", "Жасмин", "Лаванда", "Гибискус", "Орхидея",
      "Пион", "Фиалка",
    ],
  },
  {
    id: "fresh",
    name: "Свежие",
    emoji: "❄️",
    color: "from-sky-400/20 to-cyan-400/20",
    ingredients: ["Холодок", "Мята"],
  },
];

export const ALL_INGREDIENTS: Ingredient[] = INGREDIENT_CATEGORIES.flatMap(
  (cat) =>
    cat.ingredients.map((name) => ({
      name,
      category: cat.id,
      emoji: cat.emoji,
    }))
);

export function getCategoryById(id: string): IngredientCategory | undefined {
  return INGREDIENT_CATEGORIES.find((c) => c.id === id);
}
