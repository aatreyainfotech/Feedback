import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { Copy, Download, FileDown, ImagePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import api, { API } from '../utils/api';
import { POSTER_SIZES, posterAssets, posterPdf, posterPng } from '../utils/posterDraw';

// Fixed so a QR made from the tablet app or a dev machine still points at the public site.
const PUBLIC_SITE_URL = process.env.REACT_APP_PUBLIC_SITE_URL || 'https://fb.aatreya.org';
const MAROON = '#721C24';

export const templeFeedbackUrl = (temple) => `${PUBLIC_SITE_URL}/feedback/${String(temple.id).toLowerCase()}`;

// What the QR code itself holds: the same page as a short link in capitals (HTTPS://FB.AATREYA.ORG/F/<32 hex>).
// Capitals + digits use the QR 'alphanumeric' mode, so the code has far fewer, bigger squares and any phone
// camera reads it quickly - even from a distance or a small print. Old printed codes (/feedback/<id>) still work.
/** Short link to type or share: https://fb.aatreya.org/t/<first 8 characters of the temple id>. */
export const templeShortLink = (temple) => `${PUBLIC_SITE_URL}/t/${String(temple.id).replace(/-/g, '').slice(0, 8).toLowerCase()}`;
export const templeQrPayload = (temple) => `${PUBLIC_SITE_URL}/F/${String(temple.id).replace(/-/g, '')}`.toUpperCase();

// QR codes are made and downloaded only by the Super Admin.
export const isSuperAdminUser = () => {
  try {
    return JSON.parse(localStorage.getItem('user') || 'null')?.role === 'superadmin';
  } catch {
    return false;
  }
};

// The logo is fetched fresh (not from the browser cache): the Temples page shows the same file without CORS,
// and that cached copy would block drawing it on the canvas. A blob URL keeps the PNG downloadable.
const loadLogo = async (temple) => {
  if (!temple?.logo_path) return null;
  try {
    const res = await fetch(`${API}/files/${temple.logo_path}`, { mode: 'cors', cache: 'no-store' });
    if (!res.ok) return null;
    const blobUrl = URL.createObjectURL(await res.blob());
    return await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(blobUrl); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(blobUrl); resolve(null); }; // no logo: plain QR code
      img.src = blobUrl;
    });
  } catch {
    return null;
  }
};

