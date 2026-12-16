const PATHS = {
  package: (<><path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z" /><path d="m3 7.5 9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.5" /></>),
  wallet: (<><path d="M20 8V6a2 2 0 0 0-2-2L5 6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h15" /><path d="M5 8h15a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1M21 12h-5a2 2 0 0 0 0 4h5" /><path d="M16 14h.01" /></>),
  home: (<><path d="M3 11l9-8 9 8" /><path d="M5 9.5V20h14V9.5" /><path d="M10 20v-6h4v6" /></>),
  chart: (<><path d="M4 20V11" /><path d="M10 20V4" /><path d="M16 20v-6" /><path d="M22 20H2" /></>),
  cart: (<><circle cx="9" cy="20" r="1.3" /><circle cx="18" cy="20" r="1.3" /><path d="M2 3h2.5l2.4 11.2a2 2 0 0 0 2 1.6h8.6a2 2 0 0 0 2-1.6L21 7H5.4" /></>),
  pill: (<><path d="M10.5 20.5a5 5 0 0 1-7-7l10-10a5 5 0 0 1 7 7z" /><path d="M8.5 8.5l7 7" /></>),
  users: (<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20v-1.5A4.5 4.5 0 0 1 7 14h4a4.5 4.5 0 0 1 4.5 4.5V20" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8" /><path d="M21.5 20v-1.5a4.5 4.5 0 0 0-3-4.2" /></>),
  eye: (<><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /></>),
  logout: (<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></>),
  menu: (<><path d="M3 6h18" /><path d="M3 12h18" /><path d="M3 18h18" /></>),
  chevron: (<path d="M9 18l6-6-6-6" />),
  up: (<path d="M7 14l5-5 5 5" />),
  down: (<path d="M7 10l5 5 5-5" />),
  plus: (<><path d="M12 5v14" /><path d="M5 12h14" /></>),
  check: (<path d="M5 12.5l4.5 4.5L19 7.5" />),
  alert: (<><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5" /><path d="M12 16.2v.1" /></>),
  search: (<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></>),
  x: (<><path d="M18 6L6 18" /><path d="M6 6l12 12" /></>),
  left: (<path d="M15 18l-6-6 6-6" />),
  grid: (<><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>),
  list: (<><path d="M8 6h13" /><path d="M8 12h13" /><path d="M8 18h13" /><path d="M3.5 6h.01" /><path d="M3.5 12h.01" /><path d="M3.5 18h.01" /></>),
};

export default function Icon({ name, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
