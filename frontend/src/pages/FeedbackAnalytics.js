import { useEffect, useMemo, useState } from 'react';
import api from '../utils/api';
import { toast } from 'sonner';
import { BarChart3, Building2, CalendarDays, CalendarRange, ListChecks, Star, Download, Info } from 'lucide-react';
import { ANSWERS, ANSWER_COLOR, ANSWER_LABEL } from '../utils/feedbackI18n';

// Central Admin Dashboard for Manual Feedback: Temple-wise, Month-wise, Question-wise and Year-wise.
// Answer % = answers with that option / all answers to that question (or group) x 100.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TABS = [
  { key: 'temple', label: 'Temple-wise', sub: 'Individual reports', icon: Building2 },
  { key: 'month', label: 'Month-wise', sub: 'Monthly reports', icon: CalendarDays },
  { key: 'question', label: 'Question-wise', sub: 'Answer percentages', icon: ListChecks },
  { key: 'year', label: 'Year-wise', sub: 'Annual comparison', icon: CalendarRange },
];

const choiceTotal = (b) => ANSWERS.reduce((t, a) => t + (b?.choice?.[a] || 0), 0);
const starTotal = (b) => [1, 2, 3, 4, 5].reduce((t, n) => t + (b?.stars?.[n] || 0), 0);
const pct = (n, total) => (total ? (n / total) * 100 : 0);
const fmt = (p) => `${p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)}%`;
const avgStars = (b) => {
  const tot = starTotal(b);
  return tot ? [1, 2, 3, 4, 5].reduce((s, n) => s + n * (b.stars[n] || 0), 0) / tot : 0;
};

/** One stacked 100% bar: Excellent | Good | Average | Poor, 2px gaps, hover shows count. */
function StackBar({ b }) {
  const total = choiceTotal(b);
  if (!total) return <div className="h-3 rounded bg-slate-100" title="No answers" />;
  return (
    <div className="flex h-3 w-full gap-[2px] overflow-hidden rounded">
      {ANSWERS.map((a) => {
        const n = b.choice[a] || 0;
        if (!n) return null;
        return (
          <div key={a} className="h-full first:rounded-l last:rounded-r" style={{ width: `${pct(n, total)}%`, background: ANSWER_COLOR[a] }}
            title={`${ANSWER_LABEL[a]}: ${n} of ${total} (${fmt(pct(n, total))})`} />
        );
      })}
    </div>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-slate-600">
      {ANSWERS.map((a) => (
        <span key={a} className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-sm" style={{ background: ANSWER_COLOR[a] }} /> {ANSWER_LABEL[a]}
        </span>
      ))}
    </div>
  );
}

