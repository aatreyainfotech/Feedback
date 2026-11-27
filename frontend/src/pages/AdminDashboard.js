import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import {
  Building2, Users, MessageSquare, CheckCircle2, Clock, XCircle, Loader, LayoutDashboard, RefreshCw,
  TrendingUp, TrendingDown, Star, ArrowRight, Video, ClipboardList, CalendarDays,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';

// Series colours (validated: CVD + contrast) and the fixed status palette (always shown with icon + label).
const VIDEO = '#B5404D';
const MANUAL = '#2a78d6';
const STATUS = [
  { key: 'pending', label: 'Pending', color: '#fab219', icon: Clock },
  { key: 'in_progress', label: 'In Progress', color: '#64748b', icon: Loader },
  { key: 'resolved', label: 'Resolved', color: '#0ca30c', icon: CheckCircle2 },
  { key: 'rejected', label: 'Rejected', color: '#d03b3b', icon: XCircle },
];
const STATUS_BY_LABEL = Object.fromEntries(STATUS.map((s) => [s.label, s]));
const n = (v) => Number(v || 0).toLocaleString('en-IN');
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function Kpi({ icon: Icon, label, value, sub, accent = '#721C24', to }) {
  const body = (
    <div className="group h-full rounded-2xl bg-white p-4 sm:p-5 shadow-sm ring-1 ring-black/[0.04] transition hover:-translate-y-0.5 hover:shadow-md">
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
  return to ? <Link to={to} className="block h-full">{body}</Link> : body;
}

function Panel({ title, sub, right, children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/[0.04] sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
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

function TrendTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const v = payload.find((p) => p.dataKey === 'video')?.value || 0;
  const m = payload.find((p) => p.dataKey === 'manual')?.value || 0;
  return (
    <div className="rounded-xl bg-white px-3 py-2 text-[13px] shadow-lg ring-1 ring-black/10">
      <p className="mb-1 font-semibold text-slate-900">{new Date(`${label}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</p>
      <p className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: VIDEO }} /> Video <b className="ml-auto pl-4 text-slate-900">{v}</b></p>
      <p className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: MANUAL }} /> Manual <b className="ml-auto pl-4 text-slate-900">{m}</b></p>
      <p className="mt-1 border-t pt-1 text-slate-600">Total <b className="float-right text-slate-900">{v + m}</b></p>
    </div>
  );
}

/** One horizontal 100% bar split by status, 2px gaps, hover title per segment. */
function StatusBar({ row, height = 'h-2.5' }) {
  const total = STATUS.reduce((t, s) => t + (row[s.key] || 0), 0);
  if (!total) return <div className={`${height} rounded-full bg-slate-100`} />;
  return (
    <div className={`flex ${height} w-full gap-[2px] overflow-hidden rounded-full`}>
      {STATUS.map((s) => (row[s.key] ? (
        <div key={s.key} style={{ width: `${(row[s.key] / total) * 100}%`, background: s.color }} title={`${s.label}: ${row[s.key]} (${pct(row[s.key], total)}%)`} />
      ) : null))}
    </div>
  );
}

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [ov, setOv] = useState(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    setLoading(true);
    Promise.all([api.get('/dashboard/stats'), api.get('/dashboard/overview', { params: { days } }).catch(() => ({ data: null }))])
      .then(([s, o]) => { if (live) { setStats(s.data); setOv(o.data); setError(null); } })
      .catch((e) => live && setError(e.response?.data?.detail || e.message || 'Unknown error'))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [days, tick]);

  const user = useMemo(() => {
    try { const u = JSON.parse(localStorage.getItem('user') || '{}'); return u.user || u; } catch { return {}; }
  }, []);
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading && !stats) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-72 animate-pulse rounded-2xl bg-white/70" />
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-white/70" />)}</div>
        <div className="h-80 animate-pulse rounded-2xl bg-white/70" />
      </div>
    );
  }
  if (error) {
    return <div className="rounded-2xl bg-white p-8 text-center text-red-700 shadow-sm">Could not load the dashboard: {String(error)}</div>;
  }

  const total = stats?.total_feedback || 0;
  const open = (stats?.pending || 0) + (stats?.in_progress || 0);
  const closed = (stats?.resolved || 0) + (stats?.rejected || 0);
  const resolution = pct(stats?.resolved || 0, closed + open);
  const daily = ov?.daily || [];
  const inRange = daily.reduce((t, d) => t + d.video + d.manual, 0);
  const manualRange = daily.reduce((t, d) => t + d.manual, 0);
  const wk = ov?.week || 0;
  const prev = ov?.prev_week || 0;
  const delta = prev ? Math.round(((wk - prev) / prev) * 100) : null;
  const ratingTotal = ov ? Object.values(ov.ratings).reduce((a, b) => a + b, 0) : 0;
  const ratingAvg = ratingTotal ? Object.entries(ov.ratings).reduce((s, [k, v]) => s + Number(k) * v, 0) / ratingTotal : 0;
  const maxTemple = Math.max(1, ...(ov?.temples || []).map((t) => t.total));
  const maxService = Math.max(1, ...(ov?.services || []).map((s) => s.count));
  const maxRating = Math.max(1, ...(ov ? Object.values(ov.ratings) : [1]));

  return (
    <div className="space-y-6">
      <PageHeader
        section={`${greet}${user?.username ? `, ${user.username}` : ''}`}
        icon={LayoutDashboard}
        title="Dashboard"
        subtitle={ov?.scoped ? `Feedback overview · ${user?.temple_name || 'your temple'}` : 'Feedback overview across all temples'}
        actions={
          <>
            <span className="hidden items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm ring-1 ring-black/5 md:inline-flex">
              <CalendarDays size={16} /> {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </span>
            <button onClick={() => setTick((t) => t + 1)} className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-3 text-sm font-semibold text-[#721C24] shadow-sm ring-1 ring-black/5 hover:bg-[#FFFAF2]">
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
          </>
        }
      />

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Kpi icon={MessageSquare} label="Total feedback" value={n(total)} to="/admin/feedback"
          sub={ov ? <span><b className="text-slate-800">{n(ov.today)}</b> today · <b className="text-slate-800">{n(wk)}</b> last 7 days</span> : null} />
        <Kpi icon={Clock} label="Open complaints" value={n(open)} accent="#B45309" to="/admin/feedback"
          sub={<span>{n(stats?.pending)} pending · {n(stats?.in_progress)} in progress</span>} />
        <Kpi icon={CheckCircle2} label="Resolution rate" value={`${resolution}%`} accent="#0a7d0a"
          sub={<span>{n(stats?.resolved)} resolved of {n(open + closed)}</span>} />
        <Kpi icon={Star} label="Average rating" value={ratingTotal ? `${ratingAvg.toFixed(1)} / 5` : '–'} accent="#B45309"
          sub={delta === null ? <span>{n(ratingTotal)} ratings</span> : (
            <span className={`inline-flex items-center gap-1 font-semibold ${delta >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
              {delta >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />} {delta >= 0 ? '+' : ''}{delta}% feedback vs previous week
            </span>
          )} />
      </div>

      {/* Trend + status */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Feedback received"
          sub={`${n(inRange)} in the last ${days} days · ${pct(manualRange, inRange)}% manual (touch-screen)`}
          right={
            <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
              {[7, 30, 90].map((d) => (
                <button key={d} onClick={() => setDays(d)}
                  className={`rounded-lg px-3 py-1 text-[13px] font-semibold ${days === d ? 'bg-white text-[#721C24] shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}>
                  {d} days
                </button>
              ))}
            </div>
          }
        >
          <div className="mb-2 flex gap-4 text-[13px] font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: VIDEO }} /><Video size={14} /> Video</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: MANUAL }} /><ClipboardList size={14} /> Manual</span>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={daily} margin={{ top: 8, right: 4, left: -22, bottom: 0 }} barCategoryGap={days > 60 ? 1 : '22%'}>
                <CartesianGrid vertical={false} stroke="#EEF0F3" />
                <XAxis dataKey="date" tickLine={false} axisLine={{ stroke: '#E2E8F0' }} minTickGap={24}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip content={<TrendTip />} cursor={{ fill: 'rgba(114,28,36,0.06)' }} />
                <Bar dataKey="video" stackId="a" fill={VIDEO} stroke="#fff" strokeWidth={1} />
                <Bar dataKey="manual" stackId="a" fill={MANUAL} stroke="#fff" strokeWidth={1} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel title="Complaint status" sub={`${n(total)} feedback in all`}>
          <StatusBar row={stats || {}} height="h-4" />
          <div className="mt-5 space-y-3">
            {STATUS.map((s) => {
              const v = stats?.[s.key] || 0;
              const Icon = s.icon;
              return (
                <Link key={s.key} to="/admin/feedback" className="-mx-2 flex items-center gap-3 rounded-xl p-2 hover:bg-slate-50">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: `${s.color}22`, color: s.color === '#fab219' ? '#9a6700' : s.color }}>
                    <Icon size={18} />
                  </span>
                  <span className="flex-1 text-[14px] font-medium text-slate-700">{s.label}</span>
                  <span className="text-[15px] font-bold tabular-nums text-slate-900">{n(v)}</span>
                  <span className="w-11 text-right text-[13px] tabular-nums text-slate-500">{pct(v, total)}%</span>
                </Link>
              );
            })}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4 text-center">
            <div><p className="text-2xl font-extrabold text-slate-900">{n(stats?.total_temples)}</p><p className="text-[12px] text-slate-500"><Building2 size={12} className="mr-1 inline" />Temples</p></div>
            <div><p className="text-2xl font-extrabold text-slate-900">{n(stats?.total_officers)}</p><p className="text-[12px] text-slate-500"><Users size={12} className="mr-1 inline" />Officers</p></div>
          </div>
        </Panel>
      </div>

      {/* Temples + ratings + services */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Panel className="xl:col-span-2" title="Temple-wise feedback" sub="Total feedback and status split for each temple"
          right={<div className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-slate-600">{STATUS.map((s) => {
            const Icon = s.icon;
            return <span key={s.key} className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} /><Icon size={12} />{s.label}</span>;
          })}</div>}>
          <div className="space-y-4">
            {(ov?.temples || (stats?.temple_stats || []).map((t) => ({ name: t._id, total: t.count }))).map((t) => (
              <div key={t.name}>
                <div className="mb-1.5 flex items-baseline justify-between gap-3">
                  <span className="truncate text-[14px] font-semibold text-slate-800">{t.name}</span>
                  <span className="shrink-0 text-[13px] text-slate-500">
                    <b className="text-[15px] text-slate-900">{n(t.total)}</b>{t.pending !== undefined && <> · {n(t.pending)} pending</>}
                  </span>
                </div>
                <div style={{ width: `${Math.max(4, (t.total / maxTemple) * 100)}%` }}>
                  {t.pending !== undefined ? <StatusBar row={t} /> : <div className="h-2.5 rounded-full" style={{ background: VIDEO }} />}
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel title="Devotee ratings" sub={ratingTotal ? `${ratingAvg.toFixed(2)} average from ${n(ratingTotal)} ratings` : 'No ratings yet'}>
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((r) => {
                const v = ov?.ratings?.[r] || 0;
                return (
                  <div key={r} className="flex items-center gap-3 text-[13px]" title={`${r} stars: ${v} (${pct(v, ratingTotal)}%)`}>
                    <span className="inline-flex w-9 items-center gap-0.5 font-semibold text-slate-700">{r}<Star size={12} className="fill-[#F4C430] text-[#F4C430]" /></span>
                    <div className="h-2.5 flex-1 rounded-full bg-slate-100">
                      {v > 0 && <div className="h-full rounded-full" style={{ width: `${(v / maxRating) * 100}%`, background: '#C98500' }} />}
                    </div>
                    <span className="w-16 text-right tabular-nums text-slate-600">{pct(v, ratingTotal)}% <span className="text-slate-400">({v})</span></span>
                  </div>
                );
              })}
            </div>
          </Panel>
          <Panel title="Top services" sub="Where devotees give feedback">
            <div className="space-y-2.5">
              {(ov?.services || []).map((s) => (
                <div key={s.name} className="text-[13px]" title={`${s.name}: ${s.count}`}>
                  <div className="mb-1 flex justify-between"><span className="font-medium text-slate-700">{s.name}</span><b className="tabular-nums text-slate-900">{n(s.count)}</b></div>
                  <div className="h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#721C24]" style={{ width: `${(s.count / maxService) * 100}%` }} /></div>
                </div>
              ))}
              {!ov?.services?.length && <p className="text-sm text-slate-500">No feedback yet</p>}
            </div>
          </Panel>
        </div>
      </div>

      {/* Latest feedback */}
      <Panel title="Latest feedback" sub="The newest feedback from devotees"
        right={<Link to="/admin/feedback" className="inline-flex items-center gap-1 text-sm font-semibold text-[#9A3412] hover:underline">View all <ArrowRight size={15} /></Link>}>
        <div className="-mx-5 overflow-x-auto sm:-mx-6">
          <table className="w-full min-w-[760px] text-[14px]">
            <thead>
              <tr className="border-y border-slate-100 bg-slate-50/70 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-2.5 sm:px-6">Feedback ID</th><th className="px-3 py-2.5">Devotee</th><th className="px-3 py-2.5">Temple</th>
                <th className="px-3 py-2.5">Service</th><th className="px-3 py-2.5">Type</th><th className="px-3 py-2.5">Rating</th><th className="px-3 py-2.5">Status</th><th className="px-5 py-2.5 sm:px-6">Received</th>
              </tr>
            </thead>
            <tbody>
              {(ov?.recent || []).map((r) => {
                const s = STATUS_BY_LABEL[r.status] || STATUS[0];
                const Icon = s.icon;
                return (
                  <tr key={r.complaint_id} className="border-b border-slate-100 last:border-0 hover:bg-[#FFFAF2]">
                    <td className="px-5 py-3 font-mono text-[12.5px] font-semibold text-[#721C24] sm:px-6">{r.complaint_id}</td>
                    <td className="px-3 py-3 font-medium text-slate-800">{r.devotee || '–'}</td>
                    <td className="max-w-[220px] truncate px-3 py-3 text-slate-600">{r.temple || '–'}</td>
                    <td className="px-3 py-3 text-slate-600">{r.service || '–'}</td>
                    <td className="px-3 py-3 text-slate-600">{r.type}</td>
                    <td className="px-3 py-3 text-slate-700">{r.rating ? <span className="inline-flex items-center gap-1">{r.rating}<Star size={13} className="fill-[#F4C430] text-[#F4C430]" /></span> : '–'}</td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-semibold"
                        style={{ background: `${s.color}1f`, color: s.color === '#fab219' ? '#8a5a00' : s.color === '#0ca30c' ? '#0a6b0a' : s.color }}>
                        <Icon size={13} /> {r.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-slate-500 sm:px-6">{r.at}</td>
                  </tr>
                );
              })}
              {!ov?.recent?.length && <tr><td colSpan={8} className="px-6 py-8 text-center text-slate-500">No feedback yet</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
};

export default AdminDashboard;
