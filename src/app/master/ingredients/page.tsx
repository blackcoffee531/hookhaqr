"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence, Reorder, useDragControls } from "framer-motion";
import { ArrowLeft, Plus, Trash2, ChevronDown, ChevronUp, Loader2, Check, X, GripVertical } from "lucide-react";
import MapleLeaf from "@/components/MapleLeaf";
import { COLOR_PALETTE, hexToStyle } from "@/lib/ingredientColors";

interface ApiItem { id: string; name: string; order: number; }
interface ApiCategory {
  id: string; name: string; emoji: string; color: string;
  hidden: boolean; order: number; items: ApiItem[];
}

function DraggableItem({
  item, style, onDelete, deleting,
}: {
  item: ApiItem;
  style: { bg: string; border: string; color: string };
  onDelete: (id: string) => void;
  deleting: boolean;
}) {
  const controls = useDragControls();
  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={controls}
      className="flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-sm font-medium border select-none"
      style={{ background: style.bg, borderColor: style.border, color: style.color, touchAction: "none" }}
      whileDrag={{ scale: 1.03, boxShadow: `0 8px 24px rgba(0,0,0,0.4)`, zIndex: 10 }}
    >
      <span
        onPointerDown={(e) => controls.start(e)}
        className="cursor-grab active:cursor-grabbing touch-none flex items-center"
        style={{ color: style.color, opacity: 0.4 }}
      >
        <GripVertical className="w-3.5 h-3.5" />
      </span>
      <span className="flex-1">{item.name}</span>
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => onDelete(item.id)}
        className="opacity-40 hover:opacity-100 transition-opacity flex-shrink-0"
      >
        {deleting
          ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
          : <X className="w-3.5 h-3.5" />}
      </button>
    </Reorder.Item>
  );
}

