import { useEffect, useMemo, useState } from 'react';
import api from '../utils/api';
import { toast } from 'sonner';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  BarChart3, Building2, CalendarDays, CalendarRange, ListChecks, Star, Download, Info, MessageSquare,
  ThumbsUp, AlertTriangle, Trophy,
} from 'lucide-react';
import { ANSWERS, ANSWER_COLOR, ANSWER_LABEL } from '../utils/feedbackI18n';
import { PageTitle } from '../components/PageHeader';

// Central Admin Dashboard for Manual Feedback: Temple-wise, Month-wise, Question-wise and Year-wise.
// Answer % = answers with that option / all answers to that question (or group) x 100.
// Colours: Excellent -> Poor is a diverging scale (blue pole, neutral middle, red pole), always with a legend and table.

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TABS = [
  { key: 'temple', label: 'Temple-wise', icon: Building2, head: 'Temple' },
  { key: 'month', label: 'Month-wise', icon: CalendarDays, head: 'Month' },
  { key: 'question', label: 'Question-wise', icon: ListChecks, head: 'Question' },
  { key: 'year', label: 'Year-wise', icon: CalendarRange, head: 'Year' },
];
const POOR_ALERT = 20; // % Poor that flags a row

const choiceTotal = (b) => ANSWERS.reduce((t, a) => t + (b?.choice?.[a] || 0), 0);
const starTotal = (b) => [1, 2, 3, 4, 5].reduce((t, n) => t + (b?.stars?.[n] || 0), 0);
const pct = (n, total) => (total ? (n / total) * 100 : 0);
const fmt = (p) => `${p >= 10 || p === 0 ? Math.round(p) : p.toFixed(1)}%`;
const goodPct = (b) => pct((b?.choice?.EXCELLENT || 0) + (b?.choice?.GOOD || 0), choiceTotal(b));
const avgStars = (b) => {
  const tot = starTotal(b);
  return tot ? [1, 2, 3, 4, 5].reduce((s, n) => s + n * (b.stars[n] || 0), 0) / tot : 0;
};

function Kpi({ icon: Icon, label, value, sub, accent = '#721C24' }) {
  return (
    <div className="h-full rounded-2xl bg-white p-4 shadow-sm ring-1 ring-black/[0.04] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 sm:text-[12px]">{label}</p>
        <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl sm:flex" style={{ background: `${accent}14`, color: accent }}>
          <Icon size={20} strokeWidth={1.8} />
        </span>
      </div>
      <p className="mt-1 text-[26px] sm:text-[32px] font-extrabold leading-none tracking-tight text-slate-900 tabular-nums">{value}</p>
      {sub && <div className="mt-2 text-[12px] text-slate-500 sm:text-[13px]">{sub}</div>}
    </div>
  );
}

function Panel({ title, sub, right, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/[0.04] sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="pro-h2">{title}</h2>
          {sub && <p className="text-[13px] text-slate-500">{sub}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] font-medium text-slate-600">
      {ANSWERS.map((a) => (
        <span key={a} className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ANSWER_COLOR[a] }} /> {ANSWER_LABEL[a]}
        </span>
      ))}
    </div>
  );
}

/** One stacked 100% bar: Excellent | Good | Average | Poor, 2px gaps, hover shows count. */
function StackBar({ b }) {
  const total = choiceTotal(b);
  if (!total) return <div className="h-2.5 rounded-full bg-slate-100" title="No answers" />;
  return (
    <div className="flex h-2.5 w-full gap-[2px] overflow-hidden rounded-full">
      {ANSWERS.map((a) => {
        const n = b.choice[a] || 0;
        if (!n) return null;
        return <div key={a} className="h-full" style={{ width: `${pct(n, total)}%`, background: ANSWER_COLOR[a] }} title={`${ANSWER_LABEL[a]}: ${n} of ${total} (${fmt(pct(n, total))})`} />;
      })}
    </div>
  );
}

