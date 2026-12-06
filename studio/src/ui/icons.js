// Our own SVG icons (trusted markup). Journey icons match the design canvas.

const stroke = (size, body, extra = "") =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;

const JOURNEY_PATHS = {
  "change-it": '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  "hear-it": '<path d="M3 12h2l2-6 3 12 3-9 2 6 2-3h4"/>',
  "catch-it": '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="1"/>',
  "explore-it": '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
  "build-it": '<rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/><rect x="8" y="3" width="8" height="8" rx="1"/>',
};

export function journeyIcon(id, size = 22) {
  return stroke(size, JOURNEY_PATHS[id] || JOURNEY_PATHS["change-it"]);
}

export const plusIcon = (size = 56) => stroke(size, '<path d="M12 5v14M5 12h14"/>');

// Rail and top bar icons, in the same 24 x 24, stroke-2, round-cap style.
const NAV_PATHS = {
  spark: '<path d="M12 3l1.9 5.6L19.5 10.5l-5.6 1.9L12 18l-1.9-5.6L4.5 10.5l5.6-1.9z"/><path d="M19 17v4M17 19h4"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 3v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 21v-5h-5"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/>',
  pencil: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/><path d="M14.5 5.5l3 3"/>',
  share: '<path d="M12 15V3"/><path d="M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/>',
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
  hash: '<path d="M9 3L7 21M17 3l-2 18M4 8.5h17M3 15.5h17"/>',
  text: '<path d="M2 19L7 5l5 14M3.8 14h6.4"/><path d="M15 12.5a3 3 0 0 1 6 0V19M21 16.5c0 1.5-1.3 2.5-3 2.5s-3-.9-3-2.3 1.4-2.2 3-2.2h3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  more: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  back: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21a2 2 0 0 1 2-2h13"/>',
};

// A simple folded paper plane, for the primary CTA.
export function planeIcon(size = 24) {
  return stroke(size, '<path d="M21.5 2.5L10.5 13.5"/><path d="M21.5 2.5l-7 19-4-8-8-4z"/>', 'class="cta__plane"');
}

export function navIcon(name, size = 22) {
  return stroke(size, NAV_PATHS[name] || NAV_PATHS.spark);
}

export function logo(size = 44) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 40 40"><path d="M6 22a14 14 0 0 1 28 0z" fill="#FF7A1A"/><path d="M6 22a14 14 0 0 0 28 0z" fill="#2F6FED"/><path d="M32 3l1.8 4.2L38 9l-4.2 1.8L32 15l-1.8-4.2L26 9l4.2-1.8z" fill="#FFD23F"/></svg>`;
}

export function friendlyFace() {
  return `<svg aria-hidden="true" width="140" height="120" viewBox="0 0 140 120"><path d="M20 76a50 50 0 0 1 100 0z" fill="#FF7A1A"/><path d="M20 76a50 50 0 0 0 100 0z" fill="#2F6FED"/><circle cx="54" cy="64" r="6" fill="#1B2A4A"/><circle cx="86" cy="64" r="6" fill="#1B2A4A"/><path d="M58 92q12-8 24 0" stroke="#FFF6EA" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M118 8l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFD23F"/></svg>`;
}

// Skeuomorphic Spark-Plug parts, drawn like the design's control strip.
let uid = 0;
export function knobSVG() {
  const id = `kn${++uid}`;
  const ticks = [];
  for (let i = 0; i <= 10; i++) {
    const a = ((-135 + i * 27) * Math.PI) / 180;
    const x1 = (Math.sin(a) * 25).toFixed(1), y1 = (-Math.cos(a) * 25).toFixed(1);
    const x2 = (Math.sin(a) * 29).toFixed(1), y2 = (-Math.cos(a) * 29).toFixed(1);
    ticks.push(`<line class="tick" data-i="${i}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#E3D3C3" stroke-width="2.5" stroke-linecap="round"/>`);
  }
  return `<svg aria-hidden="true" width="64" height="64" viewBox="-31 -31 62 62"><defs><radialGradient id="${id}" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.55" stop-color="#F1EAE2"/><stop offset="1" stop-color="#BDB1A4"/></radialGradient></defs>${ticks.join("")}<circle cx="0" cy="1.5" r="21.5" fill="#0F1A30"/><circle r="21" fill="#1B2A4A"/><circle r="19.5" fill="none" stroke="#33415C" stroke-width="3" stroke-dasharray="2.4 2.2"/><circle r="14.5" fill="url(#${id})"/><g class="needle"><line x1="0" y1="-5" x2="0" y2="-12.5" stroke="#1B2A4A" stroke-width="3.5" stroke-linecap="round"/></g></svg>`;
}

export function stickSVG() {
  const id = `js${++uid}`;
  return `<svg aria-hidden="true" width="72" height="60" viewBox="0 0 76 64"><defs><radialGradient id="${id}b" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#A9C4FF"/><stop offset="0.45" stop-color="#2F6FED"/><stop offset="1" stop-color="#1B3F99"/></radialGradient><linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#8A97B0"/><stop offset="0.5" stop-color="#EEF1F6"/><stop offset="1" stop-color="#8A97B0"/></linearGradient></defs><rect x="4" y="44" width="68" height="16" rx="8" fill="#1B2A4A"/><ellipse cx="38" cy="46" rx="32" ry="8" fill="#4A5874"/><ellipse cx="38" cy="46" rx="13" ry="4" fill="#1B2A4A"/><g class="stick-top"><rect x="35" y="22" width="6" height="25" rx="2" fill="url(#${id}s)"/><circle cx="38" cy="18" r="15" fill="url(#${id}b)"/><ellipse cx="32.5" cy="11.5" rx="5" ry="3" fill="#FFFFFF" opacity="0.75"/></g></svg>`;
}

export function capSVG(fill) {
  return `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="13" r="11" fill="#1B2A4A"/><circle cx="12" cy="11.5" r="8" fill="${fill}" stroke="#1B2A4A" stroke-opacity="0.3" stroke-width="1.5"/><ellipse cx="9.5" cy="8.5" rx="3" ry="1.8" fill="#FFFFFF" opacity="0.75"/></svg>`;
}
