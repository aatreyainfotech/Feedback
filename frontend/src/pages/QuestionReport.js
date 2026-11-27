import { Fragment, useEffect, useMemo, useState } from 'react';
import api from '../utils/api';
import { toast } from 'sonner';
import { ListChecks, Download, Printer, Star, AlertTriangle, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { ANSWERS, ANSWER_COLOR, ANSWER_LABEL } from '../utils/feedbackI18n';

// Question-wise Report: for each feedback question, how many devotees answered
// Excellent / Good / Average / Poor (or 1-5 stars), with the Poor answers listed for follow-up.

const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nice = (s) => new Date(`${s}T00:00:00`).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
const pct = (n, t) => (t ? (n / t) * 100 : 0);
const fmt = (p) => `${p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)}%`;
const choiceTotal = (q) => ANSWERS.reduce((t, a) => t + (q.choice?.[a] || 0), 0);
const starTotal = (q) => [1, 2, 3, 4, 5].reduce((t, n) => t + (q.stars?.[n] || 0), 0);
const avgStars = (q) => {
  const t = starTotal(q);
  return t ? [1, 2, 3, 4, 5].reduce((s, n) => s + n * (q.stars[n] || 0), 0) / t : 0;
};
const STAR_COLOR = '#B45309';

function presets() {
  const t = new Date();
  const d = (n) => { const x = new Date(t); x.setDate(x.getDate() - n); return x; };
  return [
    { key: 'today', label: 'Today', from: iso(t), to: iso(t) },
    { key: '7', label: 'Last 7 days', from: iso(d(6)), to: iso(t) },
    { key: '30', label: 'Last 30 days', from: iso(d(29)), to: iso(t) },
    { key: 'month', label: 'This month', from: iso(new Date(t.getFullYear(), t.getMonth(), 1)), to: iso(t) },
    { key: 'year', label: 'This year', from: iso(new Date(t.getFullYear(), 0, 1)), to: iso(t) },
  ];
}

function Tile({ label, value, sub, tone }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-[#721C24]/5">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[#4A5568]">{label}</p>
      <p className={`mt-1 text-3xl font-extrabold tabular-nums ${tone || 'text-[#721C24]'}`}>{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

/** One answer row: label · bar (share of this question's answers) · count · % */
function AnswerRow({ label, color, n, total, max }) {
  return (
    <div className="grid grid-cols-[84px_1fr_92px] items-center gap-3 text-sm" title={`${label}: ${n} of ${total} (${fmt(pct(n, total))})`}>
      <span className="flex items-center gap-2 font-semibold text-slate-700">
        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} />{label}
      </span>
      <div className="h-3 rounded bg-slate-100">
        {n > 0 && <div className="h-full rounded" style={{ width: `${Math.max(2, (n / max) * 100)}%`, background: color }} />}
      </div>
      <span className="text-right tabular-nums">
        <span className="font-bold text-slate-800">{fmt(pct(n, total))}</span>
        <span className="ml-1.5 text-slate-500">({n.toLocaleString('en-IN')})</span>
      </span>
    </div>
  );
}

function QuestionCard({ q, index }) {
  const [open, setOpen] = useState(false);
  const isStars = q.answer_type === 'STARS';
  const total = isStars ? starTotal(q) : choiceTotal(q);
  const lowN = isStars ? (q.stars['1'] || 0) + (q.stars['2'] || 0) : q.choice.POOR || 0;
  const lowPct = pct(lowN, total);
  const goodPct = isStars ? pct((q.stars['4'] || 0) + (q.stars['5'] || 0), total) : pct((q.choice.EXCELLENT || 0) + (q.choice.GOOD || 0), total);
  const rows = isStars
    ? [5, 4, 3, 2, 1].map((s) => ({ key: s, label: `${s} ★`, color: STAR_COLOR, n: q.stars[String(s)] || 0 }))
    : ANSWERS.map((a) => ({ key: a, label: ANSWER_LABEL[a], color: ANSWER_COLOR[a], n: q.choice[a] || 0 }));
  const max = Math.max(1, ...rows.map((r) => r.n));

  return (
    <div className="qr-card break-inside-avoid rounded-2xl bg-white p-5 shadow-sm ring-1 ring-[#721C24]/5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#721C24] text-sm font-extrabold text-[#F4C430]">Q{index + 1}</span>
          <div className="min-w-0">
            <p className="font-bold text-slate-900">{q.question || q.label}</p>
            {q.question_te && <p className="text-sm text-slate-500">{q.question_te}</p>}
            <p className="mt-0.5 text-xs text-slate-500">
              {isStars ? '1–5 stars' : 'Excellent / Good / Average / Poor'} · {total.toLocaleString('en-IN')} answers
              {!q.is_active && ' · question hidden now'}
            </p>
          </div>
        </div>
        {total > 0 && (
          <div className="flex shrink-0 flex-wrap gap-2">
            {isStars && <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-sm font-bold text-amber-800 ring-1 ring-amber-200"><Star size={14} className="fill-[#F4C430] text-[#F4C430]" /> {avgStars(q).toFixed(1)} / 5</span>}
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-bold text-blue-800 ring-1 ring-blue-200">{fmt(goodPct)} {isStars ? '4–5 ★' : 'Excellent + Good'}</span>
            {lowPct >= 20 && <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-red-700 ring-1 ring-red-200"><AlertTriangle size={14} /> Needs attention</span>}
          </div>
        )}
      </div>

      {total === 0 ? (
        <p className="rounded-xl bg-slate-50 py-4 text-center text-sm text-slate-500">No answers in this period</p>
      ) : (
        <div className="space-y-2.5">
          {rows.map((r) => <AnswerRow key={r.key} label={r.label} color={r.color} n={r.n} total={total} max={max} />)}
        </div>
      )}

      {q.low?.length > 0 && (
        <div className="mt-4 border-t border-[#F2E6D6] pt-3">
          <button onClick={() => setOpen((v) => !v)} className="flex items-center gap-1.5 text-sm font-semibold text-red-700 hover:underline print:hidden">
            {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            {open ? 'Hide' : 'Show'} {isStars ? '1–2 star' : 'Poor'} answers ({q.low.length}{q.low.length >= 500 ? '+' : ''}) for follow-up
          </button>
          {open && (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-[#E8D5B7] text-left text-xs uppercase tracking-wide text-[#721C24]">
                    <th className="py-2 pr-3">Feedback ID</th><th className="px-2 py-2">Devotee</th><th className="px-2 py-2">Mobile</th>
                    <th className="px-2 py-2">Service</th><th className="px-2 py-2">Answer</th><th className="px-2 py-2">Status</th><th className="py-2 pl-2">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {q.low.map((l, i) => (
                    <tr key={`${l.complaint_id}-${i}`} className="border-b border-[#F7EEE2]">
                      <td className="py-2 pr-3 font-mono text-xs font-semibold text-[#721C24]">{l.complaint_id || '–'}</td>
                      <td className="px-2 py-2">{l.devotee || '–'}</td>
                      <td className="px-2 py-2 tabular-nums">{l.mobile || '–'}</td>
                      <td className="px-2 py-2">{l.service || '–'}</td>
                      <td className="px-2 py-2 font-semibold text-red-700">{l.answer_type === 'STARS' ? `${l.answer} ★` : ANSWER_LABEL[l.answer] || l.answer}</td>
                      <td className="px-2 py-2">{l.status || '–'}</td>
                      <td className="py-2 pl-2 whitespace-nowrap text-slate-600">{l.date || '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function QuestionReport() {
  const p = useMemo(presets, []);
  const [range, setRange] = useState({ from: p[3].from, to: p[3].to, preset: 'month' });
  const [temple, setTemple] = useState('');
  const [service, setService] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = { date_from: range.from, date_to: range.to };
    if (temple) params.temple_id = temple;
    if (service) params.service = service;
    api.get('/feedback-question-report', { params })
      .then((r) => setData(r.data))
      .catch((e) => toast.error(e.response?.data?.detail || 'Could not load the report'))
      .finally(() => setLoading(false));
  }, [range.from, range.to, temple, service]);

  const qs = useMemo(() => data?.questions || [], [data]);
  const all = useMemo(() => {
    const t = { EXCELLENT: 0, GOOD: 0, AVERAGE: 0, POOR: 0 };
    qs.filter((q) => q.answer_type !== 'STARS').forEach((q) => ANSWERS.forEach((a) => { t[a] += q.choice[a] || 0; }));
    return t;
  }, [qs]);
  const allTotal = ANSWERS.reduce((s, a) => s + all[a], 0);
  const starQ = qs.filter((q) => q.answer_type === 'STARS');
  const stars = starQ.reduce((acc, q) => { [1, 2, 3, 4, 5].forEach((n) => { acc[n] = (acc[n] || 0) + (q.stars[n] || 0); }); return acc; }, {});
  const starAvg = avgStars({ stars });
  const templeName = data?.temple_options?.find((t) => t.id === temple)?.name;
  const period = data ? `${nice(data.date_from)} – ${nice(data.date_to)}` : '';

  const csv = () => {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = [['Question', 'Answer', 'Count', 'Percent'].join(',')];
    qs.forEach((q) => {
      const isStars = q.answer_type === 'STARS';
      const total = isStars ? starTotal(q) : choiceTotal(q);
      const rows = isStars ? [5, 4, 3, 2, 1].map((s) => [`${s} stars`, q.stars[String(s)] || 0]) : ANSWERS.map((a) => [ANSWER_LABEL[a], q.choice[a] || 0]);
      rows.forEach(([label, n]) => lines.push([esc(q.question || q.label), esc(label), n, total ? pct(n, total).toFixed(1) : ''].join(',')));
      lines.push([esc(q.question || q.label), 'Total', total, total ? '100' : ''].join(','));
    });
    const url = URL.createObjectURL(new Blob(['﻿' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `question-wise-report-${data?.date_from}-to-${data?.date_to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sel = 'h-11 rounded-xl border-2 border-[#E8D5B7] bg-white px-3 text-sm font-semibold text-[#721C24] outline-none focus:border-[#721C24]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#C2410C]">Reports</p>
          <h1 className="mb-1 flex items-center gap-3 text-4xl font-bold tracking-tight sm:text-5xl"><ListChecks className="h-9 w-9 text-[#721C24]" /> Question-wise Report</h1>
          <p className="text-[#4A5568]">
            {period}{templeName ? ` · ${templeName}` : data?.scoped ? ' · your temple' : ' · all temples'}{service ? ` · ${service}` : ''}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button onClick={() => window.print()} className="inline-flex h-11 items-center gap-2 rounded-xl border-2 border-[#721C24] bg-white px-4 font-semibold text-[#721C24] hover:bg-[#FFFAF2]"><Printer size={18} /> Print / PDF</button>
          <button onClick={csv} disabled={!qs.length} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#721C24] px-4 font-semibold text-white hover:bg-[#5A161C] disabled:opacity-50"><Download size={18} /> Excel (CSV)</button>
        </div>
      </div>

      {/* filters: one row */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 shadow-sm print:hidden">
        <div className="flex flex-wrap gap-1 rounded-xl bg-[#FBF3E6] p-1">
          {p.map((x) => (
            <button key={x.key} onClick={() => setRange({ from: x.from, to: x.to, preset: x.key })}
              className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition ${range.preset === x.key ? 'bg-[#721C24] text-white shadow' : 'text-[#721C24] hover:bg-white'}`}>
              {x.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">From
          <input type="date" className={sel} value={range.from} max={range.to} onChange={(e) => e.target.value && setRange({ ...range, from: e.target.value, preset: '' })} />
        </label>
        <label className="flex items-center gap-1.5 text-sm font-semibold text-slate-600">To
          <input type="date" className={sel} value={range.to} min={range.from} onChange={(e) => e.target.value && setRange({ ...range, to: e.target.value, preset: '' })} />
        </label>
        {!data?.scoped && (
          <select className={sel} value={temple} onChange={(e) => setTemple(e.target.value)} aria-label="Temple">
            <option value="">All temples</option>
            {(data?.temple_options || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
        <select className={sel} value={service} onChange={(e) => setService(e.target.value)} aria-label="Service">
          <option value="">All services</option>
          {(data?.service_options || []).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Manual feedbacks" value={(data?.feedbacks || 0).toLocaleString('en-IN')} sub={period} />
        <Tile label="Excellent + Good" value={allTotal ? fmt(pct(all.EXCELLENT + all.GOOD, allTotal)) : '–'} sub={`of ${allTotal.toLocaleString('en-IN')} answers`} tone="text-blue-800" />
        <Tile label="Poor" value={allTotal ? fmt(pct(all.POOR, allTotal)) : '–'} sub={`${all.POOR.toLocaleString('en-IN')} Poor answers`} tone="text-red-700" />
        <Tile label="Overall satisfaction" value={starAvg ? `${starAvg.toFixed(1)} ★` : '–'} sub={`${starTotal({ stars }).toLocaleString('en-IN')} star ratings`} />
      </div>

      {loading && !data ? (
        <p className="rounded-2xl bg-white py-12 text-center text-[#4A5568] shadow-sm">Loading…</p>
      ) : !qs.length ? (
        <p className="rounded-2xl bg-white py-12 text-center text-[#4A5568] shadow-sm">No feedback questions yet.</p>
      ) : (
        <div className={`grid gap-4 xl:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
          {qs.map((q, i) => <Fragment key={q.question_id}><QuestionCard q={q} index={i} /></Fragment>)}
        </div>
      )}

      <p className="flex items-start gap-2 rounded-xl bg-[#FFF9E6] p-3 text-sm text-[#721C24]">
        <Info size={18} className="mt-0.5 shrink-0" />
        Percentage = devotees who chose that answer ÷ all answers to that question × 100. "Needs attention" shows when 20% or more answers are Poor (or 1–2 stars).
      </p>
    </div>
  );
}