// The QR code with the temple logo in the centre. Level H keeps it readable with the centre covered.
export const renderTempleQr = async (temple, size) => {
  const canvas = document.createElement('canvas');
  const logo = await loadLogo(temple);
  await QRCode.toCanvas(canvas, templeQrPayload(temple), {
    width: size,
    margin: 2,
    errorCorrectionLevel: logo ? 'H' : 'M',
    color: { dark: '#2B0A0E', light: '#FFFFFF' },
  });
  if (logo) {
    const ctx = canvas.getContext('2d');
    const c = canvas.width / 2;
    const badge = canvas.width * 0.24; // under 30% of the code, the most level H can lose
    ctx.beginPath();
    ctx.arc(c, c, badge / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = Math.max(2, badge * 0.04);
    ctx.strokeStyle = MAROON;
    ctx.stroke();
    const inner = badge * 0.8;
    const scale = Math.min(inner / logo.width, inner / logo.height);
    const w = logo.width * scale;
    const h = logo.height * scale;
    ctx.save();
    ctx.beginPath();
    ctx.arc(c, c, inner / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(logo, c - w / 2, c - h / 2, w, h);
    ctx.restore();
  }
  return canvas;
};

const TempleQrDialog = ({ temple: initial, onClose, onChanged }) => {
  const [temple, setTemple] = useState(initial);
  const [assets, setAssets] = useState(null);
  const [poster, setPoster] = useState(null);
  const [size, setSize] = useState('a4');
  const [busy, setBusy] = useState(false);
  const allowed = isSuperAdminUser();
  const url = temple ? templeShortLink(temple) : '';

  useEffect(() => { setTemple(initial); }, [initial]);

  useEffect(() => {
    setPoster(null);
    setAssets(null);
    if (!temple || !allowed) return undefined;
    let cancelled = false;
    posterAssets(temple, API)
      .then((a) => {
        if (cancelled) return;
        setAssets(a);
        setPoster(posterPng(temple, templeQrPayload(temple), templeFeedbackUrl(temple), a));
      })
      .catch(() => toast.error('Failed to create QR code'));
    return () => { cancelled = true; };
  }, [temple, allowed]);

  const baseName = temple ? `feedback-qr-${temple.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}` : '';

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  const downloadPdf = () => {
    if (!assets) return;
    try {
      const { pdf, size: sz } = posterPdf(temple, templeQrPayload(temple), templeFeedbackUrl(temple), assets, size);
      pdf.save(`${baseName}-${sz.key}.pdf`);
    } catch {
      toast.error('Could not create the PDF');
    }
  };

  const uploadBanner = async (file) => {
    if (!file) return;
    if (!/^image\/(png|jpeg)$/.test(file.type)) { toast.error('Choose a PNG or JPG image'); return; }
    if (file.size > 2 * 1024 * 1024) { toast.error('Banner too large (max 2 MB)'); return; }
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await api.post(`/temples/${temple.id}/ad-banner`, fd);
      setTemple({ ...temple, ad_banner_path: res.data.ad_banner_path });
      onChanged?.();
      toast.success('Advertisement banner added to the poster');
    } catch (e) {
      toast.error(e?.response?.data?.detail || 'Could not upload the banner');
    } finally {
      setBusy(false);
    }
  };

  const removeBanner = async () => {
    setBusy(true);
    try {
      await api.delete(`/temples/${temple.id}/ad-banner`);
      setTemple({ ...temple, ad_banner_path: null });
      onChanged?.();
      toast.success('Banner removed');
    } catch {
      toast.error('Could not remove the banner');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={Boolean(temple) && allowed} onOpenChange={(isOpen) => { if (!isOpen) onClose(); }}>
      <DialogContent className="bg-white max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-[#721C24] text-2xl">Feedback QR Poster</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-[#4A5568]">
          Devotees scan this with their phone camera to open the feedback form for <span className="font-semibold">{temple?.name}</span>. Print it and display it at the temple.
        </p>
        <div className="border border-[#E2E8F0] rounded-xl overflow-hidden bg-white">
          {poster ? (
            <img src={poster} alt={`Feedback QR poster for ${temple?.name}`} data-testid="temple-qr-image" className="w-full" />
          ) : (
            <div className="aspect-[210/297] flex items-center justify-center text-[#4A5568]">Creating poster...</div>
          )}
        </div>
        <div className="space-y-2">
          <label className="text-xs font-bold uppercase tracking-wider text-[#721C24]" htmlFor="poster-size">Poster size (PDF)</label>
          <select id="poster-size" value={size} onChange={(e) => setSize(e.target.value)} data-testid="poster-size"
            className="w-full h-10 rounded-md border border-[#E2E8F0] bg-white px-3 text-sm">
            {POSTER_SIZES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={downloadPdf} disabled={!assets} data-testid="temple-qr-pdf" className="bg-[#721C24] hover:bg-[#5A161C] text-white">
            <FileDown size={16} className="mr-2" />
            Download PDF
          </Button>
          <Button asChild={Boolean(poster)} disabled={!poster} variant="outline" data-testid="temple-qr-download"
            className="border-2 border-[#721C24] text-[#721C24] hover:bg-[#721C24] hover:text-white">
            {poster ? (
              <a href={poster} download={`${baseName}.png`}>
                <Download size={16} className="mr-2" />
                Download PNG
              </a>
            ) : (
              <span>Download PNG</span>
            )}
          </Button>
        </div>
        <div className="rounded-xl border border-[#E2E8F0] p-3 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">Advertisement banner (bottom of the poster)</p>
          <p className="text-xs text-[#4A5568]">PNG or JPG, max 2 MB. Best a wide banner, about 18 x 4 cm (e.g. 1800 x 400 px).</p>
          <div className="flex flex-wrap gap-2">
            <label className={`inline-flex items-center h-9 px-3 rounded-md text-sm font-medium cursor-pointer bg-[#F4C430] text-[#4A1016] ${busy ? 'opacity-50 pointer-events-none' : ''}`}>
              <ImagePlus size={16} className="mr-2" />
              {temple?.ad_banner_path ? 'Change banner' : 'Upload banner'}
              <input type="file" accept="image/png,image/jpeg" className="hidden" data-testid="poster-banner-input"
                onChange={(e) => { uploadBanner(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            {temple?.ad_banner_path && (
              <Button variant="outline" disabled={busy} onClick={removeBanner} className="h-9" data-testid="poster-banner-remove">
                <Trash2 size={16} className="mr-2" />
                Remove banner
              </Button>
            )}
          </div>
        </div>
        <div className="rounded-xl bg-[#FFF9E6] p-3 ring-1 ring-[#F4C430]/60">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">Short link (share on WhatsApp / SMS)</p>
          <p data-testid="temple-short-link" className="mt-0.5 break-all font-mono text-[15px] font-semibold text-[#721C24]">{url}</p>
          <Button variant="outline" onClick={copyLink} className="mt-2 h-8 border-[#721C24] text-[#721C24] hover:bg-[#721C24] hover:text-white">
            <Copy size={14} className="mr-2" />
            Copy Short Link
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default TempleQrDialog;
