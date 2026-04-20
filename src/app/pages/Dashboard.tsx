import { useNavigate } from 'react-router';
import {
  MessageSquare,
  CalendarX,
  CheckCircle,
  AlertTriangle,
  Clock,
  ArrowRight,
  Zap,
  Activity,
  Users,
  FileText,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';
import { StatusBadge } from '../components/shared/StatusBadge';

export default function Dashboard() {
  const navigate = useNavigate();
  const { sessions, leaveRequests, role } = useApp();
  const isAdmin = role === 'admin';

  const todaySessions = sessions.filter(s => s.date === '2026-04-16');
  const pendingCount = todaySessions.filter(s => s.status === 'pending_replacement').length;
  const confirmedCount = todaySessions.filter(s => s.status === 'confirmed').length;
  const unresolvedCount = todaySessions.filter(s => s.status === 'unresolved').length;
  const escalatedCount = todaySessions.filter(s => s.status === 'escalated' || s.status === 'unresolved').length;

  const activePhysicians = physicians.filter(p => p.department !== 'Admin' && p.isAvailable).length;
  const totalPhysicians = physicians.filter(p => p.department !== 'Admin').length;
  const pendingLeaves = leaveRequests.filter(l => l.status === 'pending').length;
  const totalLeaves = leaveRequests.length;

  const physicianStats = [
    { label: "Today's Sessions", value: todaySessions.length, icon: CalendarX, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Pending Replacement', value: pendingCount, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Confirmed', value: confirmedCount, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Unresolved', value: unresolvedCount, icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50' },
  ];

  const adminStats = [
    { label: 'Active Physicians', value: `${activePhysicians}/${totalPhysicians}`, icon: Users, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Pending Replacement', value: pendingCount, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Escalations', value: escalatedCount, icon: ShieldAlert, color: 'text-red-600', bg: 'bg-red-50' },
    { label: 'Leave Requests', value: `${pendingLeaves}/${totalLeaves}`, icon: FileText, color: 'text-violet-600', bg: 'bg-violet-50' },
  ];

  const stats = isAdmin ? adminStats : physicianStats;

  return (
    <div className="p-5 space-y-6 max-w-5xl mx-auto">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-600 to-teal-800 text-white p-6">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 right-8 w-32 h-32 rounded-full bg-white" />
          <div className="absolute -bottom-8 right-32 w-48 h-48 rounded-full bg-white" />
        </div>
        <div className="relative">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-teal-200 text-sm mb-1">{isAdmin ? 'Admin Control Center' : 'AI-Powered System'}</p>
              <h1 className="text-white mb-2">
                {isAdmin ? 'Shift Operations Overview' : 'Shift Cancellation & Auto-Replacement'}
              </h1>
              <p className="text-teal-100 text-sm max-w-md">
                {isAdmin
                  ? 'Monitor physician coverage, review escalations, and keep today\'s schedule running smoothly.'
                  : 'Intelligent shift management powered by AI. Submit a leave request with one message — the system handles the rest.'}
              </p>
            </div>
            <div className="hidden md:flex items-center gap-2 bg-white/10 rounded-xl px-4 py-3">
              <Zap className="w-4 h-4 text-teal-300" />
              <span className="text-sm text-white">AI Active</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 mt-5">
            {isAdmin ? (
              <>
                <button
                  onClick={() => navigate('/failure-handling')}
                  className="flex items-center gap-2 bg-white text-teal-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-50 transition-colors"
                >
                  <ShieldAlert className="w-4 h-4" />
                  Review Escalations
                </button>
                <button
                  onClick={() => navigate('/schedule-update')}
                  className="flex items-center gap-2 bg-teal-700/60 text-white px-4 py-2 rounded-lg text-sm hover:bg-teal-700/80 transition-colors"
                >
                  <Activity className="w-4 h-4" />
                  View Schedule
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => navigate('/chat-leave')}
                  className="flex items-center gap-2 bg-white text-teal-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-50 transition-colors"
                >
                  <MessageSquare className="w-4 h-4" />
                  Request Leave
                </button>
                <button
                  onClick={() => navigate('/schedule-update')}
                  className="flex items-center gap-2 bg-teal-700/60 text-white px-4 py-2 rounded-lg text-sm hover:bg-teal-700/80 transition-colors"
                >
                  <Activity className="w-4 h-4" />
                  View Schedule
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className="bg-white rounded-xl p-4 border border-slate-200 shadow-sm">
            <div className={`w-9 h-9 ${stat.bg} rounded-lg flex items-center justify-center mb-3`}>
              <stat.icon className={`w-4 h-4 ${stat.color}`} />
            </div>
            <p className="text-2xl font-semibold text-slate-800">{stat.value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{stat.label}</p>
          </div>
        ))}
      </div>

      <div>
        {/* Today's Sessions */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 className="text-slate-800">Today's Sessions — Apr 16</h3>
            <button onClick={() => navigate('/schedule-cancellation')} className="text-teal-600 text-xs flex items-center gap-1 hover:text-teal-700">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          <div className="divide-y divide-slate-50">
            {todaySessions.map(session => (
              <div key={session.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-700">{session.type}</p>
                  <p className="text-xs text-slate-400">{session.startTime} – {session.endTime} · {session.location}</p>
                </div>
                <StatusBadge type="session" status={session.status} />
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
}
