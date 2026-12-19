type Props = {
  name: string;
  size?: "sm" | "md" | "lg";
};

const sizes = {
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Avatar({ name, size = "md" }: Props) {
  return (
    <div
      className={`inline-flex items-center justify-center rounded-full bg-[var(--color-accent-soft)] font-semibold text-[var(--color-accent)] ${sizes[size]}`}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  );
}
