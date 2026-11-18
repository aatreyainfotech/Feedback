// Records the camera with a watermark burned into the video: every frame of the live preview is drawn on a
// canvas with the temple name, the date & time (IST) and the service on it, and the canvas (plus the microphone audio) is
// what MediaRecorder records. Returns null when the browser cannot record a canvas - the caller then records
// the plain camera stream as before.

const MAX_SIDE = 960; // keep the recording light on kiosk tablets

export const istStamp = (d = new Date()) => d.toLocaleString('en-IN', {
  timeZone: 'Asia/Kolkata', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
});

export function createWatermarkStream(videoEl, sourceStream, { title = '', subtitle = 'Devotee Feedback', service = '' } = {}) {
  if (!videoEl || !sourceStream) return null;
  const canvas = document.createElement('canvas');
  if (typeof canvas.captureStream !== 'function') return null;
  const settings = sourceStream.getVideoTracks()[0]?.getSettings?.() || {};
  let w = settings.width || 720;
  let h = settings.height || 1280;
  const scale = Math.min(1, MAX_SIDE / Math.max(w, h));
  w = Math.round(w * scale); h = Math.round(h * scale);
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const draw = () => {
    const vw = videoEl.videoWidth, vh = videoEl.videoHeight;
    if (vw && vh) {
      if (Math.abs(vw / vh - canvas.width / canvas.height) > 0.01) {   // camera turned: follow its shape
        const s = Math.min(1, MAX_SIDE / Math.max(vw, vh));
        canvas.width = Math.round(vw * s); canvas.height = Math.round(vh * s);
      }
      const W = canvas.width, H = canvas.height;
      ctx.drawImage(videoEl, 0, 0, W, H);
      const base = Math.max(14, Math.round(Math.min(W, H) * 0.04));
      const band = Math.round(base * 3.1);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, H - band, W, band);
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = `bold ${base}px system-ui, sans-serif`;
      const pad = Math.round(base * 0.7);
      let t = title || '';
      while (t.length > 4 && ctx.measureText(t).width > W - pad * 2) t = `${t.slice(0, -2)}…`.replace(/……$/, '…');
      ctx.fillText(t, pad, H - band + base * 1.25);
      ctx.font = `${Math.round(base * 0.85)}px system-ui, sans-serif`;
      ctx.fillStyle = '#F5D98B';
      ctx.fillText(`${istStamp()} IST`, pad, H - band + base * 2.5);
      const sub = subtitle;
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(sub, W - pad - ctx.measureText(sub).width, H - band + base * 2.5);
      if (service) {   // service the devotee picked (Laddu, Darshan ...), top right
        ctx.font = `bold ${base}px system-ui, sans-serif`;
        let sv = service;
        while (sv.length > 4 && ctx.measureText(sv).width > W * 0.6) sv = `${sv.slice(0, -2)}…`.replace(/……$/, '…');
        const sw = ctx.measureText(sv).width + pad * 2;
        ctx.fillStyle = 'rgba(245,217,139,0.92)';
        ctx.fillRect(W - pad - sw, pad, sw, Math.round(base * 1.7));
        ctx.fillStyle = '#5A161C';
        ctx.fillText(sv, W - sw, pad + base * 1.2);
      }
    }
  };
  draw();
  const timer = setInterval(draw, 1000 / 25);   // setInterval keeps drawing even if the tab loses focus briefly

  const canvasStream = canvas.captureStream(25);
  sourceStream.getAudioTracks().forEach((t) => canvasStream.addTrack(t));
  return {
    stream: canvasStream,
    stop: () => {
      clearInterval(timer);
      canvasStream.getVideoTracks().forEach((t) => t.stop());
    },
  };
}
