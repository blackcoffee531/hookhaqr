// Renders the 🍁 emoji. Use text-* Tailwind classes to control size.
export default function MapleLeaf({
  className = "",
  opacity = 1,
}: {
  className?: string;
  opacity?: number;
}) {
  return (
    <span
      className={className}
      style={{ opacity, lineHeight: 1 }}
      role="img"
      aria-label="maple leaf"
    >
      🍁
    </span>
  );
}
