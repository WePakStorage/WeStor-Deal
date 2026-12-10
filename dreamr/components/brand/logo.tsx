export function LogoMark({ size = 28 }: { size?: number }) {
  // A crescent (rest) cradling a rising spark (effort): Recover + Train, growing upward.
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" fill="#8B5CF6" />
      <path d="M20.5 7.5a9 9 0 1 0 4 12.2A7 7 0 0 1 20.5 7.5Z" fill="#0B0D12" />
      <circle cx="21.5" cy="11" r="2.6" fill="#C8FF40" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span className="display text-lg font-semibold tracking-tight">Dreamr</span>
    </span>
  );
}
