/**
 * Small flat illustrations for the hero phone UI. They replace emoji there:
 * the first use of each emoji glyph triggers a system font-fallback lookup
 * during the first layout (measured ≈30% of first-layout time).
 */
type P = { className?: string };

export function CupcakeIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M5.2 12.5h13.6l-1.9 8.2a1 1 0 0 1-1 .8H8.1a1 1 0 0 1-1-.8z" fill="#EEA45C" />
      <path d="M8.6 12.5l1 9M12 12.5v9M15.4 12.5l-1 9" stroke="#D3843B" strokeWidth="1" />
      <ellipse cx="12" cy="11.4" rx="7.4" ry="3.3" fill="#F49CC0" />
      <ellipse cx="12" cy="8.4" rx="5.2" ry="2.9" fill="#F8B6D2" />
      <circle cx="12" cy="4.9" r="1.7" fill="#E63946" />
      <path d="M12.6 3.4c.6-.9 1.3-1.3 2.2-1.4" stroke="#2A9D8F" strokeWidth="0.9" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function CakeIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <ellipse cx="12" cy="20.2" rx="9.5" ry="1.8" fill="#D9DEE6" />
      <rect x="4" y="10" width="16" height="10" rx="2" fill="#F3C99A" />
      <rect x="4" y="14.2" width="16" height="2" fill="#E57373" />
      <path d="M4 11.2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v.6c-1 .9-1.8.9-2.7 0-.9.9-1.8.9-2.7 0-.9.9-1.8.9-2.6 0-.9.9-1.8.9-2.7 0-.9.9-1.8.9-2.6 0-.6.6-1.1.8-1.7.5z" fill="#FFFFFF" />
      <rect x="11.2" y="4.2" width="1.6" height="5" rx="0.6" fill="#64B5F6" />
      <ellipse cx="12" cy="3.1" rx="1.1" ry="1.5" fill="#F5B700" />
    </svg>
  );
}

export function ChocolateIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="5" y="3" width="14" height="18" rx="2" fill="#7B4A2D" />
      <path d="M5 9h14M5 15h14M12 3v18" stroke="#5B331C" strokeWidth="1.2" />
      <path d="M11 21H7a2 2 0 0 1-2-2v-6.5l7.5 8.5z" fill="#C6CCD5" />
      <path d="M5 12.5l7.5 8.5H9" fill="#AEB5C0" />
    </svg>
  );
}

export function ScooterIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="3" y="7" width="7" height="6" rx="1" fill="#F5B700" />
      <path d="M4 14h9.5l2.5-6h2" stroke="#2A9D8F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="6" cy="17.5" r="2.5" fill="#0B0D12" />
      <circle cx="18" cy="17.5" r="2.5" fill="#0B0D12" />
      <circle cx="6" cy="17.5" r="1" fill="#D9DEE6" />
      <circle cx="18" cy="17.5" r="1" fill="#D9DEE6" />
    </svg>
  );
}

export function NoteIcon({ className = "size-6" }: P) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <rect x="4" y="3" width="13" height="18" rx="2" fill="#FFF0C2" />
      <path d="M7 8h7M7 11.5h7M7 15h4" stroke="#C9A85B" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M14.5 19.5l.6-3.1 5-5 2.5 2.5-5 5z" fill="#E63946" />
      <path d="M14.5 19.5l.6-3.1 1.9 1.9z" fill="#F3C99A" />
    </svg>
  );
}
