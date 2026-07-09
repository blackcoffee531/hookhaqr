export const COLOR_PALETTE = [
  { hex: "#f472b6", label: "Розовый" },
  { hex: "#fb923c", label: "Оранжевый" },
  { hex: "#4ade80", label: "Зелёный" },
  { hex: "#c084fc", label: "Фиолетовый" },
  { hex: "#fbbf24", label: "Янтарный" },
  { hex: "#facc15", label: "Жёлтый" },
  { hex: "#38bdf8", label: "Голубой" },
  { hex: "#22d3ee", label: "Циановый" },
  { hex: "#f87171", label: "Красный" },
  { hex: "#a3e635", label: "Лаймовый" },
  { hex: "#2dd4bf", label: "Бирюзовый" },
  { hex: "#a8a29e", label: "Серый" },
  { hex: "#f9a8d4", label: "Нежно-розовый" },
];

export function hexToStyle(hex: string) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return {
    bg: `rgba(${r},${g},${b},0.12)`,
    border: `rgba(${r},${g},${b},0.3)`,
    color: hex,
  };
}
