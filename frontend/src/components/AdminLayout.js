import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { invalidateApiCache } from '../utils/api';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Building2, Users, List, MessageSquare, MessageCircle, FileText, LogOut, Settings, Menu, X, ShieldCheck, QrCode, ClipboardList, BarChart3 } from 'lucide-react';
import Header from './Header';
import Footer from './Footer';

const AdminLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authUser, setAuthUser] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    let user = null;
    const userString = localStorage.getItem('user');

    if (userString) {
      try {
        user = JSON.parse(userString);
      } catch {
        user = null;
      }
    }

    if (user && user.user) {
      user = user.user;
    }

    const userRole = user?.role;

    if (!token || !user || (userRole !== 'admin' && userRole !== 'superadmin')) {
      navigate('/login');
      return;
    }
    setAuthUser(user);
  }, [navigate]);

  const handleLogout = () => {
    invalidateApiCache();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const allMenuItems = [
    { key: 'dashboard',     path: '/admin/dashboard',      icon: LayoutDashboard, label: 'Dashboard' },
    { key: 'temples',       path: '/admin/temples',        icon: Building2,       label: 'Temples' },
    { key: 'officers',      path: '/admin/officers',       icon: Users,           label: 'Officers' },
    { key: 'services',      path: '/admin/services',       icon: List,            label: 'Services' },
    { key: 'services',      path: '/admin/feedback-questions', icon: ClipboardList, label: 'Feedback Questions' },
    { key: 'feedback',      path: '/admin/feedback',       icon: MessageSquare,   label: 'Feedback' },
    { key: 'whatsapp_logs', path: '/admin/whatsapp-logs',  icon: MessageCircle,   label: 'WhatsApp Logs' },
    { key: 'reports',       path: '/admin/reports',        icon: FileText,        label: 'Reports' },
    { key: 'reports',       path: '/admin/feedback-analytics', icon: BarChart3,   label: 'Feedback Analytics' },
    { key: 'administration',path: '/admin/administration', icon: Settings,        label: 'Administration' },
  ];

  const isSuperAdmin = authUser?.role === 'superadmin';
  const userPerms = Array.isArray(authUser?.permissions) ? authUser.permissions : [];
  const menuItems = isSuperAdmin
    ? allMenuItems
    : allMenuItems.filter((item) => userPerms.length === 0 || userPerms.includes(item.key));

  if (isSuperAdmin) {
    menuItems.push({ key: 'qr_codes', path: '/admin/qr-codes', icon: QrCode, label: 'QR Codes' });
    menuItems.push({ key: 'super_admin', path: '/admin/super-admin', icon: ShieldCheck, label: 'Super Admin' });
  }

  return (
    <div className="flex flex-col min-h-screen bg-gradient-to-b from-[#721C24] to-[#4A1016]">
      <Header logo="/ts-logo.png" menuSpace />

      {/* Mobile hamburger button */}
      <button
        className="md:hidden fixed top-4 right-4 z-50 bg-[#721C24] text-white p-2 rounded-lg shadow-lg"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle menu"
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>

      {/* Mobile overlay backdrop */}
      {sidebarOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div className="flex flex-1">
        {/* Sidebar — overlay on mobile, always visible on md+ */}
        <aside className={`
          fixed md:relative inset-y-0 left-0 z-40
          w-64 flex flex-col p-6 text-white
          bg-gradient-to-b from-[#721C24] to-[#4A1016]
          transform transition-transform duration-300 ease-in-out
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          md:flex
        `}>
          <div className="mb-8 mt-12 md:mt-0">
            <h1 className="text-2xl font-bold text-[#F4C430]">Temple Admin</h1>
            <p className="text-sm text-white/70 mt-1">Feedback Management</p>
            {authUser?.role !== 'superadmin' && authUser?.temple_name && (
              <p data-testid="admin-temple-name" className="text-sm text-[#F4C430] font-semibold mt-2 leading-snug">{authUser.temple_name}</p>
            )}
          </div>

          <nav className="flex-1 space-y-2 custom-scrollbar overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  data-testid={`menu-${item.label.toLowerCase().replace(' ', '-')}`}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-300 ${
                    isActive
                      ? 'bg-white/20 shadow-lg scale-105'
                      : 'hover:bg-white/10'
                  }`}
                >
                  <Icon size={20} strokeWidth={1.5} />
                  <span className="font-medium">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <button
            onClick={handleLogout}
            data-testid="logout-button"
            className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-white/10 transition-all duration-300 mt-4"
          >
            <LogOut size={20} strokeWidth={1.5} />
            <span className="font-medium">Logout</span>
          </button>
        </aside>

        {/* Main Content with Temple Background */}
        <main
          className="flex-1 rounded-tl-[2.5rem] p-4 md:p-8 overflow-y-auto custom-scrollbar relative"
          style={{
            backgroundImage: 'url(https://images.pexels.com/photos/6416960/pexels-photo-6416960.jpeg?auto=compress&cs=tinysrgb&w=1920)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed'
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#FDFBF7]/85 to-[#FFF9E6]/80 rounded-tl-[2.5rem]"></div>
          <div className="relative z-10">
            <Outlet />
          </div>
        </main>
      </div>

      <Footer />
    </div>
  );
};

export default AdminLayout;