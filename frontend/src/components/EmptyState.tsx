import type { ReactNode } from "react";

export function EmptyState({ icon, message }: { icon: ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--color-line-strong)] px-4 py-8 text-center">
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-elevated)] text-[var(--color-muted)]">
        {icon}
      </div>
      <p className="mt-3 max-w-xs text-xs leading-relaxed text-[var(--color-muted)]">{message}</p>
    </div>
  );
}
