export function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="18" fill="#146C38" />
      <ellipse cx="32" cy="44" rx="7" ry="10" fill="#F3D48A" />
      <path d="M32 40c0-8-8-12-12-18 6 2 10 8 12 14 2-8 8-14 14-16-2 8-8 12-14 16z" fill="#E7F6EC" />
    </svg>
  );
}