/** Table: name | Excellent % | Good % | Average % | Poor % | answers | bar */
function PctTable({ rows, nameHead, empty, extra }) {
  const shown = rows.filter((r) => choiceTotal(r.b) || starTotal(r.b));
  if (!shown.length) return <p className="py-10 text-center text-[#4A5568]">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b-2 border-[#E8D5B7] text-left text-xs uppercase tracking-wide text-[#721C24]">
            <th className="py-2 pr-3">{nameHead}</th>
            {ANSWERS.map((a) => <th key={a} className="px-2 py-2 text-right">{ANSWER_LABEL[a]}</th>)}
            <th className="px-2 py-2 text-right">Answers</th>
            {extra && <th className="px-2 py-2 text-right">{extra.head}</th>}
            <th className="w-[28%] py-2 pl-3">Split</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => {
            const total = choiceTotal(r.b);
            return (
              <tr key={r.key} className="border-b border-[#F2E6D6] hover:bg-[#FFFAF2]">
                <td className="py-2.5 pr-3 font-semibold text-slate-800">{r.name}</td>
                {ANSWERS.map((a) => (
                  <td key={a} className="px-2 py-2.5 text-right tabular-nums text-slate-700">{total ? fmt(pct(r.b.choice[a] || 0, total)) : '–'}</td>
                ))}
                <td className="px-2 py-2.5 text-right tabular-nums text-slate-500">{total.toLocaleString('en-IN')}</td>
                {extra && <td className="px-2 py-2.5 text-right tabular-nums text-slate-700">{extra.value(r.b)}</td>}
                <td className="py-2.5 pl-3"><StackBar b={r.b} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function StarsPanel({ b, title }) {
  const total = starTotal(b);
  const max = Math.max(1, ...[1, 2, 3, 4, 5].map((n) => b?.stars?.[n] || 0));
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 font-bold text-[#721C24]"><Star size={18} className="fill-[#F4C430] text-[#F4C430]" /> {title}</p>
        {total > 0 && <span className="text-sm font-bold text-slate-700">Average {avgStars(b).toFixed(2)} / 5 · {total} ratings</span>}
      </div>
      {!total ? <p className="py-4 text-center text-sm text-[#4A5568]">No star ratings yet</p> : (
        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = b.stars[n] || 0;
            return (
              <div key={n} className="flex items-center gap-3 text-sm" title={`${n} stars: ${c} of ${total} (${fmt(pct(c, total))})`}>
                <span className="w-12 shrink-0 font-semibold text-slate-700">{n} ★</span>
                <div className="h-3 flex-1 rounded bg-slate-100">
                  <div className="h-full rounded" style={{ width: `${(c / max) * 100}%`, background: '#B45309' }} />
                </div>
                <span className="w-24 shrink-0 text-right tabular-nums text-slate-700">{fmt(pct(c, total))} <span className="text-slate-400">({c})</span></span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Tile({ label, value, sub }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-xs font-bold uppercase tracking-wide text-[#4A5568]">{label}</p>
      <p className="mt-1 text-3xl font-extrabold tabular-nums text-[#721C24]">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

export default function FeedbackAnalytics() {
  const now = new Date();
  const [tab, setTab] = useState('temple');
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState('');
  const [temple, setTemple] = useState('');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = { year };
    if (month) params.month = month;
    if (temple) params.temple_id = temple;
    api.get('/feedback-analytics', { params })
      .then((r) => setData(r.data))
      .catch((e) => toast.error(e.response?.data?.detail || 'Failed to load analytics'))
      .finally(() => setLoading(false));
  }, [year, month, temple]);

  const period = `${month ? `${MONTHS[month - 1]} ` : ''}${year}`;
  const overall = useMemo(() => {
    const b = { choice: Object.fromEntries(ANSWERS.map((a) => [a, 0])), stars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, feedbacks: 0 };
    (data?.temples || []).forEach((t) => {
      ANSWERS.forEach((a) => { b.choice[a] += t.choice[a] || 0; });
      [1, 2, 3, 4, 5].forEach((n) => { b.stars[n] += t.stars[n] || 0; });
      b.feedbacks += t.feedbacks || 0;
    });
    return b;
  }, [data]);
  const years = useMemo(() => {
    const ys = new Set((data?.years || []).map((y) => y.year));
    ys.add(now.getFullYear());
    return [...ys].sort((a, b) => b - a);
  }, [data]); // eslint-disable-line react-hooks/exhaustive-deps

  const rowsFor = () => {
    if (!data) return [];
    if (tab === 'temple') return data.temples.map((t) => ({ key: t.temple_id, name: t.temple_name, b: t }));
    if (tab === 'month') return data.months.map((m) => ({ key: m.month, name: `${MONTHS[m.month - 1]} ${data.year}`, b: m }));
    if (tab === 'year') return data.years.map((y) => ({ key: y.year, name: String(y.year), b: y }));
    return data.questions.filter((q) => q.answer_type !== 'STARS').map((q) => ({ key: q.question_id, name: q.label + (q.is_active ? '' : ' (hidden)'), b: q }));
  };

  const csv = () => {
    const rows = rowsFor();
    const head = ['Name', ...ANSWERS.map((a) => `${ANSWER_LABEL[a]} %`), 'Answers', 'Feedbacks', 'Avg stars'];
    const lines = [head.join(',')].concat(rows.map((r) => {
      const total = choiceTotal(r.b);
      return [`"${String(r.name).replace(/"/g, '""')}"`, ...ANSWERS.map((a) => (total ? pct(r.b.choice[a] || 0, total).toFixed(1) : '')), total, r.b.feedbacks || 0, starTotal(r.b) ? avgStars(r.b).toFixed(2) : ''].join(',');
    }));
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `feedback-${tab}-wise-${tab === 'year' ? 'all-years' : period.replace(' ', '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const stars = data?.questions?.filter((q) => q.answer_type === 'STARS') || [];
  const tot = choiceTotal(overall);
  const sel = 'h-11 rounded-lg border-2 border-[#E8D5B7] bg-white px-3 font-semibold text-[#721C24] outline-none focus:border-[#721C24]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#C2410C]">Central Admin Dashboard</p>
          <h1 className="mb-1 flex items-center gap-3 text-4xl font-bold tracking-tight sm:text-5xl"><BarChart3 className="h-9 w-9 text-[#721C24]" /> Feedback Analytics</h1>
          <p className="text-[#4A5568]">Manual Feedback answers · {tab === 'year' ? 'all years' : tab === 'month' ? `${year}` : period}{data?.scoped ? ' · your temple' : ''}</p>
        </div>
        <button onClick={csv} className="inline-flex h-11 items-center gap-2 rounded-lg bg-[#721C24] px-4 font-semibold text-white hover:bg-[#5A161C]"><Download size={18} /> Download CSV</button>
      </div>

      {/* filters: one row above the charts */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 shadow-sm">
        <select className={sel} value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className={sel} value={month} onChange={(e) => setMonth(e.target.value ? Number(e.target.value) : '')} aria-label="Month" disabled={tab === 'month' || tab === 'year'}>
          <option value="">All months</option>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        {!data?.scoped && (
          <select className={sel} value={temple} onChange={(e) => setTemple(e.target.value)} aria-label="Temple">
            <option value="">All temples</option>
            {(data?.temple_options || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
        <span className="ml-auto"><Legend /></span>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Manual feedbacks" value={(overall.feedbacks || 0).toLocaleString('en-IN')} sub={period} />
        <Tile label="Answers" value={tot.toLocaleString('en-IN')} sub="Excellent / Good / Average / Poor" />
        <Tile label="Excellent + Good" value={fmt(pct((overall.choice.EXCELLENT || 0) + (overall.choice.GOOD || 0), tot))} sub="of all answers" />
        <Tile label="Overall satisfaction" value={starTotal(overall) ? `${avgStars(overall).toFixed(1)} ★` : '–'} sub={`${starTotal(overall)} star ratings`} />
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TABS.map((x) => (
          <button key={x.key} onClick={() => setTab(x.key)} data-testid={`tab-${x.key}`}
            className={`flex items-center gap-3 rounded-2xl p-3 text-left transition ${tab === x.key ? 'bg-[#721C24] text-white shadow-lg' : 'bg-white text-[#721C24] shadow-sm hover:bg-[#FFFAF2]'}`}>
            <x.icon className="h-7 w-7 shrink-0" />
            <span><span className="block font-bold leading-tight">{x.label}</span><span className={`text-xs ${tab === x.key ? 'text-white/75' : 'text-slate-500'}`}>{x.sub}</span></span>
          </button>
        ))}
      </div>

      <div className="rounded-2xl bg-white p-4 shadow-sm sm:p-5">
        {loading && !data ? <p className="py-10 text-center text-[#4A5568]">Loading…</p> : (
          <PctTable
            rows={rowsFor()}
            nameHead={{ temple: 'Temple', month: 'Month', question: 'Question', year: 'Year' }[tab]}
            empty={`No Manual Feedback answers for ${tab === 'year' ? 'any year' : tab === 'month' ? year : period} yet.`}
            extra={tab === 'question' ? null : { head: 'Avg ★', value: (b) => (starTotal(b) ? avgStars(b).toFixed(1) : '–') }}
          />
        )}
      </div>

      {stars.map((q) => (
        <StarsPanel key={q.question_id} b={q} title={`${q.label} — 1–5 star distribution · ${period}`} />
      ))}

      <p className="flex items-start gap-2 rounded-xl bg-[#FFF9E6] p-3 text-sm text-[#721C24]">
        <Info size={18} className="mt-0.5 shrink-0" />
        Answer percentage = number of times that answer was selected ÷ total answers for that question × 100. Temple, month and year rows add up the Excellent / Good / Average / Poor answers of every question.
      </p>
    </div>
  );
}
