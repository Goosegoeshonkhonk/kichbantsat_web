export const presets = [
  { id: "barlow", label: "Barlow Condensed", family: '"Barlow Condensed", sans-serif' },
  { id: "be", label: "Be Vietnam Pro", family: '"Be Vietnam Pro", sans-serif' },
  { id: "system", label: "Hệ thống", family: 'system-ui, sans-serif' },
  { id: "arial", label: "Arial", family: 'Arial, "Helvetica Neue", sans-serif' },
  { id: "georgia", label: "Georgia", family: 'Georgia, "Times New Roman", serif' },
  { id: "mono", label: "JetBrains Mono", family: '"JetBrains Mono Variable", monospace' },
];
export const defaults = { heading: "barlow", body: "be" };
export const maxBytes = 768 * 1024;
export const validFontId = (id: string) => /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(id);
export type FontPair = typeof defaults;

export function family(id: string) {
  return presets.find(p => p.id === id)?.family ??
    (validFontId(id) ? '"KBS-' + id + '", "Be Vietnam Pro", sans-serif' : presets[1].family);
}

// CSS only interpolates validated UUIDs and constant values, never uploaded names.
export function faceRules(ids: string[]) {
  return Array.from(new Set(ids.filter(validFontId))).map(id =>
    '@font-face{font-family:"KBS-' + id + '";src:url("/api/fonts/' + id + '");font-display:swap}'
  ).join("");
}

export function guestFontCSS({ heading, body }: FontPair) {
  const customHeading = heading !== defaults.heading;
  const customBody = body !== defaults.body;
  if (!customHeading && !customBody) return "";
  return faceRules([heading, body]) +
    '.surface-night{--font-body:' + family(body) + ';--font-mono:var(--font-body);--font-display:' + family(heading) + ';font-family:var(--font-body)}' +
    (customHeading ? '.surface-night .guestContent :is(h1,h2,h3,h4,.heroTitle strong){font-family:var(--font-display)!important;line-height:1.15}' : '') +
    '.surface-night>header,.surface-night>footer{--font-display:"Barlow Condensed",sans-serif}' +
    '@media(max-width:890px){.surface-night .letter h1{padding-right:40px}}';
}

export function validateFont(bytes: Uint8Array) {
  if (bytes.length < 48 || bytes.length > maxBytes) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = view.getUint32(0);
  if (magic === 0x774f4632 || magic === 0x774f4646) {
    const woff2 = magic === 0x774f4632;
    const flavor = view.getUint32(4);
    const size = view.getUint32(16);
    if (![0x10000, 0x4f54544f].includes(flavor) || view.getUint32(8) !== bytes.length ||
      !view.getUint16(12) || view.getUint16(14) || !size || size > 8 * 1024 * 1024) return null;
    if (woff2 && (view.getUint32(20) === 0 || view.getUint32(20) > bytes.length - 48)) return null;
    if (woff2) return "woff2";
  } else if (magic !== 0x10000 && magic !== 0x4f54544f) return null;
  const woff = magic === 0x774f4646;
  const entries = view.getUint16(woff ? 12 : 4);
  const start = woff ? 44 : 12;
  const stride = woff ? 20 : 16;
  if (start + entries * stride > bytes.length) return null;
  const tags = new Set<number>();
  for (let i = 0; i < entries; i++) {
    const at = start + i * stride;
    tags.add(view.getUint32(at));
    const offset = view.getUint32(at + (woff ? 4 : 8));
    const length = view.getUint32(at + (woff ? 8 : 12));
    if (offset + length > bytes.length) return null;
  }
  if (!tags.has(0x636d6170) || !tags.has(0x68656164)) return null; // cmap and head
  return woff ? "woff" : magic === 0x10000 ? "ttf" : "otf";
}
