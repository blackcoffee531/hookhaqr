"use client";

import { useEffect, useState } from "react";
import { hexToStyle } from "@/lib/ingredientColors";
import type { Ingredient } from "@/lib/ingredients";

interface ApiCategory {
  id: string;
  name: string;
  emoji: string;
  color: string;
  hidden: boolean;
  items: { id: string; name: string }[];
}

interface Props {
  selected: Ingredient[];
  onChange: (items: Ingredient[]) => void;
}

export default function IngredientPicker({ selected, onChange }: Props) {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/ingredients")
      .then((r) => r.json())
      .then((data: ApiCategory[]) => {
        setCategories(data);
        const first = data.find((c) => !c.hidden);
        if (first) setActiveCategory(first.id);
      });
  }, []);

  const visible = categories.filter((c) => !c.hidden);
  const hidden = categories.filter((c) => c.hidden);
  const active = categories.find((c) => c.id === activeCategory);

  const toggle = (name: string, catId: string, emoji: string) => {
    const exists = selected.some((s) => s.name === name);
    onChange(
      exists
        ? selected.filter((s) => s.name !== name)
        : [...selected, { name, category: catId, emoji }]
    );
  };

  if (categories.length === 0) return null;

  return (
    <div className="space-y-3">
      {/* Category grid */}
      <div className="grid grid-cols-3 gap-2">
        {visible.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCategory(cat.id)}
            className="flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-all active:scale-95"
            style={
              activeCategory === cat.id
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
      {active && (
        <div className="flex flex-wrap gap-2">
          {active.items.map(({ name }) => {
            const sel = selected.some((s) => s.name === name);
            return (
              <button
                key={name}
                type="button"
                onClick={() => toggle(name, active.id, active.emoji)}
                className="rounded-full px-3.5 py-2 text-sm font-medium transition-all active:scale-95"
                style={
                  sel
                    ? { background: "#C8102E22", borderWidth: 1, borderColor: "#C8102E", color: "#ff4d6d" }
                    : { background: "rgba(255,255,255,0.07)", borderWidth: 1, borderColor: "transparent", color: "rgba(255,255,255,0.65)" }
                }
              >
                {sel ? "✓ " : ""}{name}
              </button>
            );
          })}
        </div>
      )}

      {/* Hidden categories as toggles */}
      {hidden.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {hidden.map((cat) =>
            cat.items.map((item) => {
              const sel = selected.some((s) => s.name === item.name);
              return (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => toggle(item.name, cat.id, cat.emoji)}
                  className="flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-all active:scale-95 border"
                  style={
                    sel
                      ? { background: "rgba(200,16,46,0.15)", borderColor: "#C8102E", color: "#ff4d6d" }
                      : { background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)" }
                  }
                >
                  <span>{cat.emoji}</span>
                  <span>{sel ? "✓ " : ""}{item.name}</span>
                </button>
              );
            })
          )}
        </div>
      )}

      {/* Selected chips */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-white/8">
          {selected.map((ing) => {
            const cat = categories.find((c) => c.id === ing.category);
            const style = cat ? hexToStyle(cat.color) : hexToStyle("#a8a29e");
            return (
              <button
                key={ing.name}
                type="button"
                onClick={() => onChange(selected.filter((s) => s.name !== ing.name))}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all active:scale-95 border"
                style={{ background: style.bg, borderColor: style.border, color: style.color }}
              >
                {ing.emoji} {ing.name} ×
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
