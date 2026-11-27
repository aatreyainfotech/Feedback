/**
 * PRO page header used on every Admin / Officer page:
 * small section label, icon tile, title, one-line description and optional action buttons on the right.
 */
export default function PageHeader({ section, icon: Icon, title, subtitle, actions, children }) {
  return (
    <div className="page-header mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        {Icon && (
          <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B2330] to-[#4A1016] text-[#F4C430] shadow-lg shadow-[#721C24]/25 sm:flex">
            <Icon size={26} strokeWidth={1.8} />
          </span>
        )}
        <div className="min-w-0">
          {section && <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#B45309]">{section}</p>}
          <h1 className="pro-title truncate">{title}</h1>
          {subtitle && <p className="mt-0.5 text-sm text-slate-500 sm:text-[15px]">{subtitle}</p>}
        </div>
      </div>
      {(actions || children) && <div className="flex flex-wrap items-center gap-2 print:hidden">{actions || children}</div>}
    </div>
  );
}

/** Just the title block (icon, section, title, description) for pages that keep their own action buttons. */
export function PageTitle({ section, icon: Icon, title, subtitle }) {
  return (
    <div className="page-header flex min-w-0 items-center gap-4">
      {Icon && (
        <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B2330] to-[#4A1016] text-[#F4C430] shadow-lg shadow-[#721C24]/25 sm:flex">
          <Icon size={26} strokeWidth={1.8} />
        </span>
      )}
      <div className="min-w-0">
        {section && <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#B45309]">{section}</p>}
        <h1 className="pro-title">{title}</h1>
        {subtitle && <div className="mt-0.5 max-w-3xl text-sm text-slate-500 sm:text-[15px]">{subtitle}</div>}
      </div>
    </div>
  );
}