/** Table: name | Excellent % | Good % | Average % | Poor % | Excellent+Good | answers | avg stars | split bar */
function PctTable({ rows, nameHead, empty, showStars }) {
  const shown = rows.filter((r) => choiceTotal(r.b) || starTotal(r.b));
  if (!shown.length) return <p className="py-10 text-center text-slate-500">{empty}</p>;
  return (
    <div className="-mx-5 overflow-x-auto sm:-mx-6">
      <table className="w-full min-w-[860px] text-[14px]">
        <thead>
          <tr className="text-left">
            <th className="px-5 py-2.5 sm:px-6">{nameHead}</th>
            {ANSWERS.map((a) => (
              <th key={a} className="px-2 py-2.5 text-right">
                <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: ANSWER_COLOR[a] }} />{ANSWER_LABEL[a]}</span>
              </th>
            ))}
            <th className="px-2 py-2.5 text-right">Exc. + Good</th>
            <th className="px-2 py-2.5 text-right">Answers</th>
            {showStars && <th className="px-2 py-2.5 text-right">Avg ★</th>}
            <th className="w-[24%] px-5 py-2.5 sm:px-6">Split</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => {
            const total = choiceTotal(r.b);
            const poor = pct(r.b.choice.POOR || 0, total);
            const good = goodPct(r.b);
            return (
              <tr key={r.key} className="border-b border-slate-100 last:border-0">
                <td className="px-5 py-3 font-semibold text-slate-800 sm:px-6">
                  <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    {r.name}
                    {total > 0 && poor >= POOR_ALERT && (
                      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-red-700 ring-1 ring-red-200" title={`${fmt(poor)} Poor`}>
                        <AlertTriangle size={11} /> Needs attention
                      </span>
                    )}
                  </span>
                </td>
                {ANSWERS.map((a) => (
                  <td key={a} className={`px-2 py-3 text-right tabular-nums ${a === 'POOR' && poor >= POOR_ALERT ? 'font-bold text-red-700' : 'text-slate-700'}`}>
                    {total ? fmt(pct(r.b.choice[a] || 0, total)) : '–'}
                  </td>
                ))}
                <td className="px-2 py-3 text-right">
                  {total ? <span className="rounded-md bg-blue-50 px-2 py-0.5 font-bold tabular-nums text-blue-800">{fmt(good)}</span> : '–'}
                </td>
                <td className="px-2 py-3 text-right tabular-nums text-slate-500">{total.toLocaleString('en-IN')}</td>
                {showStars && <td className="px-2 py-3 text-right tabular-nums text-slate-700">{starTotal(r.b) ? avgStars(r.b).toFixed(1) : '–'}</td>}
                <td className="px-5 py-3 sm:px-6"><StackBar b={r.b} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function MonthTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-[13px] shadow-lg ring-1 ring-black/10">
      <p className="mb-1 font-semibold text-slate-900">{label} · {row.total.toLocaleString('en-IN')} answers</p>
      {ANSWERS.map((a) => (
        <p key={a} className="flex items-center gap-2 text-slate-600">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: ANSWER_COLOR[a] }} /> {ANSWER_LABEL[a]}
          <b className="ml-auto pl-4 tabular-nums text-slate-900">{row.total ? fmt(row[a]) : '–'}</b>
        </p>
      ))}
    </div>
  );
}

