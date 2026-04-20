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
    id: "dessert",
    name: "Десерт",
    emoji: "🍰",
    color: "from-amber-500/20 to-orange-400/20",
    ingredients: [
      "Брауни", "Сорбет", "Молоко", "Мед", "Арахис",
      "Кофе", "Крем брюле", "Вафли", "Карамель", "Шоколад",
      "Грецкий орех", "Мороженое с шафраном", "Фиалковый зефир", "Молочная каша",
      "Ромашковое варенье", "Чизкейк", "Сливочное масло", "Чурчхела", "Ваниль",
      "Персиковый йогурт", "Пончик", "Мороженое", "Малибу конфеты",
      "Лимончелло", "Кола карамель", "Крем сода", "Орех",
    ],
  },
  {
    id: "citrus",
    name: "Цитрусы",
    emoji: "🍋",
    color: "from-yellow-500/20 to-lime-500/20",
    ingredients: [
      "Лимон", "Лайм", "Грейпфрут", "Бергамот", "Мандарин",
      "Апельсин", "Лемонграсс", "Кумкват", "Помело", "Красный апельсин", "Скитлз",
    ],
  },
  {
    id: "soft",
    name: "Софт",
    emoji: "❄️",
    color: "from-sky-400/20 to-cyan-400/20",
    ingredients: [
      "Мята", "Холодок", "Панрас", "Парфюмная мята", "Родниковая вода",
      "Мелисса", "Тоник", "Двойное яблоко", "Чернослив", "Пудра", "Эвкалипт",
      "Грут", "Жвачка",
    ],
  },
  {
    id: "drinks",
    name: "Напиточные",
    emoji: "🧃",
    color: "from-cyan-500/20 to-blue-500/20",
    ingredients: [
      "Лимон тоник", "Морс", "Огуречный спрайт", "Морковный фреш",
      "Буратино", "Лавандовый тоник", "Квас",
    ],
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
