import { Outlet, useNavigate } from 'react-router-dom';
import { invalidateApiCache } from '../utils/api';
import { useEffect, useState } from 'react';
import { Menu, X, ClipboardCheck } from 'lucide-react';
import ProSidebar from './ProSidebar';
import Header from './Header';
import Footer from './Footer';

const OfficerLayout = () => {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

    if (!token || !user || userRole !== 'officer') {
      navigate('/login');
    }
  }, [navigate]);

  const handleLogout = () => {
    invalidateApiCache();
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  const groups = [{ title: 'Officer', items: [{ path: '/officer/dashboard', icon: ClipboardCheck, label: 'My Feedback' }] }];

  return (
    <div className="flex min-h-screen bg-[#4A1016]">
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
        subtitle="Officer Portal"
        templeName={user.officer?.temple_name}
        groups={groups}
        userName={user.officer?.name || user.email}
        userRole={user.officer?.role || 'Officer'}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
        logoutTestId="officer-logout-button"
      />

      <div className="flex min-w-0 flex-1 flex-col bg-[#F6F2EC]">
        <div className="print:hidden"><Header logo="/ts-logo.png" menuSpace /></div>
        <main className="admin-shell relative flex-1 overflow-y-auto p-4 custom-scrollbar md:p-8">
          <div className="relative z-10 mx-auto max-w-[1500px]">
            <Outlet />
          </div>
        </main>
        <div className="print:hidden"><Footer /></div>
      </div>
    </div>
  );
};

export default OfficerLayout;