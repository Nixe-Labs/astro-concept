// Small line icons (24px grid, currentColor). Decorative: callers label the control, not the icon.
type P = { size?: number; className?: string };
const svg = (size = 18, className?: string) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6,
  strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true, className,
});

export const ArrowUpRight = ({ size = 14, className }: P) => (
  <svg {...svg(size, className)}><path d="M7 17 17 7M8 7h9v9" /></svg>
);
export const ArrowRight = ({ size = 16, className }: P) => (
  <svg {...svg(size, className)}><path d="M4 12h16M14 6l6 6-6 6" /></svg>
);
export const Play = ({ size = 18, className }: P) => (
  <svg {...svg(size, className)} fill="currentColor" stroke="none"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.4-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5Z" /></svg>
);
export const Instagram = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></svg>
);
export const Facebook = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}><path d="M15 3.5h-2.2A3.8 3.8 0 0 0 9 7.3V10H6.5v3.4H9V21h3.4v-7.6H15l.6-3.4h-3.2V7.7c0-.6.4-1 1-1H15z" /></svg>
);
export const TikTok = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}><path d="M14 3v11.5a3.5 3.5 0 1 1-3-3.46M14 3c.4 2.6 2.3 4.4 5 4.6" /></svg>
);
export const Mail = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6 8-6" /></svg>
);
export const Phone = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}><path d="M5 4h3.5l1.6 4-2.1 1.3a11 11 0 0 0 6.7 6.7l1.3-2.1 4 1.6V19a2 2 0 0 1-2.2 2A17 17 0 0 1 3 6.2 2 2 0 0 1 5 4Z" /></svg>
);
export const Pin = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
export const Close = ({ size = 20, className }: P) => (
  <svg {...svg(size, className)}><path d="M6 6l12 12M18 6 6 18" /></svg>
);
export const Star = ({ size = 14 }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden fill="currentColor"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" /></svg>
);
export const GoogleG = ({ size = 20 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);
