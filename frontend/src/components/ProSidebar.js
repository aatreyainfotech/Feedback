import { Link, useLocation } from 'react-router-dom';
import { LogOut, X, Landmark } from 'lucide-react';

/**
 * PRO sidebar for the Admin and Officer portals.
 * groups: [{ title, items: [{ path, icon, label }] }]
 */
const initials = (text) =>
  String(text || '?')
    .replace(/@.*/, '')
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?';

export default function ProSidebar({ title, subtitle, templeName, groups, userName, userRole, open, onClose, onLogout, logoutTestId = 'logout-button' }) {
  const location = useLocation();

  return (
    <aside
      className={`pro-sidebar fixed md:sticky top-0 md:top-0 inset-y-0 left-0 z-40 flex h-screen md:h-[calc(100vh)] w-[272px] shrink-0 flex-col text-white print:hidden
        transform transition-transform duration-300 ease-in-out ${open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}
    >
      {/* Brand */}
      <div className="relative px-5 pb-5 pt-6">
        <button onClick={onClose} className="absolute right-3 top-3 rounded-lg p-1.5 text-white/70 hover:bg-white/10 md:hidden" aria-label="Close menu">
          <X size={20} />
        </button>
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F6D365] to-[#D4A017] text-[#4A1016] shadow-lg shadow-black/30">
            <Landmark size={22} strokeWidth={2} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[15px] font-extrabold leading-tight tracking-tight">{title}</p>
            <p className="truncate text-[11px] font-medium uppercase tracking-[0.14em] text-[#F4C430]/80">{subtitle}</p>
          </div>
        </div>
        {templeName && (
          <div data-testid="admin-temple-name" className="mt-4 rounded-xl border border-[#F4C430]/25 bg-black/15 px-3 py-2 text-[13px] font-semibold leading-snug text-[#F8DE8B]">
            {templeName}
          </div>
        )}
      </div>

      <div className="mx-5 h-px bg-gradient-to-r from-transparent via-[#F4C430]/35 to-transparent" />

      {/* Menu */}
      <nav className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {groups.filter((g) => g.items.length).map((g) => (
          <div key={g.title}>
            <p className="mb-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.18em] text-white/45">{g.title}</p>
            <div className="space-y-0.5">
              {g.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={onClose}
                    data-testid={`menu-${item.label.toLowerCase().replace(/\s+/g, '-')}`}
                    className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition-colors ${
                      active ? 'bg-white text-[#721C24] shadow-md shadow-black/20' : 'text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    {active && <span className="absolute -left-3 top-2 bottom-2 w-1 rounded-r-full bg-[#F4C430]" />}
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                      active ? 'bg-[#721C24] text-[#F4C430]' : 'bg-white/[0.07] text-[#F4C430]/90 group-hover:bg-white/15'
                    }`}>
                      <Icon size={17} strokeWidth={1.8} />
                    </span>
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* User card */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-black/20 p-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F4C430] text-sm font-extrabold text-[#4A1016]">
            {initials(userName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold">{userName || 'User'}</p>
            <p className="truncate text-[11px] uppercase tracking-wider text-[#F4C430]/80">{userRole}</p>
          </div>
          <button
            onClick={onLogout}
            data-testid={logoutTestId}
            title="Logout"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/15 hover:text-white"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
