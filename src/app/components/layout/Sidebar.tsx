import { NavLink, useLocation } from 'react-router';
import {
  MessageSquare,
  CalendarX,
  FileCheck,
  Users,
  Send,
  CheckCircle,
  CalendarCheck,
  AlertTriangle,
  LayoutDashboard,
  X,
  Activity,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Role } from '../../types';

const navItems: { path: string; label: string; icon: typeof LayoutDashboard; roles: Role[]; adminLabel?: string }[] = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, roles: ['physician', 'admin', 'staff'] },
  { path: '/chat-leave', label: 'Leave Request', icon: MessageSquare, roles: ['physician'] },
  { path: '/schedule-cancellation', label: 'Schedule Cancellation', icon: CalendarX, roles: ['admin', 'staff'] },
  { path: '/leave-creation', label: 'Leave Creation', icon: FileCheck, roles: ['physician', 'admin'], adminLabel: 'Physician Leave List' },
  { path: '/replacement-discovery', label: 'AI Replacement', icon: Users, roles: ['admin'] },
  { path: '/outreach', label: 'Automated Outreach', icon: Send, roles: ['admin'] },
  { path: '/acceptance', label: 'Acceptance Handling', icon: CheckCircle, roles: ['admin', 'staff'] },
  { path: '/schedule-update', label: 'Schedule Update', icon: CalendarCheck, roles: ['physician', 'admin', 'staff'] },
  { path: '/failure-handling', label: 'Failure Handling', icon: AlertTriangle, roles: ['admin'] },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: Props) {
  const { role } = useApp();
  const filteredNav = navItems.filter(item => item.roles.includes(role));

  return (
    <>
      {/* Overlay for mobile */}
      {open && (
        <div
          className="fixed inset-0 bg-black/30 z-20 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full z-30 flex flex-col bg-slate-900 transition-transform duration-300
          ${open ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:z-auto`}
        style={{ width: 240 }}
      >
        {/* Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center">
              <Activity className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white text-sm font-semibold leading-tight">ShiftAI</p>
              <p className="text-teal-400 text-xs">Healthcare Suite</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
          {filteredNav.map(({ path, label, icon: Icon, adminLabel }) => (
            <NavLink
              key={path}
              to={path}
              end={path === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors relative group ${
                  isActive
                    ? 'bg-teal-500/20 text-teal-400 font-medium'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1 truncate">{role === 'admin' && adminLabel ? adminLabel : label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Compliance Badge */}
        <div className="px-4 py-3 border-t border-slate-700/50">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <div className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>HIPAA / GDPR Compliant</span>
          </div>
        </div>
      </aside>
    </>
  );
}
