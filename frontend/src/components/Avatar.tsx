type Props = {
  name: string;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
};

const sizes = {
  xs: "h-7 w-7 text-[11px]",
  sm: "h-8 w-8 text-xs",
  md: "h-10 w-10 text-sm",
  lg: "h-14 w-14 text-lg",
};

const tones = [
  "bg-indigo-500/15 text-indigo-400 ring-indigo-500/25 light-tone-indigo",
  "bg-emerald-500/15 text-emerald-500 ring-emerald-500/25",
  "bg-amber-500/15 text-amber-500 ring-amber-500/25",
  "bg-rose-500/15 text-rose-500 ring-rose-500/25",
  "bg-cyan-500/15 text-cyan-500 ring-cyan-500/25",
  "bg-violet-500/15 text-violet-500 ring-violet-500/25",
];

function toneFor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return tones[Math.abs(hash) % tones.length];
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function Avatar({ name, size = "md", className = "" }: Props) {
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight ring-1 ring-inset select-none ${sizes[size]} ${toneFor(name)} ${className}`}
      aria-hidden="true"
    >
      {initials(name)}
    </div>
  );
}
