import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

// The temple feedback QR poster, drawn once in millimetres on an A4 design (210 x 297) and painted either on a
// canvas (preview / PNG) or straight into a PDF as vector shapes, so the QR stays sharp at any poster size.

export const POSTER_SIZES = [
  { key: 'a4', label: 'A4 - 8.3 x 11.7 in', w: 210, h: 297 },
  { key: 'small', label: 'Small - 11 x 17 in', w: 279.4, h: 431.8 },
  { key: 'medium', label: 'Medium (A3) - 11.7 x 16.5 in', w: 297.2, h: 419.1 },
  { key: 'large', label: 'Large (A2) - 16.5 x 23.4 in', w: 419.1, h: 594.4 },
  { key: 'xl', label: 'Extra Large (A1) - 23.4 x 33.1 in', w: 594.4, h: 840.7 },
  { key: 'movie', label: 'Movie Poster - 24 x 36 in', w: 609.6, h: 914.4 },
  { key: 'busstop', label: 'Bus Stop Poster - 27 x 40 in', w: 685.8, h: 1016 },
  { key: 'billboard', label: 'Billboard Poster - 40 x 60 in', w: 1016, h: 1524 },
];

const C = {
  cream: '#FAF6EE', maroon: '#6B1A22', border: '#721C24', gold: '#C8963E', goldText: '#E8C27A',
  goldSoft: '#F2D4A8', dark: '#2B0A0E', grey: '#4A4A4A', greyLight: '#6B6B6B', white: '#FFFFFF',
};

const hex = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];

// ---- painters: the same calls on a canvas (px per mm) or a jsPDF page (mm) ----
function canvasPainter(ctx, k) {
  const font = (o) => `${o.bold ? 'bold ' : ''}${(o.size * 0.3528 * k).toFixed(2)}px ${o.serif ? 'Georgia, "Times New Roman", serif' : 'Arial, Helvetica, sans-serif'}`;
  const path = (x, y, w, h, r) => { ctx.beginPath(); if (r) ctx.roundRect(x * k, y * k, w * k, h * k, r * k); else ctx.rect(x * k, y * k, w * k, h * k); };
  return {
    rect(x, y, w, h, o = {}) {
      path(x, y, w, h, o.r);
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = (o.lw || 0.3) * k; ctx.stroke(); }
    },
    modules(list, color) { ctx.fillStyle = color; for (const [x, y, w, h] of list) ctx.fillRect(x * k, y * k, w * k + 0.6, h * k + 0.6); },
    circle(x, y, r, o = {}) {
      ctx.beginPath(); ctx.arc(x * k, y * k, r * k, 0, Math.PI * 2);
      if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
      if (o.stroke) { ctx.strokeStyle = o.stroke; ctx.lineWidth = (o.lw || 0.3) * k; ctx.stroke(); }
    },
    line(x1, y1, x2, y2, color, lw) { ctx.beginPath(); ctx.moveTo(x1 * k, y1 * k); ctx.lineTo(x2 * k, y2 * k); ctx.strokeStyle = color; ctx.lineWidth = lw * k; ctx.stroke(); },
    text(str, x, y, o) {
      ctx.font = font(o); ctx.fillStyle = o.color; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (o.spacing && 'letterSpacing' in ctx) ctx.letterSpacing = `${o.spacing * k}px`;
      ctx.fillText(str, x * k, y * k);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    },
    width(str, o) { ctx.font = font(o); return ctx.measureText(str).width / k + (o.spacing || 0) * str.length; },
    image(img, x, y, w, h) { ctx.drawImage(img.el, x * k, y * k, w * k, h * k); },
  };
}

function pdfPainter(pdf) {
  const setFont = (o) => { pdf.setFont(o.serif ? 'times' : 'helvetica', o.bold ? 'bold' : 'normal'); pdf.setFontSize(o.size); };
  const style = (o) => (o.fill && o.stroke ? 'FD' : o.fill ? 'F' : 'S');
  const colors = (o) => { if (o.fill) pdf.setFillColor(...hex(o.fill)); if (o.stroke) { pdf.setDrawColor(...hex(o.stroke)); pdf.setLineWidth(o.lw || 0.3); } };
  return {
    rect(x, y, w, h, o = {}) { colors(o); if (o.r) pdf.roundedRect(x, y, w, h, o.r, o.r, style(o)); else pdf.rect(x, y, w, h, style(o)); },
    modules(list, color) {
      // one filled shape for the whole code: no hairline seams between the squares in any viewer / printer
      pdf.setFillColor(...hex(color));
      for (const [x, y, w, h] of list) pdf.rect(x, y, w, h, null);
      pdf.fill();
    },
    circle(x, y, r, o = {}) { colors(o); pdf.circle(x, y, r, style(o)); },
    line(x1, y1, x2, y2, color, lw) { pdf.setDrawColor(...hex(color)); pdf.setLineWidth(lw); pdf.line(x1, y1, x2, y2); },
    text(str, x, y, o) { setFont(o); pdf.setTextColor(...hex(o.color)); pdf.text(str, x, y, { align: 'center', charSpace: o.spacing || 0 }); },
    width(str, o) { setFont(o); return pdf.getTextWidth(str) + (o.spacing || 0) * str.length; },
    image(img, x, y, w, h) { pdf.addImage(img.data, img.format, x, y, w, h, undefined, 'FAST'); },
  };
}

