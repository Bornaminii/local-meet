export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        width="32"
        height="32"
        rx="9"
        className="fill-[var(--color-primary)]"
      />
      <rect
        x="6.5"
        y="9.5"
        width="12.5"
        height="13"
        rx="3.2"
        className="fill-[var(--color-primary-ink)]"
      />
      <path
        d="M20.8 13.4L26.1 10.1C26.77 9.68 27.65 10.16 27.65 10.95V21.05C27.65 21.84 26.77 22.32 26.1 21.9L20.8 18.6V13.4Z"
        className="fill-[var(--color-accent)]"
      />
    </svg>
  );
}
