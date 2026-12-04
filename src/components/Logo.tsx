// Logo « Le mot » (docs/logo/acro.svg) : tuile de la marque, dessin dans la couleur du texte sur la marque.
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" focusable="false">
      <rect width="64" height="64" rx="14" fill="var(--primary)" />
      <g transform="translate(32 34) scale(0.9) translate(-32.5 -34)" fill="none" stroke="var(--primary-foreground)" strokeWidth="5" strokeLinecap="round">
        <circle cx="13.5" cy="36" r="5.5" />
        <path d="M19 30.5V41.5" />
        <path d="M33.9 32.1A5.5 5.5 0 1 0 33.9 39.9" />
        <path d="M40 41.5V30.5M40 36A5.5 5.5 0 0 1 45.5 30.5" />
        <circle cx="51.5" cy="24.5" r="5.5" />
      </g>
    </svg>
  );
}
