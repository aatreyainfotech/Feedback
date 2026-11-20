import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Star, CheckCircle2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import api from '../utils/api';
import { ANSWERS, ANSWER_STYLE, LANGS, questionText, serviceName, t } from '../utils/feedbackI18n';

// Manual Feedback: devotee details, then each question answered with big touch buttons
// (Excellent / Good / Average / Poor, or 1-5 stars), optional comments.
export default function ManualFeedbackForm({ temple, services, lang, onLang, onBack, onDone }) {
  const s = t(lang);
  const [allQuestions, setAllQuestions] = useState(null);
  const [answers, setAnswers] = useState({});
  const [form, setForm] = useState({ user_name: '', user_mobile: '', service: '', service_id: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!temple?.id) return;
    api.get('/feedback-questions', { params: { temple_id: temple.id, all_services: true } })
      .then((r) => setAllQuestions(Array.isArray(r.data) ? r.data : []))
      .catch(() => { setAllQuestions([]); toast.error('Could not load the questions. Please check the internet.'); });
  }, [temple?.id]);

  // General questions always; a service's own questions only after the devotee taps that service.
  const questions = useMemo(() => (allQuestions === null ? null : allQuestions.filter(
    (q) => !q.service_ids?.length || (form.service_id && q.service_ids.includes(form.service_id)),
  )), [allQuestions, form.service_id]);
  const serviceHasQuestions = useMemo(() => {
    const ids = new Set();
    (allQuestions || []).forEach((q) => (q.service_ids || []).forEach((id) => ids.add(id)));
    return ids;
  }, [allQuestions]);
  const pickedService = (services || []).find((sv) => String(sv.id).toLowerCase() === form.service_id);
  // With service-wise questions the devotee first taps a service, then its questions open.
  const needService = serviceHasQuestions.size > 0 && (services || []).length > 0;
  const waitingForService = needService && !form.service_id;
  const done = questions && !waitingForService ? questions.filter((q) => answers[q.id]).length : 0;
  const total = waitingForService ? 0 : questions?.length || 0;
  const isOther = (pickedService?.name || '').trim().toLowerCase() === 'other';
  const pickService = (sv) => {
    const id = String(sv.id).toLowerCase();
    const on = form.service_id === id;
    setForm({ ...form, service: on ? '' : sv.name, service_id: on ? '' : id });
    setMissing(false);
    if (!on) setTimeout(() => document.getElementById('questions-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 150);
  };


  const submit = async (e) => {
    e.preventDefault();
    if (!form.user_name.trim()) return toast.error(s.needName);
    if (form.user_mobile.length !== 10) return toast.error(s.needMobile);
    if (waitingForService) {
      document.getElementById('service-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return toast.error(s.needService);
    }
    if (isOther && !form.message.trim()) {
      document.getElementById('manual-comments')?.focus();
      return toast.error(s.needSuggestion);
    }
    if (done < total) {
      setMissing(true);
      const first = questions.find((q) => !answers[q.id]);
      document.getElementById(`q-${first?.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return toast.error(s.needAnswers);
    }
    setSubmitting(true);
    try {
      const { data } = await api.post('/feedback/manual', {
        temple_id: temple.id,
        ...form,
        service_id: form.service_id || null,
        user_name: form.user_name.trim(),
        language: lang,
        answers: questions.map((q) => ({ question_id: q.id, answer: String(answers[q.id]) })),
      });
      onDone(data.complaint_id);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const field = 'mt-2 h-14 w-full rounded-xl border-2 border-[#E2E8F0] bg-white px-4 text-lg outline-none focus:border-[#721C24]';

  return (
    <div className="relative z-10 container mx-auto px-3 py-6 sm:px-4 sm:py-8 page-container">
      {/* app bar: back, title + temple, progress; sticks to the top while scrolling */}
      <div className="sticky top-0 z-30 -mx-3 mb-4 bg-gradient-to-b from-[#5A161C] to-[#721C24] px-3 pb-3 pt-2 shadow-xl sm:mx-auto sm:max-w-3xl sm:rounded-2xl" style={{ paddingTop: 'max(0.5rem, env(safe-area-inset-top))' }}>
        <div className="flex items-center gap-3">
          <button type="button" onClick={onBack} data-testid="manual-back" aria-label={s.back}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white ring-1 ring-white/25 active:scale-95">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-lg sm:text-2xl font-extrabold leading-tight text-[#F4C430]">{s.manual}</p>
            <p className="truncate text-xs sm:text-sm text-white/80">{temple?.name}</p>
          </div>
          {total > 0 && (
            <div className="relative h-12 w-12 shrink-0" title={`${done}/${total} ${s.answered}`}>
              <svg viewBox="0 0 36 36" className="h-12 w-12 -rotate-90">
                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,.18)" strokeWidth="4" />
                <circle cx="18" cy="18" r="15" fill="none" stroke="#F4C430" strokeWidth="4" strokeLinecap="round"
                  strokeDasharray={`${(done / total) * 94.25} 94.25`} className="transition-all duration-500" />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[11px] font-extrabold text-white">{done}/{total}</span>
            </div>
          )}
        </div>
        <div className="mt-2.5 grid grid-cols-3 gap-1 rounded-full bg-black/25 p-1">
          {LANGS.map((l) => (
            <button key={l.code} type="button" onClick={() => onLang(l.code)}
              className={`rounded-full py-1.5 text-sm font-bold transition ${lang === l.code ? 'bg-[#F4C430] text-[#721C24] shadow' : 'text-white'}`}>{l.label}</button>
          ))}
        </div>
      </div>

      <form onSubmit={submit} className="mx-auto max-w-3xl space-y-4">
        <div id="service-card" className="rounded-3xl bg-white/95 p-4 shadow-2xl sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-lg font-semibold text-[#721C24]">{s.name} *</span>
              <input data-testid="manual-name" className={field} value={form.user_name} placeholder={s.namePh}
                onChange={(e) => setForm({ ...form, user_name: e.target.value })} />
            </label>
            <label className="block">
              <span className="text-lg font-semibold text-[#721C24]">{s.mobile} *</span>
              <input data-testid="manual-mobile" type="tel" inputMode="numeric" className={`${field} tracking-wider`} value={form.user_mobile} placeholder={s.mobilePh}
                onChange={(e) => setForm({ ...form, user_mobile: e.target.value.replace(/\D/g, '').slice(0, 10) })} />
            </label>
          </div>
          {services?.length > 0 && (
            <div className="mt-4">
              <span className="text-lg font-semibold text-[#721C24]">{s.service} {needService ? '*' : <span className="text-sm font-normal text-[#4A5568]">{s.serviceOptional}</span>}</span>
              {needService && <p className="mt-0.5 text-sm text-[#4A5568]">{s.serviceHint}</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {services.map((sv) => {
                  const id = String(sv.id).toLowerCase();
                  const on = form.service_id === id;
                  return (
                    <button key={sv.id} type="button" data-testid={`service-${sv.name}`}
                      onClick={() => pickService(sv)}
                      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-2 text-base font-semibold transition active:scale-95 ${on ? 'border-[#721C24] bg-[#721C24] text-white shadow-md' : 'border-[#E8D5B7] bg-white text-[#721C24]'}`}>
                      {serviceName(sv, lang)}
                      {serviceHasQuestions.has(id) && <Sparkles className={`h-4 w-4 ${on ? 'text-[#F4C430]' : 'text-amber-500'}`} aria-hidden />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div id="questions-card" className="scroll-mt-36 rounded-3xl bg-white/95 p-4 shadow-2xl sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <p className="text-xl font-extrabold text-[#721C24]">{s.questions}{pickedService ? <span className="text-base font-bold text-[#4A5568]"> · {serviceName(pickedService, lang)}</span> : null}</p>
            {!waitingForService && total > 0 && <span className="rounded-full bg-[#FDF2E9] px-3 py-1 text-sm font-bold text-[#721C24]">{done}/{total} {s.answered}</span>}
          </div>
          {questions === null && <p className="py-6 text-center text-[#4A5568]">Loading…</p>}
          {waitingForService && (
            <button type="button" onClick={() => document.getElementById('service-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              className="flex w-full flex-col items-center gap-1 rounded-2xl border-2 border-dashed border-[#E8D5B7] bg-[#FFFCF7] px-4 py-8 text-center">
              <span className="text-4xl" aria-hidden>👆</span>
              <span className="text-lg font-bold text-[#721C24]">{s.pickServiceFirst}</span>
            </button>
          )}
          {!waitingForService && questions?.length === 0 && <p className="py-6 text-center text-[#4A5568]">{s.noQuestions}</p>}
          <div className="space-y-4">
            {(waitingForService ? [] : questions || []).map((q, i) => {
              const value = answers[q.id];
              const warn = missing && !value;
              return (
                <div key={q.id} id={`q-${q.id}`} className={`rounded-2xl border-2 p-3 sm:p-4 transition ${warn ? 'border-red-300 bg-red-50/60' : value ? 'border-emerald-200 bg-emerald-50/40' : 'border-[#F0E3D2] bg-[#FFFCF7]'}`}>
                  <p className="flex items-start gap-2 text-lg sm:text-xl font-bold text-slate-800">
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-sm ${value ? 'bg-emerald-600 text-white' : 'bg-[#721C24] text-white'}`}>
                      {value ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                    </span>
                    <span className="min-w-0">{questionText(q, lang)}</span>
                  </p>
                  {q.answer_type === 'STARS' ? (
                    <div className="mt-3 flex items-center gap-1 sm:gap-2">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} type="button" data-testid={`q${i}-star-${n}`} onClick={() => setAnswers({ ...answers, [q.id]: n })} className="transition-transform active:scale-90 hover:scale-110" aria-label={`${n} ${s.stars}`}>
                          <Star className={`h-11 w-11 sm:h-14 sm:w-14 ${value >= n ? 'fill-[#F4C430] text-[#F4C430]' : 'text-gray-300'}`} />
                        </button>
                      ))}
                      {value ? <span className="ml-2 text-lg font-extrabold text-[#721C24]">{value}/5</span> : null}
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {ANSWERS.map((a) => {
                        const st = ANSWER_STYLE[a];
                        const on = value === a;
                        return (
                          <button key={a} type="button" data-testid={`q${i}-${a}`} onClick={() => setAnswers({ ...answers, [q.id]: a })}
                            className={`flex min-h-[60px] items-center justify-center gap-2 rounded-xl border-2 px-2 py-2 text-base sm:text-lg font-bold transition active:scale-95 ${on ? `${st.on} shadow-lg` : st.off}`}>
                            <span className="text-2xl">{st.emoji}</span> {s[a]}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className={`rounded-3xl bg-white/95 p-4 shadow-2xl sm:p-6 ${isOther ? 'ring-4 ring-[#F4C430]' : ''}`}>
          <span className="text-lg font-semibold text-[#721C24]">{isOther ? `${s.suggestions} *` : s.comments}</span>
          <textarea id="manual-comments" data-testid="manual-comments" rows={isOther ? 5 : 3} value={form.message} placeholder={isOther ? s.suggestionsPh : s.commentsPh}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="mt-2 w-full rounded-xl border-2 border-[#E2E8F0] p-3 text-lg outline-none focus:border-[#721C24]" />
        </div>
        <div className="sticky bottom-0 z-30 -mx-3 border-t border-[#E8D5B7] bg-white/95 px-3 pt-3 shadow-[0_-8px_24px_rgba(0,0,0,0.18)] backdrop-blur sm:mx-0 sm:rounded-2xl" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
          <div className="flex gap-3">
            <button type="button" onClick={() => { setAnswers({}); setForm({ user_name: '', user_mobile: '', service: '', service_id: '', message: '' }); setMissing(false); }}
              className="h-14 flex-1 rounded-xl border-2 border-[#721C24] text-lg font-bold text-[#721C24]">{s.clear}</button>
            <button type="submit" disabled={submitting || (total === 0 && !waitingForService)} data-testid="manual-submit"
              className="h-14 flex-[2] rounded-xl bg-[#721C24] text-lg font-bold text-white shadow-lg disabled:opacity-60">{submitting ? s.submitting : s.submit}</button>
          </div>
        </div>
      </form>
    </div>
  );
}