// A painter that maps the A4 design (210 x 297 mm) onto a page of w x h mm: scaled to fit, centred.
function fitted(p, s, ox, oy) {
  const X = (v) => ox + v * s;
  const Y = (v) => oy + v * s;
  const fo = (o) => ({ ...o, size: o.size * s, spacing: (o.spacing || 0) * s });
  return {
    rect: (x, y, w, h, o = {}) => p.rect(X(x), Y(y), w * s, h * s, { ...o, r: o.r && o.r * s, lw: (o.lw || 0.3) * s }),
    modules: (list, color) => p.modules(list.map(([x, y, w, h]) => [X(x), Y(y), w * s, h * s]), color),
    circle: (x, y, r, o = {}) => p.circle(X(x), Y(y), r * s, { ...o, lw: (o.lw || 0.3) * s }),
    line: (x1, y1, x2, y2, color, lw) => p.line(X(x1), Y(y1), X(x2), Y(y2), color, lw * s),
    text: (str, x, y, o) => p.text(str, X(x), Y(y), fo(o)),
    width: (str, o) => p.width(str, fo(o)) / s,
    image: (img, x, y, w, h) => p.image(img, X(x), Y(y), w * s, h * s),
  };
}

const wrap = (p, text, maxW, o) => {
  const lines = [];
  let line = '';
  for (const word of String(text || '').split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && p.width(next, o) > maxW) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
};

// QR modules as rectangles (one per horizontal run of dark squares).
function qrRuns(payload, x0, y0, size) {
  const qr = QRCode.create(payload, { errorCorrectionLevel: 'H' });
  const n = qr.modules.size;
  const m = size / n;
  const out = [];
  for (let r = 0; r < n; r += 1) {
    let c = 0;
    while (c < n) {
      if (!qr.modules.get(r, c)) { c += 1; continue; }
      const start = c;
      while (c < n && qr.modules.get(r, c)) c += 1;
      out.push([x0 + start * m, y0 + r * m, (c - start) * m, m]);
    }
  }
  return out;
}

// Paints the whole poster (page w x h mm) with painter p. assets: { badge, banner } prepared images or null.
function paintPoster(raw, w, h, temple, payload, url, assets) {
  // background and borders follow the real page; the content is the A4 design scaled to fit
  const s = Math.min(w / 210, h / 297);
  raw.rect(0, 0, w, h, { fill: C.cream });
  const b1 = 4 * s;
  raw.rect(b1, b1, w - 2 * b1, h - 2 * b1, { stroke: C.border, lw: 1.3 * s });
  const b2 = 6.6 * s;
  raw.rect(b2, b2, w - 2 * b2, h - 2 * b2, { stroke: C.gold, lw: 0.3 * s });
  const p = fitted(raw, s, (w - 210 * s) / 2, (h - 297 * s) / 2);

  // header
  p.rect(10.2, 10.2, 189.6, 54.8, { fill: C.maroon, r: 3 });
  p.rect(12.4, 12.4, 185.2, 50.4, { stroke: C.gold, lw: 0.35, r: 2.2 });
  p.text('GOVERNMENT OF TELANGANA', 105, 19.4, { size: 10.5, bold: true, color: C.goldText, spacing: 0.25 });
  p.line(27.8, 21.9, 64.4, 21.9, C.gold, 0.35);
  p.line(145.6, 21.9, 182.2, 21.9, C.gold, 0.35);
  p.circle(105, 21.9, 1.4, { fill: C.gold });
  const nameFont = { size: 22, bold: true, serif: true, color: C.white };
  let nameLines = wrap(p, String(temple.name || '').toUpperCase(), 176, nameFont);
  if (nameLines.length > 2) { nameFont.size = 17; nameLines = wrap(p, String(temple.name || '').toUpperCase(), 176, nameFont).slice(0, 3); }
  const lh = nameFont.size * 0.3528 * 1.18;
  let ny = (nameLines.length === 1 ? 38.5 : 34.6) - (nameLines.length > 2 ? lh / 2 : 0);
  for (const line of nameLines) { p.text(line, 105, ny, nameFont); ny += lh; }
  if (temple.location) {
    const loc = String(temple.location).replace(/,\s*$/, '').split(',').map((v) => v.trim()).filter(Boolean).join('  •  ').toUpperCase();
    p.text(loc, 105, 57.2, { size: 10.5, color: C.goldSoft, spacing: 0.15 });
  }

  p.text('YOUR FEEDBACK MATTERS', 105, 77.6, { size: 15, bold: true, color: C.border, spacing: 0.2 });
  p.text('Help us improve temple services', 105, 83, { size: 10, color: C.grey });

  // bottom: thank-you line, optional advertisement banner, instructions; the QR takes the rest
  p.line(8.4, 279, 201.6, 279, C.gold, 1.1);
  p.text('THANK YOU FOR HELPING US SERVE YOU BETTER', 105, 285.6, { size: 8, bold: true, color: C.border, spacing: 0.15 });
  let bottom = 275;
  if (assets.banner) {
    const bw = Math.min(180, 40 * assets.banner.ratio);
    const bh = bw / assets.banner.ratio;
    p.image(assets.banner, 105 - bw / 2, bottom - bh, bw, bh);
    bottom -= bh + 4;
  } else bottom = 272;
  p.text(url, 105, bottom, { size: 7, color: C.greyLight });
  const ins = bottom - (assets.banner ? 7 : 13.5);
  p.text('your feedback, suggestions or complaints.', 105, ins, { size: 9.5, color: C.grey });
  p.text('Scan the QR code with your phone camera to share', 105, ins - 4.6, { size: 9.5, color: C.grey });
  p.text('SCAN TO GIVE YOUR FEEDBACK', 105, ins - 11.6, { size: 16, bold: true, color: C.border, spacing: 0.15 });

  const frameTop = 86.6;
  const frame = Math.min(147, ins - 11.6 - 9 - frameTop);
  const fx = 105 - frame / 2;
  p.rect(fx, frameTop, frame, frame, { fill: C.white, stroke: C.gold, lw: 1.3, r: 5 });
  p.rect(fx + 2.6, frameTop + 2.6, frame - 5.2, frame - 5.2, { stroke: C.border, lw: 0.35, r: 3.4 });
  const q = frame - 2 * 11.5;
  p.modules(qrRuns(payload, 105 - q / 2, frameTop + 11.5, q), C.dark);
  if (assets.badge) {
    const d = q * 0.24;
    p.image(assets.badge, 105 - d / 2, frameTop + 11.5 + q / 2 - d / 2, d, d);
  }
}