/** 12 months, each a 100% column split Excellent -> Poor (months without answers stay empty). */
function MonthChart({ months }) {
  const rows = months.map((m) => {
    const total = choiceTotal(m);
    return { name: MONTHS[m.month - 1], total, ...Object.fromEntries(ANSWERS.map((a) => [a, pct(m.choice[a] || 0, total)])) };
  });
  return (
    <div className="h-[280px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 6, right: 4, left: -16, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="#EEF0F3" />
          <XAxis dataKey="name" tickLine={false} axisLine={{ stroke: '#E2E8F0' }} tick={{ fill: '#64748b', fontSize: 12 }} />
          <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} tickFormatter={(v) => `${v}%`} tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
          <Tooltip content={<MonthTip />} cursor={{ fill: 'rgba(114,28,36,0.06)' }} />
          {[...ANSWERS].reverse().map((a, i) => (
            <Bar key={a} dataKey={a} stackId="s" fill={ANSWER_COLOR[a]} stroke="#fff" strokeWidth={1.5} radius={i === ANSWERS.length - 1 ? [4, 4, 0, 0] : 0} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function StarsPanel({ b, title }) {
  const total = starTotal(b);
  const max = Math.max(1, ...[1, 2, 3, 4, 5].map((n) => b?.stars?.[n] || 0));
  return (
    <Panel
      title={title}
      sub={total ? `${total.toLocaleString('en-IN')} ratings` : 'No star ratings yet'}
      right={total > 0 && (
        <div className="text-right">
          <p className="text-[28px] font-extrabold leading-none text-slate-900">{avgStars(b).toFixed(1)}<span className="text-base text-slate-400"> / 5</span></p>
          <p className="mt-1 flex justify-end gap-0.5">{[1, 2, 3, 4, 5].map((n) => (
            <Star key={n} size={14} className={n <= Math.round(avgStars(b)) ? 'fill-[#F4C430] text-[#F4C430]' : 'text-slate-300'} />
          ))}</p>
        </div>
      )}
    >
      {total > 0 && (
        <div className="space-y-2">
          {[5, 4, 3, 2, 1].map((n) => {
            const c = b.stars[n] || 0;
            return (
              <div key={n} className="flex items-center gap-3 text-[13px]" title={`${n} stars: ${c} of ${total} (${fmt(pct(c, total))})`}>
                <span className="inline-flex w-9 items-center gap-0.5 font-semibold text-slate-700">{n}<Star size={12} className="fill-[#F4C430] text-[#F4C430]" /></span>
                <div className="h-2.5 flex-1 rounded-full bg-slate-100">
                  {c > 0 && <div className="h-full rounded-full" style={{ width: `${(c / max) * 100}%`, background: '#C98500' }} />}
                </div>
                <span className="w-20 text-right tabular-nums text-slate-600">{fmt(pct(c, total))} <span className="text-slate-400">({c})</span></span>
              </div>
            );
          })}
        </div>
      )}
    </Panel>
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
    if (tab === 'temple') return [...data.temples].sort((a, b) => goodPct(b) - goodPct(a)).map((t) => ({ key: t.temple_id, name: t.temple_name, b: t }));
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
  const rows = rowsFor();
  const ranked = (data?.temples || []).filter((t) => choiceTotal(t) > 0).sort((a, b) => goodPct(b) - goodPct(a));
  const best = ranked[0];
  const scope = tab === 'year' ? 'All years' : tab === 'month' ? String(year) : period;
  const cur = TABS.find((t) => t.key === tab);
  const sel = 'h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-sm outline-none focus:border-[#721C24] focus:ring-2 focus:ring-[#F4C430]/50 disabled:opacity-50';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <PageTitle section="Reports" icon={BarChart3} title="Feedback Analytics" subtitle={<>Manual (touch-screen) feedback answers · {scope}{data?.scoped ? ' · your temple' : ''}</>} />
        <button onClick={csv} disabled={!rows.length} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#721C24] px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#5A161C] disabled:opacity-50">
          <Download size={17} /> Download CSV
        </button>
      </div>

      {/* filters: one row above the charts */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-black/[0.04]">
        <select className={sel} value={year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className={sel} value={month} onChange={(e) => setMonth(e.target.value ? Number(e.target.value) : '')} aria-label="Month" disabled={tab === 'month' || tab === 'year'}>
          <option value="">All months</option>
          {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
        {!data?.scoped && (
          <select className={`${sel} max-w-[320px]`} value={temple} onChange={(e) => setTemple(e.target.value)} aria-label="Temple">
            <option value="">All temples</option>
            {(data?.temple_options || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
        <span className="ml-auto pr-1"><Legend /></span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi icon={MessageSquare} label="Manual feedbacks" value={(overall.feedbacks || 0).toLocaleString('en-IN')} sub={<span>{tot.toLocaleString('en-IN')} answers · {period}</span>} />
        <Kpi icon={ThumbsUp} label="Excellent + Good" value={tot ? fmt(goodPct(overall)) : '–'} accent="#1D4ED8"
          sub={<span>{fmt(pct(overall.choice.POOR || 0, tot))} Poor answers</span>} />
        <Kpi icon={Star} label="Overall satisfaction" value={starTotal(overall) ? `${avgStars(overall).toFixed(1)} / 5` : '–'} accent="#B45309"
          sub={<span>{starTotal(overall).toLocaleString('en-IN')} star ratings</span>} />
        <Kpi icon={Trophy} label="Best temple" value={best ? fmt(goodPct(best)) : '–'} accent="#0a7d0a"
          sub={best ? <span className="line-clamp-1 font-medium text-slate-700">{best.temple_name}</span> : <span>No answers yet</span>} />
      </div>

      {/* tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-black/[0.04] sm:flex">
        {TABS.map((x) => (
          <button key={x.key} onClick={() => setTab(x.key)} data-testid={`tab-${x.key}`}
            className={`flex flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition sm:min-w-[150px] ${
              tab === x.key ? 'bg-[#721C24] text-white shadow' : 'text-slate-600 hover:bg-slate-50 hover:text-[#721C24]'}`}>
            <x.icon size={17} /> {x.label}
          </button>
        ))}
      </div>

      {tab === 'month' && data && (
        <Panel title={`Answers by month · ${year}`} sub="Share of Excellent, Good, Average and Poor answers in each month" right={<Legend />}>
          <MonthChart months={data.months} />
        </Panel>
      )}

      <Panel
        title={`${cur.label} report`}
        sub={tab === 'temple' ? 'Sorted by Excellent + Good, best first' : tab === 'question' ? 'Each question on its own: answers to that question = 100%' : `Every ${cur.head.toLowerCase()}'s answers = 100%`}
        right={<span className="rounded-full bg-slate-100 px-3 py-1 text-[12.5px] font-semibold text-slate-600">{scope}</span>}
      >
        {loading && !data ? <p className="py-10 text-center text-slate-500">Loading…</p> : (
          <div className={loading ? 'opacity-60' : ''}>
            <PctTable
              rows={rows}
              nameHead={cur.head}
              empty={`No Manual Feedback answers for ${scope} yet.`}
              showStars={tab !== 'question'}
            />
          </div>
        )}
      </Panel>

      <div className={`grid gap-6 ${stars.length > 1 ? 'xl:grid-cols-2' : ''}`}>
        {stars.map((q) => (
          <StarsPanel key={q.question_id} b={q} title={`${q.label} · 1–5 stars · ${period}`} />
        ))}
      </div>

      <p className="flex items-start gap-2 rounded-xl bg-white/70 p-3 text-[13px] text-slate-600 ring-1 ring-black/[0.04]">
        <Info size={16} className="mt-0.5 shrink-0 text-[#B45309]" />
        Answer % = times that answer was chosen ÷ all answers to that question × 100. Temple, month and year rows add up the answers of every question.
        "Needs attention" shows when {POOR_ALERT}% or more answers are Poor.
      </p>
    </div>
  );
}
