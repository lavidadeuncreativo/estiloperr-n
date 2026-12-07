export function Paw({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} fill="currentColor">
      {title ? <title>{title}</title> : null}
      <ellipse cx="13" cy="25" rx="6.2" ry="8" transform="rotate(-18 13 25)" />
      <ellipse cx="24.5" cy="13" rx="6.4" ry="8.6" transform="rotate(-6 24.5 13)" />
      <ellipse cx="39.5" cy="13" rx="6.4" ry="8.6" transform="rotate(6 39.5 13)" />
      <ellipse cx="51" cy="25" rx="6.2" ry="8" transform="rotate(18 51 25)" />
      <path d="M32 30c-8.5 0-17 9.6-17 17.4 0 6.2 4.8 9.6 10.4 9.6 2.9 0 4.6-1.3 6.6-1.3s3.7 1.3 6.6 1.3c5.6 0 10.4-3.4 10.4-9.6C49 39.6 40.5 30 32 30Z" />
    </svg>
  );
}
