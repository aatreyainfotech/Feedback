import { useEffect, useState } from 'react';
import { Star, ClipboardList } from 'lucide-react';
import api from '../utils/api';
import { ANSWER_LABEL } from '../utils/feedbackI18n';

const TONE = {
  EXCELLENT: 'bg-blue-700 text-white',
  GOOD: 'bg-blue-100 text-blue-800',
  AVERAGE: 'bg-stone-200 text-stone-700',
  POOR: 'bg-red-600 text-white',
};
const LANG = { te: 'Telugu', en: 'English', hi: 'Hindi' };

// Answers of a Manual Feedback, shown in the feedback window in place of the video.
export default function ManualAnswers({ feedbackId }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    if (!feedbackId) return;
    api.get(`/feedback/${feedbackId}/answers`).then((r) => setData(r.data)).catch(() => setData({ answers: [] }));
  }, [feedbackId]);

  return (
    <div className="rounded-lg border-2 border-[#E8D5B7] bg-[#FFFCF7] p-4" data-testid="manual-answers">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-bold text-[#721C24]"><ClipboardList size={18} /> Manual Feedback answers</p>
        {data?.language && <span className="rounded-full bg-white px-2 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-[#E8D5B7]">Answered in {LANG[data.language] || data.language}</span>}
      </div>
      {!data && <p className="text-sm text-slate-500">Loading…</p>}
      {data && !data.answers.length && <p className="text-sm text-slate-500">No answers saved.</p>}
      <ul className="divide-y divide-[#F2E6D6]">
        {(data?.answers || []).map((a, i) => (
          <li key={i} className="flex items-center justify-between gap-3 py-2">
            <span className="text-sm text-slate-700">{a.question || a.label}</span>
            {a.answer_type === 'STARS' ? (
              <span className="flex shrink-0 items-center gap-0.5" title={`${a.answer} of 5 stars`}>
                {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={16} className={n <= Number(a.answer) ? 'fill-[#F4C430] text-[#F4C430]' : 'text-gray-300'} />)}
              </span>
            ) : (
              <span className={`shrink-0 rounded-full px-3 py-0.5 text-xs font-bold ${TONE[a.answer] || 'bg-slate-100 text-slate-700'}`}>{ANSWER_LABEL[a.answer] || a.answer}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
