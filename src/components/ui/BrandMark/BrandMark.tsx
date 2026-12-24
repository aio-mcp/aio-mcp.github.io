/** Decorative AIO-MCP constellation mark used in the header and footer. */
export function BrandMark({ className }: { readonly className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="12" fill="#10211e" />
      <path
        d="M20 10 10.5 28M20 10l9.5 18M12.2 24.8h15.6"
        fill="none"
        stroke="#f6f4ed"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      />
      <circle cx="20" cy="10" r="4.2" fill="#f3b64b" />
      <circle cx="10.5" cy="28" r="4.2" fill="#1fb89c" />
      <circle cx="29.5" cy="28" r="4.2" fill="#ef6a4b" />
      <circle cx="20" cy="21" r="2.4" fill="#f6f4ed" />
    </svg>
  );
}
