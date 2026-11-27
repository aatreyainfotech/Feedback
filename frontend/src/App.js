import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import "./App.css";

import Login from "./pages/Login";
import AdminDashboard from "./pages/AdminDashboard";
import Temples from "./pages/Temples";
import Officers from "./pages/Officers";
import Services from "./pages/Services";
import FeedbackQuestions from "./pages/FeedbackQuestions";
import QuestionReport from './pages/QuestionReport';
import FeedbackAnalytics from "./pages/FeedbackAnalytics";
import FeedbackMonitoring from "./pages/FeedbackMonitoring";
import WhatsAppLogs from "./pages/WhatsAppLogs";
import Reports from "./pages/Reports";
import Administration from "./pages/Administration";
import SuperAdmin from "./pages/SuperAdmin";
import TempleQrCodes from "./pages/TempleQrCodes";
import OfficerDashboard from "./pages/OfficerDashboard";
import DisplayScreen from "./pages/DisplayScreen";
import PublicFeedbackSubmit from "./pages/PublicFeedbackSubmit";
import TempleSetup from "./pages/TempleSetup";
import AdminLayout from "./components/AdminLayout";
import OfficerLayout from "./components/OfficerLayout";
import KioskLayout from "./components/KioskLayout";
import { Toaster } from "./components/ui/sonner";

// The Android tablet app (Capacitor) serves its own copy of the site from https://localhost.
const isTabletApp = () => Boolean(window.Capacitor?.isNativePlatform?.()) || window.location.hostname === 'localhost';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Routes>
          {/* After a reboot a registered tablet goes straight back to the kiosk. On the website
              (https://fb.aatreya.org) an unregistered browser opens the login, not the tablet setup. */}
          <Route
            path="/"
            element={<Navigate to={localStorage.getItem('registered_temple') ? '/submit-feedback' : (isTabletApp() ? '/setup-temple' : '/login')} replace />}
          />
          <Route path="/login" element={<Login />} />
          {/* Old officer bookmarks land on the shared login */}
          <Route path="/officer/login" element={<Navigate to="/login" replace />} />
          
          {/* Temple QR code: devotees give feedback on their own phone, outside the kiosk */}
          <Route path="/feedback/:templeId" element={<PublicFeedbackSubmit />} />
          <Route path="/f/:templeId" element={<PublicFeedbackSubmit />} />
          <Route path="/t/:templeId" element={<PublicFeedbackSubmit />} />

          {/* Temple Setup (Tablet Registration) */}
          <Route path="/setup-temple" element={<TempleSetup />} />
          
          {/* Kiosk pages: idle tablets show the Super Admin's screensaver media */}
          <Route element={<KioskLayout />}>
            {/* Public Feedback Submission */}
            <Route path="/submit-feedback" element={<PublicFeedbackSubmit />} />

            {/* Display Screen */}
            <Route path="/display" element={<DisplayScreen />} />
          </Route>

          {/* Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="temples" element={<Temples />} />
            <Route path="officers" element={<Officers />} />
            <Route path="services" element={<Services />} />
            <Route path="feedback" element={<FeedbackMonitoring />} />
            <Route path="whatsapp-logs" element={<WhatsAppLogs />} />
            <Route path="reports" element={<Reports />} />
            <Route path="feedback-questions" element={<FeedbackQuestions />} />
            <Route path="feedback-analytics" element={<FeedbackAnalytics />} />
            <Route path="question-report" element={<QuestionReport />} />
            <Route path="administration" element={<Administration />} />
            <Route path="super-admin" element={<SuperAdmin />} />
            <Route path="qr-codes" element={<TempleQrCodes />} />
          </Route>
          
          {/* Officer Routes */}
          <Route path="/officer" element={<OfficerLayout />}>
            <Route index element={<Navigate to="/officer/dashboard" replace />} />
            <Route path="dashboard" element={<OfficerDashboard />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </div>
  );
}

export default App;