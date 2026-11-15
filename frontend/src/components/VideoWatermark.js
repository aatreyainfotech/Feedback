import React from 'react';
import { format } from 'date-fns';

// Watermark over a feedback video in the player: Feedback ID, temple and date & time. It sits at the top so the
// player controls stay free, and it ignores clicks. (New recordings also carry a watermark inside the video.)
export default function VideoWatermark({ feedback }) {
  if (!feedback) return null;
  let when = '';
  try { when = feedback.created_at ? format(new Date(feedback.created_at), 'dd/MM/yyyy HH:mm') : ''; } catch { when = ''; }
  return (
    <div className="pointer-events-none select-none absolute inset-x-0 top-0 p-2 sm:p-3 flex justify-between items-start gap-2" data-testid="video-watermark">
      <div className="rounded-md bg-black/45 px-2.5 py-1.5 text-white leading-tight max-w-[75%]">
        <p className="text-[11px] sm:text-xs font-bold tracking-wide">#{feedback.complaint_id}</p>
        <p className="text-[10px] sm:text-[11px] truncate">{feedback.temple_name}</p>
        {when && <p className="text-[10px] sm:text-[11px] text-[#F5D98B]">{when}</p>}
      </div>
      <p className="rounded-md bg-black/35 px-2 py-1 text-[10px] sm:text-[11px] font-semibold text-white/85 whitespace-nowrap">Devotee Feedback</p>
    </div>
  );
}
