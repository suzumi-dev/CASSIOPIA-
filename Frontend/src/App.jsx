import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BloomApp } from './BloomApp.jsx';
import { StaffGuidelinesPage } from './pages/StaffGuidelinesPage.jsx';
import { StaffCasePage } from './pages/StaffCasePage.jsx';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<BloomApp />} />
        <Route path="/staff/guidelines" element={<StaffGuidelinesPage />} />
        <Route path="/staff/case" element={<StaffCasePage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </HashRouter>
  );
}
