import { useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

const pageTitles: Record<string, string> = {
  '/': 'Dashboard',
  '/chat-leave': 'Chat-Based Leave Request',
  '/schedule-cancellation': 'Schedule Cancellation View',
  '/leave-creation': 'Leave / Off-Time Creation',
  '/replacement-discovery': 'AI Replacement Discovery',
  '/outreach': 'Automated Outreach',
  '/acceptance': 'Acceptance Handling',
  '/schedule-update': 'Schedule Update',
  '/notifications': 'Notifications Panel',
  '/failure-handling': 'Failure Handling',
};

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const title = pageTitles[location.pathname] ?? 'ShiftAI';

  return (
    <div className="flex h-screen w-full bg-slate-50 overflow-hidden">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Header onMenuClick={() => setSidebarOpen(true)} title={title} />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
