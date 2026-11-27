import { useEffect, useMemo, useState } from 'react';
import api from '../utils/api';
import { Button } from '../components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Plus, Edit2, Trash2, ArrowUp, ArrowDown, Star, ListChecks, Building2, Globe2, Eye, EyeOff, Sparkles, Filter } from 'lucide-react';
import { toast } from 'sonner';
import { ANSWER_LABEL } from '../utils/feedbackI18n';
import { PageTitle } from '../components/PageHeader';
import { ClipboardList as PgIcon } from 'lucide-react';

// Super Admin / Admin: the Manual Feedback questions devotees answer on the kiosk and phone,
// in English, Telugu and Hindi. Admins limited to one temple add questions for their own temple.

const BLANK = { id: null, label: '', question_en: '', question_te: '', question_hi: '', answer_type: 'CHOICE', temple_id: '', service_ids: [], is_active: true };

const readUser = () => {
  try {
    const u = JSON.parse(localStorage.getItem('user') || 'null');
    return u?.user || u;
  } catch {
    return null;
  }
};

export default function FeedbackQuestions() {
  const user = readUser();
  const scopedTemple = user?.role === 'superadmin' ? null : (user?.temple_id || null);
  const [rows, setRows] = useState([]);
  const [temples, setTemples] = useState([]);
  const [services, setServices] = useState([]);
  const [serviceFilter, setServiceFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get('/feedback-questions', { params: { manage: true, _: Date.now() } });
      setRows(Array.isArray(data) ? data : []);
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
    api.get('/temples').then((r) => setTemples(r.data || [])).catch(() => {});
    api.get('/services').then((r) => setServices(Array.isArray(r.data) ? r.data : [])).catch(() => {});
  }, []);

  const serviceById = useMemo(() => Object.fromEntries(services.map((x) => [String(x.id).toLowerCase(), x.name])), [services]);
  // '' = all, 'general' = asked for every service, else one service (its own questions + general ones)
  const shown = rows.filter((q) => !serviceFilter
    || (serviceFilter === 'general' ? !q.service_ids?.length : (!q.service_ids?.length || q.service_ids.includes(serviceFilter))));
  const toggleService = (id) => setForm((f) => ({
    ...f, service_ids: f.service_ids.includes(id) ? f.service_ids.filter((x) => x !== id) : [...f.service_ids, id],
  }));
  const templeName = useMemo(() => Object.fromEntries(temples.map((x) => [String(x.id).toLowerCase(), x.name])), [temples]);

  const save = async () => {
    if (!form.question_en.trim()) return toast.error('Please type the question in English');
    setSaving(true);
    const body = { ...form, temple_id: form.temple_id || (scopedTemple || null) };
    try {
      if (form.id) await api.put(`/feedback-questions/${form.id}`, body);
      else await api.post('/feedback-questions', body);
      toast.success(form.id ? 'Question updated' : 'Question added');
      setForm(null);
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to save the question');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (q) => {
    try {
      await api.put(`/feedback-questions/${q.id}`, { ...q, is_active: !q.is_active });
      toast.success(q.is_active ? 'Question hidden from devotees' : 'Question shown to devotees');
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to change the question');
    }
  };

  const move = async (index, dir) => {
    const next = [...rows];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    [next[index], next[j]] = [next[j], next[index]];
    setRows(next);
    try {
      await api.put('/feedback-questions/order', { ids: next.map((q) => q.id) });
    } catch {
      toast.error('Failed to save the order');
      load();
    }
  };

  const remove = async () => {
    try {
      const { data } = await api.delete(`/feedback-questions/${toDelete.id}`);
      toast.success(data?.message || 'Question deleted');
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to delete the question');
    }
  };

  const input = 'mt-1 w-full rounded-lg border-2 border-[#E2E8F0] px-3 py-2.5 outline-none focus:border-[#721C24]';

  if (loading) return <div className="py-8 text-center">Loading…</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle section="Feedback" icon={PgIcon} title="Feedback Questions" subtitle="Manual Feedback questions shown on the kiosk and phone in Telugu, English and Hindi. A question can be for every service or only for some services (shown when the devotee taps that service)." />
        <Button onClick={() => setForm({ ...BLANK })} data-testid="add-question" className="bg-[#721C24] text-white hover:bg-[#5A161C]">
          <Plus size={20} className="mr-2" /> Add Question
        </Button>
      </div>

      {services.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Filter size={16} className="text-[#721C24]" />
          <span className="text-sm font-semibold text-[#721C24]">Devotee picks:</span>
          <select value={serviceFilter} onChange={(e) => setServiceFilter(e.target.value)} data-testid="service-filter"
            className="rounded-lg border-2 border-[#E8D5B7] bg-white px-3 py-1.5 text-sm font-semibold text-[#721C24] outline-none focus:border-[#721C24]">
            <option value="">Show all questions</option>
            <option value="general">Only questions for every service</option>
            {services.map((x) => <option key={x.id} value={String(x.id).toLowerCase()}>{x.name} — what the devotee sees</option>)}
          </select>
          {serviceFilter && <span className="text-sm text-slate-500">{shown.length} of {rows.length} questions</span>}
        </div>
      )}

      <div className="rounded-2xl bg-white p-3 shadow-sm sm:p-5">
        {rows.length === 0 && <p className="py-8 text-center text-[#4A5568]">No questions yet. Click Add Question.</p>}
        <ul className="divide-y divide-[#F0E3D2]">
          {shown.map((q) => { const i = rows.indexOf(q); return (
            <li key={q.id} data-testid={`question-row-${i}`} className={`flex flex-col gap-3 py-4 sm:flex-row sm:items-center ${q.is_active ? '' : 'opacity-60'}`}>
              <div className="flex items-start gap-3 sm:flex-1 min-w-0">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#721C24] font-bold text-white">{i + 1}</span>
                <div className="min-w-0">
                  <p className="text-lg font-bold text-[#721C24]">{q.question_en}</p>
                  {q.question_te && <p className="text-sm text-slate-700">{q.question_te}</p>}
                  {q.question_hi && <p className="text-sm text-slate-700">{q.question_hi}</p>}
                  <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-semibold">
                    <span className="rounded-full bg-[#FDF2E9] px-2 py-0.5 text-[#721C24]">Report name: {q.label}</span>
                    {q.answer_type === 'STARS' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-700"><Star size={12} className="fill-amber-500 text-amber-500" /> 1–5 Stars</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700"><ListChecks size={12} /> {Object.values(ANSWER_LABEL).join(' / ')}</span>
                    )}
                    {q.temple_id ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-sky-700"><Building2 size={12} /> {templeName[q.temple_id] || 'One temple'}</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-slate-600"><Globe2 size={12} /> All temples</span>
                    )}
                    {q.service_ids?.length ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-amber-800 ring-1 ring-amber-200"><Sparkles size={12} /> Only for: {q.service_ids.map((id) => serviceById[id] || 'Removed service').join(', ')}</span>
                    ) : (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">Every service</span>
                    )}
                    {!q.is_active && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-slate-600">Hidden</span>}
                    <span className="rounded-full bg-slate-50 px-2 py-0.5 text-slate-500">{q.answers || 0} answers</span>
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1 self-end sm:self-center">
                {!scopedTemple && !serviceFilter && (<>
                <button onClick={() => move(i, -1)} disabled={i === 0} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30" title="Move up"><ArrowUp size={18} /></button>
                <button onClick={() => move(i, 1)} disabled={i === rows.length - 1} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-30" title="Move down"><ArrowDown size={18} /></button>
                </>)}
                {q.can_edit !== false && (
                  <>
                    <button onClick={() => toggle(q)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100" title={q.is_active ? 'Hide from devotees' : 'Show to devotees'}>
                      {q.is_active ? <Eye size={18} /> : <EyeOff size={18} />}
                    </button>
                    <button onClick={() => setForm({ ...BLANK, ...q, temple_id: q.temple_id || '', service_ids: q.service_ids || [] })} data-testid={`edit-question-${i}`} className="rounded-lg p-2 text-[#721C24] hover:bg-[#FDF2E9]" title="Edit"><Edit2 size={18} /></button>
                    <button onClick={() => setToDelete(q)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" title="Delete"><Trash2 size={18} /></button>
                  </>
                )}
              </div>
            </li>
          ); })}
        </ul>
      </div>

      <Dialog open={!!form} onOpenChange={(o) => !o && setForm(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="text-2xl text-[#721C24]">{form?.id ? 'Edit Question' : 'Add Question'}</DialogTitle>
          </DialogHeader>
          {form && (
            <div className="space-y-4">
              <label className="block text-sm font-semibold text-[#721C24]">Question in English *
                <input className={input} value={form.question_en} onChange={(e) => setForm({ ...form, question_en: e.target.value })} placeholder="How was your Darshan experience?" data-testid="q-en" />
              </label>
              <label className="block text-sm font-semibold text-[#721C24]">Question in Telugu
                <input className={input} value={form.question_te} onChange={(e) => setForm({ ...form, question_te: e.target.value })} placeholder="మీ దర్శన అనుభవం ఎలా ఉంది?" />
              </label>
              <label className="block text-sm font-semibold text-[#721C24]">Question in Hindi
                <input className={input} value={form.question_hi} onChange={(e) => setForm({ ...form, question_hi: e.target.value })} placeholder="आपका दर्शन अनुभव कैसा रहा?" />
              </label>
              <label className="block text-sm font-semibold text-[#721C24]">Short name for reports
                <input className={input} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Darshan experience" />
              </label>
              <div>
                <p className="text-sm font-semibold text-[#721C24]">Answer type</p>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {[['CHOICE', 'Excellent / Good / Average / Poor'], ['STARS', '1–5 Stars']].map(([k, l]) => (
                    <button key={k} type="button" onClick={() => setForm({ ...form, answer_type: k })}
                      className={`rounded-xl border-2 px-3 py-3 text-sm font-bold ${form.answer_type === k ? 'border-[#721C24] bg-[#721C24] text-white' : 'border-[#E8D5B7] text-[#721C24]'}`}>{l}</button>
                  ))}
                </div>
                {form.id && (form.answers || 0) > 0 && <p className="mt-1 text-xs text-slate-500">This question already has answers, so the answer type stays as it is.</p>}
              </div>
              {!scopedTemple && (
                <label className="block text-sm font-semibold text-[#721C24]">Shown at
                  <select className={input} value={form.temple_id || ''} onChange={(e) => setForm({ ...form, temple_id: e.target.value })}>
                    <option value="">All temples</option>
                    {temples.map((x) => <option key={x.id} value={String(x.id).toLowerCase()}>{x.name}</option>)}
                  </select>
                </label>
              )}
              {services.length > 0 && (
                <div>
                  <p className="text-sm font-semibold text-[#721C24]">Ask for which service?</p>
                  <div className="mt-1 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setForm({ ...form, service_ids: [] })} data-testid="svc-all"
                      className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${form.service_ids.length === 0 ? 'border-[#721C24] bg-[#721C24] text-white' : 'border-[#E8D5B7] text-[#721C24]'}`}>Every service</button>
                    {services.map((x) => {
                      const id = String(x.id).toLowerCase();
                      const on = form.service_ids.includes(id);
                      return (
                        <button key={x.id} type="button" onClick={() => toggleService(id)} data-testid={`svc-${x.name}`}
                          className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${on ? 'border-amber-600 bg-amber-500 text-white' : 'border-[#E8D5B7] text-[#721C24]'}`}>{x.name}</button>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {form.service_ids.length === 0
                      ? 'Asked to every devotee.'
                      : `Asked only when the devotee taps ${form.service_ids.map((id) => serviceById[id]).filter(Boolean).join(' or ')}. You can pick more than one service.`}
                  </p>
                </div>
              )}
              <label className="flex items-center gap-2 text-sm font-semibold text-[#721C24]">
                <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} className="h-5 w-5 accent-[#721C24]" />
                Show to devotees
              </label>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => setForm(null)} className="flex-1 border-2 border-[#721C24] text-[#721C24]">Cancel</Button>
                <Button onClick={save} disabled={saving} data-testid="save-question" className="flex-1 bg-[#721C24] text-white hover:bg-[#5A161C]">{saving ? 'Saving…' : 'Save'}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <DialogContent className="max-w-md bg-white">
          <DialogHeader><DialogTitle className="text-xl text-[#721C24]">Delete question?</DialogTitle></DialogHeader>
          <p className="text-[#4A5568]">“{toDelete?.question_en}”</p>
          {(toDelete?.answers || 0) > 0 && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">It has {toDelete.answers} answers, so it will be hidden from devotees and kept for the reports.</p>
          )}
          <div className="flex gap-3 pt-2">
            <Button variant="outline" onClick={() => setToDelete(null)} className="flex-1">Cancel</Button>
            <Button onClick={remove} className="flex-1 bg-red-600 text-white hover:bg-red-700">Delete</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
