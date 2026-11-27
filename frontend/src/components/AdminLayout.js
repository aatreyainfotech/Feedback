import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { invalidateApiCache } from '../utils/api';
import { useEffect, useState } from 'react';
import { LayoutDashboard, Building2, Users, List, MessageSquare, MessageCircle, FileText, Settings, Menu, X, ShieldCheck, QrCode, ClipboardList, BarChart3, ListChecks } from 'lucide-react';
import ProSidebar from './ProSidebar';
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
    { key: 'dashboard',     group: 'Overview', path: '/admin/dashboard',          icon: LayoutDashboard, label: 'Dashboard' },
    { key: 'feedback',      group: 'Feedback', path: '/admin/feedback',           icon: MessageSquare,   label: 'Feedback' },
    { key: 'services',      group: 'Feedback', path: '/admin/feedback-questions', icon: ClipboardList,   label: 'Feedback Questions' },
    { key: 'whatsapp_logs', group: 'Feedback', path: '/admin/whatsapp-logs',      icon: MessageCircle,   label: 'WhatsApp Logs' },
    { key: 'reports',       group: 'Reports',  path: '/admin/reports',            icon: FileText,        label: 'Reports' },
    { key: 'reports',       group: 'Reports',  path: '/admin/question-report',    icon: ListChecks,      label: 'Question-wise Report' },
    { key: 'reports',       group: 'Reports',  path: '/admin/feedback-analytics', icon: BarChart3,       label: 'Feedback Analytics' },
    { key: 'temples',       group: 'Setup',    path: '/admin/temples',            icon: Building2,       label: 'Temples' },
    { key: 'officers',      group: 'Setup',    path: '/admin/officers',           icon: Users,           label: 'Officers' },
    { key: 'services',      group: 'Setup',    path: '/admin/services',           icon: List,            label: 'Services' },
    { key: 'administration',group: 'Setup',    path: '/admin/administration',     icon: Settings,        label: 'Administration' },
  ];

  const isSuperAdmin = authUser?.role === 'superadmin';
  const userPerms = Array.isArray(authUser?.permissions) ? authUser.permissions : [];
  const menuItems = isSuperAdmin
    ? [...allMenuItems]
    : allMenuItems.filter((item) => userPerms.length === 0 || userPerms.includes(item.key));

  if (isSuperAdmin) {
    menuItems.push({ key: 'qr_codes', group: 'Setup', path: '/admin/qr-codes', icon: QrCode, label: 'QR Codes' });
    menuItems.push({ key: 'super_admin', group: 'Setup', path: '/admin/super-admin', icon: ShieldCheck, label: 'Super Admin' });
  }
  const groups = ['Overview', 'Feedback', 'Reports', 'Setup'].map((title) => ({ title, items: menuItems.filter((m) => m.group === title) }));

  return (
    <div className="flex min-h-screen bg-[#4A1016]">
      {/* Mobile hamburger button */}
      <button
        className="md:hidden fixed top-4 right-4 z-50 bg-[#721C24] text-white p-2 rounded-lg shadow-lg print:hidden"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle menu"
      >
        {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
      </button>
      {sidebarOpen && <div className="md:hidden fixed inset-0 bg-black/50 z-30" onClick={() => setSidebarOpen(false)} />}

      <ProSidebar
        title="Temple Feedback"
        subtitle={isSuperAdmin ? 'Super Admin' : 'Admin Console'}
        templeName={!isSuperAdmin ? authUser?.temple_name : null}
        groups={groups}
        userName={authUser?.username || authUser?.email}
        userRole={isSuperAdmin ? 'Super Admin' : 'Temple Admin'}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col bg-[#FDFBF7]">
        <div className="print:hidden"><Header logo="/ts-logo.png" menuSpace /></div>
        <main
          className="flex-1 p-4 md:p-8 overflow-y-auto custom-scrollbar relative"
          style={{
            backgroundImage: 'url(https://images.pexels.com/photos/6416960/pexels-photo-6416960.jpeg?auto=compress&cs=tinysrgb&w=1920)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed'
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#FDFBF7]/90 to-[#FFF9E6]/85"></div>
          <div className="relative z-10">
            <Outlet />
          </div>
        </main>
        <div className="print:hidden"><Footer /></div>
      </div>
    </div>
  );
};

export default AdminLayout;