// ---- images ----
const toImage = (src) => new Promise((resolve) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => resolve(null);
  img.src = src;
});

async function fetchImage(url) {
  try {
    const res = await fetch(url, { mode: 'cors', cache: 'no-store' });
    if (!res.ok) return null;
    const blob = await res.blob();
    const data = await new Promise((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = () => r(null); fr.readAsDataURL(blob); });
    const el = data && await toImage(data);
    return el ? { el, data, format: blob.type.includes('png') ? 'PNG' : 'JPEG', ratio: el.width / el.height } : null;
  } catch {
    return null;
  }
}

// Round logo badge (white disc, maroon ring) for the centre of the QR.
async function makeBadge(logo) {
  if (!logo) return null;
  const n = 600;
  const cv = document.createElement('canvas');
  cv.width = n; cv.height = n;
  const ctx = cv.getContext('2d');
  ctx.beginPath(); ctx.arc(n / 2, n / 2, n / 2 - 12, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
  ctx.lineWidth = 22; ctx.strokeStyle = C.border; ctx.stroke();
  const inner = n * 0.8;
  const sc = Math.min(inner / logo.el.width, inner / logo.el.height);
  ctx.save(); ctx.beginPath(); ctx.arc(n / 2, n / 2, inner / 2, 0, Math.PI * 2); ctx.clip();
  ctx.drawImage(logo.el, n / 2 - (logo.el.width * sc) / 2, n / 2 - (logo.el.height * sc) / 2, logo.el.width * sc, logo.el.height * sc);
  ctx.restore();
  const data = cv.toDataURL('image/png');
  return { el: await toImage(data), data, format: 'PNG', ratio: 1 };
}

export async function posterAssets(temple, api) {
  const [logo, banner] = await Promise.all([
    temple.logo_path ? fetchImage(`${api}/files/${temple.logo_path}`) : null,
    temple.ad_banner_path ? fetchImage(`${api}/files/${temple.ad_banner_path}`) : null,
  ]);
  return { badge: await makeBadge(logo), banner };
}

/** A4 poster as a PNG data URL (preview and PNG download). */
export function posterPng(temple, payload, url, assets, pxPerMm = 6) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(210 * pxPerMm); cv.height = Math.round(297 * pxPerMm);
  paintPoster(canvasPainter(cv.getContext('2d'), pxPerMm), 210, 297, temple, payload, url, assets);
  return cv.toDataURL('image/png');
}

/** Poster PDF for one of POSTER_SIZES (vector QR and text). */
export function posterPdf(temple, payload, url, assets, sizeKey) {
  const size = POSTER_SIZES.find((x) => x.key === sizeKey) || POSTER_SIZES[0];
  const pdf = new jsPDF({ unit: 'mm', format: [size.w, size.h], orientation: 'portrait', compress: true });
  pdf.setProperties({ title: `Feedback QR - ${temple.name}` });
  paintPoster(pdfPainter(pdf), size.w, size.h, temple, payload, url, assets);
  return { pdf, size };
}
