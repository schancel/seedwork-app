export function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#1E6B45" />
      <ellipse cx="32" cy="44" rx="8" ry="11" fill="#E7C56A" />
      <path d="M32 42c0-8-7-12-12-18" fill="none" stroke="#F4EFE4" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M31 34c-4-3-8-8-7-13 4 2 7 6 8 10" fill="#D7E8DC" />
      <path d="M33 32c5-5 11-7 14-12-5 2-9 7-10 12" fill="#F4EFE4" />
    </svg>
  );
}
