"use client";

import { useState } from "react";
import { INGREDIENT_CATEGORIES, type Ingredient } from "@/lib/ingredients";

interface Props { selected: Ingredient[]; onChange: (items: Ingredient[]) => void; }

export default function IngredientPicker({ selected, onChange }: Props) {
  const visibleCategories = INGREDIENT_CATEGORIES.filter(c => !c.hidden);
  const [activeCategory, setActiveCategory] = useState(visibleCategories[0].id);
  const category = INGREDIENT_CATEGORIES.find(c => c.id === activeCategory)!;

  const toggle = (name: string, catId: string, emoji: string) => {
    const exists = selected.some(s => s.name === name);
    onChange(exists ? selected.filter(s => s.name !== name) : [...selected, { name, category: catId, emoji }]);
  };

  return (
    <div className="space-y-3">
      {/* Category grid — all visible, no scroll */}
      <div className="grid grid-cols-3 gap-2">
        {visibleCategories.map(cat => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all active:scale-95"
            style={activeCategory === cat.id
              ? { background: "#C8102E", color: "white" }
              : { background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.5)" }
            }
          >
            <span>{cat.emoji}</span>
            <span className="truncate">{cat.name}</span>
          </button>
        ))}
      </div>

      {/* Ingredients grid */}
      <div className="flex flex-wrap gap-2">
        {category.ingredients.map(name => {
          const sel = selected.some(s => s.name === name);
          return (
            <button
              key={name}
              type="button"
              onClick={() => toggle(name, category.id, category.emoji)}
              className="rounded-full px-3.5 py-2 text-sm font-medium transition-all active:scale-95"
              style={sel
                ? { background: "#C8102E22", borderWidth: 1, borderColor: "#C8102E", color: "#ff4d6d" }
                : { background: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "transparent", color: "rgba(255,255,255,0.65)" }
              }
            >
              {sel ? "✓ " : ""}{name}
            </button>
          );
        })}
      </div>

      {/* Парфюм / Безаромка toggles */}
      <div className="grid grid-cols-2 gap-2">
        {[
          { name: "Парфюм", emoji: "🌸", cat: "parfum" },
          { name: "Безароматика", emoji: "🪨", cat: "noFlavor" },
        ].map(item => {
          const sel = selected.some(s => s.name === item.name);
          return (
            <button
              key={item.name}
              type="button"
              onClick={() => toggle(item.name, item.cat, item.emoji)}
              className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all active:scale-95 border"
              style={sel
                ? { background: "rgba(200,16,46,0.15)", borderColor: "#C8102E", color: "#ff4d6d" }
                : { background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)" }
              }
            >
              <span>{item.emoji}</span>
              <span>{sel ? "✓ " : ""}{item.name}</span>
            </button>
          );
        })}
      </div>

      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/8">
          {selected.map(ing => (
            <button
              key={ing.name}
              type="button"
              onClick={() => onChange(selected.filter(s => s.name !== ing.name))}
              className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-95"
              style={{ background: "rgba(200,16,46,0.15)", border: "1px solid rgba(200,16,46,0.35)", color: "#ff6b81" }}
            >
              {ing.emoji} {ing.name} ×
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
