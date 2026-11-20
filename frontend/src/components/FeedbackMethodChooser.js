import { Video, ClipboardList, ChevronRight, Languages } from 'lucide-react';
import { API } from '../utils/api';
import { LANGS, t } from '../utils/feedbackI18n';

// First screen of the feedback form: Video Feedback or Manual Feedback, with the language switch.
export default function FeedbackMethodChooser({ temple, lang, onLang, onPick }) {
  const s = t(lang);
  const Card = ({ kind, icon: Icon, title, sub, points, tone }) => (
    <button
      type="button"
      onClick={() => onPick(kind)}
      data-testid={`method-${kind}`}
      className="group relative w-full overflow-hidden rounded-3xl bg-white p-4 sm:p-7 text-left shadow-2xl ring-2 ring-transparent transition hover:-translate-y-1 hover:ring-[#F4C430] active:scale-[0.98]"
    >
      <span className={`pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-15 ${tone}`} />
      <div className="relative flex items-center gap-4 sm:gap-5">
        <span className={`flex h-14 w-14 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg ${tone}`}>
          <Icon className="h-8 w-8 sm:h-11 sm:w-11" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[19px] sm:text-3xl font-extrabold text-[#721C24] leading-snug">{title}</p>
          <p className="mt-0.5 text-[13px] sm:text-lg leading-snug text-[#4A5568]">{sub}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {points.map((p) => (
              <span key={p} className="rounded-full bg-[#FDF2E9] px-2 py-0.5 text-[11px] sm:text-sm font-semibold text-[#721C24]">{p}</span>
            ))}
          </div>
        </div>
        <span className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full bg-[#721C24] text-white transition group-hover:translate-x-1">
          <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
        </span>
      </div>
    </button>
  );

  return (
    <div className="relative z-10 container mx-auto px-3 py-5 sm:px-4 sm:py-12 page-container">
      <div className="mx-auto max-w-3xl text-center">
        <p className="text-xs sm:text-base font-bold tracking-[0.3em] text-[#F4C430]">{s.templeFeedback}</p>
        <h1 className="mt-1.5 text-[26px] sm:text-5xl font-extrabold leading-tight text-white drop-shadow">{s.matters}</h1>
        <p className="mt-1.5 text-sm sm:text-xl text-white/90">{s.thanks}</p>

        {temple && (
          <div className="mt-4 flex w-full items-center gap-3 rounded-2xl border-2 border-[#F4C430] bg-white/95 px-3 py-2.5 shadow-2xl sm:mx-auto sm:inline-flex sm:w-auto sm:px-6 sm:py-3">
            {temple.logo_path && (
              <img src={`${API}/files/${temple.logo_path}`} alt="" className="h-12 w-12 sm:h-16 sm:w-16 shrink-0 rounded-lg border-2 border-[#721C24] object-contain" />
            )}
            <div className="text-left">
              <p className="text-base sm:text-2xl font-bold leading-snug text-[#721C24]">{temple.name}</p>
              {temple.location && <p className="text-sm text-[#4A5568]">{temple.location}</p>}
            </div>
          </div>
        )}

        <div className="mx-auto mt-4 grid w-full max-w-md grid-cols-[auto_1fr_1fr_1fr] items-center gap-1 rounded-full bg-black/35 p-1 ring-1 ring-white/20 sm:mt-6" role="group" aria-label={s.language}>
          <Languages className="ml-2 mr-1 h-5 w-5 text-[#F4C430]" />
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => onLang(l.code)}
              data-testid={`lang-${l.code}`}
              className={`rounded-full px-2 py-2 text-sm sm:text-base font-bold transition ${lang === l.code ? 'bg-[#F4C430] text-[#721C24] shadow' : 'text-white hover:bg-white/15'}`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mx-auto mt-6 max-w-3xl sm:mt-8">
        <p className="mb-3 text-center text-lg sm:text-2xl font-bold text-white">{s.selectMethod}</p>
        <div className="grid gap-3 sm:gap-5">
          <Card kind="video" icon={Video} title={s.video} sub={s.videoSub} points={s.videoPoints} tone="bg-gradient-to-br from-[#A3233A] to-[#721C24]" />
          <Card kind="manual" icon={ClipboardList} title={s.manual} sub={s.manualSub} points={s.manualPoints} tone="bg-gradient-to-br from-emerald-600 to-teal-800" />
        </div>
        <p className="mt-5 text-center text-sm sm:text-base font-semibold text-white/85">{s.available}</p>
      </div>
    </div>
  );
}