export default function IngredientsPage() {
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);

  // Per-category item lists for reorder state
  const [itemLists, setItemLists] = useState<Record<string, ApiItem[]>>({});
  const saveTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const [saving, setSaving] = useState<string | null>(null);

  // Add ingredient
  const [addingTo, setAddingTo] = useState<string | null>(null);
  const [newItem, setNewItem] = useState("");
  const [savingItem, setSavingItem] = useState(false);
  const itemInputRef = useRef<HTMLInputElement>(null);

  // Delete
  const [deletingItem, setDeletingItem] = useState<string | null>(null);
  const [deletingCat, setDeletingCat] = useState<string | null>(null);

  // New category form
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [newCatEmoji, setNewCatEmoji] = useState("");
  const [newCatColor, setNewCatColor] = useState(COLOR_PALETTE[0].hex);
  const [savingCat, setSavingCat] = useState(false);

  const load = useCallback(() =>
    fetch("/api/ingredients")
      .then((r) => r.json())
      .then((d: ApiCategory[]) => {
        setCategories(d);
        const lists: Record<string, ApiItem[]> = {};
        for (const cat of d) lists[cat.id] = cat.items;
        setItemLists(lists);
        setLoading(false);
      }), []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (addingTo) setTimeout(() => itemInputRef.current?.focus(), 50);
  }, [addingTo]);

  const handleReorder = (catId: string, newItems: ApiItem[]) => {
    setItemLists((prev) => ({ ...prev, [catId]: newItems }));

    // Debounce save
    clearTimeout(saveTimers.current[catId]);
    saveTimers.current[catId] = setTimeout(async () => {
      setSaving(catId);
      await fetch("/api/ingredients/items", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: newItems.map((item, i) => ({ id: item.id, order: i })),
        }),
      });
      setSaving(null);
    }, 600);
  };

  const visibleCats = categories.filter((c) => !c.hidden);

  const addItem = async (catId: string) => {
    if (!newItem.trim()) return;
    setSavingItem(true);
    await fetch("/api/ingredients/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newItem.trim(), categoryId: catId }),
    });
    setNewItem(""); setAddingTo(null); setSavingItem(false);
    load();
  };

  const deleteItem = async (id: string) => {
    setDeletingItem(id);
    await fetch(`/api/ingredients/items/${id}`, { method: "DELETE" });
    setDeletingItem(null);
    load();
  };

  const deleteCat = async (id: string) => {
    setDeletingCat(id);
    await fetch(`/api/ingredients/categories/${id}`, { method: "DELETE" });
    setDeletingCat(null); setExpanded(null);
    load();
  };

  const addCategory = async () => {
    if (!newCatName.trim() || !newCatEmoji.trim()) return;
    setSavingCat(true);
    await fetch("/api/ingredients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim(), emoji: newCatEmoji.trim(), color: newCatColor }),
    });
    setNewCatName(""); setNewCatEmoji(""); setNewCatColor(COLOR_PALETTE[0].hex);
    setShowNewCat(false); setSavingCat(false);
    load();
  };

  return (
    <div className="min-h-screen bg-[#070709] text-white">
      <div className="px-5 pt-12 pb-10 max-w-lg mx-auto">

        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <Link href="/master" className="p-2 rounded-xl" style={{ background: "rgba(255,255,255,0.06)" }}>
            <ArrowLeft className="w-4 h-4 text-white/50" />
          </Link>
          <div className="flex items-center gap-2">
            <MapleLeaf className="text-base" />
            <span className="text-xs text-white/35 uppercase tracking-[0.2em] font-medium">Canada Bar</span>
          </div>
        </div>

        <div className="flex items-end justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black tracking-tight">Ингредиенты</h1>
            <p className="text-sm text-white/30 mt-0.5">Зажмите ≡ чтобы перетащить</p>
          </div>
          <button
            onClick={() => setShowNewCat(true)}
            className="flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-sm font-bold transition-all active:scale-95"
            style={{ background: "#C8102E", boxShadow: "0 4px 20px #C8102E44" }}
          >
            <Plus className="w-4 h-4" />
            Категория
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-6 h-6 text-[#C8102E] animate-spin" />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {visibleCats.map((cat) => {
              const style = hexToStyle(cat.color);
              const isOpen = expanded === cat.id;
              const items = itemLists[cat.id] ?? cat.items;
              return (
                <div
                  key={cat.id}
                  className="rounded-2xl border overflow-hidden"
                  style={{
                    borderColor: isOpen ? style.border : "rgba(255,255,255,0.07)",
                    background: isOpen ? style.bg : "rgba(255,255,255,0.02)",
                  }}
                >
                  {/* Category header */}
                  <button
                    className="w-full flex items-center gap-3 px-4 py-3.5 text-left"
                    onClick={() => setExpanded(isOpen ? null : cat.id)}
                  >
                    <span className="text-xl">{cat.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm" style={{ color: isOpen ? style.color : "rgba(255,255,255,0.85)" }}>
                        {cat.name}
                      </div>
                      <div className="text-xs text-white/30">{items.length} ингредиентов</div>
                    </div>
                    <div className="flex items-center gap-2">
                      {saving === cat.id && <Loader2 className="w-3 h-3 animate-spin" style={{ color: style.color }} />}
                      <div className="w-2.5 h-2.5 rounded-full" style={{ background: cat.color }} />
                      {isOpen ? <ChevronUp className="w-4 h-4 text-white/30" /> : <ChevronDown className="w-4 h-4 text-white/30" />}
                    </div>
                  </button>

                  {/* Expanded content */}
                  <AnimatePresence>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="overflow-hidden"
                      >
                        <div className="px-3 pb-4 space-y-3">
                          {/* Draggable ingredient list */}
                          <Reorder.Group
                            axis="y"
                            values={items}
                            onReorder={(newItems) => handleReorder(cat.id, newItems)}
                            className="flex flex-col gap-1.5"
                          >
                            {items.map((item) => (
                              <DraggableItem
                                key={item.id}
                                item={item}
                                style={style}
                                onDelete={deleteItem}
                                deleting={deletingItem === item.id}
                              />
                            ))}
                          </Reorder.Group>

                          {/* Add ingredient */}
                          {addingTo === cat.id ? (
                            <div className="flex gap-2">
                              <input
                                ref={itemInputRef}
                                value={newItem}
                                onChange={(e) => setNewItem(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") addItem(cat.id);
                                  if (e.key === "Escape") { setAddingTo(null); setNewItem(""); }
                                }}
                                placeholder="Название ингредиента"
                                className="flex-1 rounded-xl px-3 py-2 text-sm bg-white/8 border border-white/10 text-white placeholder-white/25 focus:outline-none focus:border-white/25"
                              />
                              <button
                                onClick={() => addItem(cat.id)}
                                disabled={savingItem || !newItem.trim()}
                                className="p-2 rounded-xl disabled:opacity-40"
                                style={{ background: style.bg, border: `1px solid ${style.border}` }}
                              >
                                {savingItem
                                  ? <Loader2 className="w-4 h-4 animate-spin" style={{ color: style.color }} />
                                  : <Check className="w-4 h-4" style={{ color: style.color }} />}
                              </button>
                              <button onClick={() => { setAddingTo(null); setNewItem(""); }} className="p-2 rounded-xl" style={{ background: "rgba(255,255,255,0.05)" }}>
                                <X className="w-4 h-4 text-white/30" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                onClick={() => { setAddingTo(cat.id); setNewItem(""); }}
                                className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border"
                                style={{ background: style.bg, borderColor: style.border, color: style.color }}
                              >
                                <Plus className="w-3 h-3" />
                                Добавить
                              </button>
                              <button
                                onClick={() => deleteCat(cat.id)}
                                disabled={deletingCat === cat.id}
                                className="flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium border border-white/8 text-white/25 hover:text-red-400 hover:border-red-400/30 disabled:opacity-40"
                              >
                                {deletingCat === cat.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
                                Удалить категорию
                              </button>
                            </div>
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* New category sheet */}
      <AnimatePresence>
        {showNewCat && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowNewCat(false)}
            />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 320 }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl border-t border-x border-white/10 px-5 pt-5 pb-10"
              style={{ background: "#0f0f12" }}
            >
              <div className="w-10 h-1 rounded-full bg-white/15 mx-auto mb-5" />
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-bold text-base">Новая категория</h2>
                <button onClick={() => setShowNewCat(false)} className="p-1.5 rounded-full hover:bg-white/10">
                  <X className="w-4 h-4 text-white/40" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex gap-2">
                  <input
                    value={newCatEmoji}
                    onChange={(e) => setNewCatEmoji(e.target.value)}
                    placeholder="🍇"
                    className="w-14 text-center rounded-2xl px-2 py-3 text-xl bg-white/6 border border-white/10 focus:outline-none focus:border-white/25"
                  />
                  <input
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="Название категории"
                    className="flex-1 rounded-2xl px-4 py-3 text-sm text-white placeholder-white/25 bg-white/6 border border-white/10 focus:outline-none focus:border-white/25"
                  />
                </div>

                <div>
                  <p className="text-xs text-white/35 mb-2 font-medium uppercase tracking-wider">Цвет</p>
                  <div className="flex flex-wrap gap-2">
                    {COLOR_PALETTE.map(({ hex, label }) => (
                      <button
                        key={hex}
                        type="button"
                        title={label}
                        onClick={() => setNewCatColor(hex)}
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{
                          background: hex,
                          outline: newCatColor === hex ? "2px solid white" : "2px solid transparent",
                          outlineOffset: "2px",
                        }}
                      >
                        {newCatColor === hex && <Check className="w-3.5 h-3.5 text-black/70" />}
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <span className="text-xs text-white/30">Пример:</span>
                    <span className="rounded-full px-3 py-1 text-xs font-medium border" style={hexToStyle(newCatColor)}>
                      {newCatEmoji || "🍇"} {newCatName || "Категория"}
                    </span>
                  </div>
                </div>

                <button
                  onClick={addCategory}
                  disabled={savingCat || !newCatName.trim() || !newCatEmoji.trim()}
                  className="w-full rounded-2xl py-3.5 font-bold text-sm disabled:opacity-40"
                  style={{ background: "#C8102E" }}
                >
                  {savingCat ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : "Создать категорию"}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
