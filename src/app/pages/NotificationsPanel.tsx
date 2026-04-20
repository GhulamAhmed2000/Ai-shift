import { motion, AnimatePresence } from 'motion/react';
import {
  CheckCircle,
  AlertTriangle,
  Users,
  Calendar,
  Clock,
  Check,
  Shield,
  User,
  Lock,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';
import type { Notification } from '../types';
import { PhysicianAvatar } from '../components/shared/PhysicianAvatar';

const notifConfig = {
  leave_confirmed: { icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-200', label: 'Leave Confirmed' },
  replacement_assigned: { icon: Users, color: 'text-blue-600', bg: 'bg-blue-50', border: 'border-blue-200', label: 'Replacement Assigned' },
  assignment_confirmation: { icon: Calendar, color: 'text-violet-600', bg: 'bg-violet-50', border: 'border-violet-200', label: 'Session Assigned' },
  admin_summary: { icon: Shield, color: 'text-slate-600', bg: 'bg-slate-50', border: 'border-slate-200', label: 'Admin Summary' },
  slot_filled: { icon: Lock, color: 'text-purple-600', bg: 'bg-purple-50', border: 'border-purple-200', label: 'Slot Filled' },
  escalation: { icon: AlertTriangle, color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', label: 'Escalation' },
  retry_needed: { icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50', border: 'border-amber-200', label: 'Retry Needed' },
  manual_assign: { icon: User, color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', label: 'Manual Assign' },
};

function formatTimestamp(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' · ' + d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function NotifCard({ notif, onRead }: { notif: Notification; onRead: (id: string) => void }) {
  const config = notifConfig[notif.type] ?? notifConfig.admin_summary;
  const Icon = config.icon;
  const session = notif.sessionId ? { id: notif.sessionId } : null;
  const replacement = notif.replacementId ? physicians.find(p => p.id === notif.replacementId) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`bg-white rounded-xl border shadow-sm overflow-hidden transition-all ${
        !notif.read ? `${config.border} ring-1 ring-inset ring-current/10` : 'border-slate-200'
      }`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <div className={`w-9 h-9 ${config.bg} rounded-xl flex items-center justify-center shrink-0`}>
            <Icon className={`w-4 h-4 ${config.color}`} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-medium text-slate-800 text-sm">{notif.title}</p>
                  {!notif.read && (
                    <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
                  )}
                  <span className={`text-xs px-1.5 py-0.5 rounded-full border ${config.bg} ${config.color} ${config.border}`}>
                    {config.label}
                  </span>
                </div>
                <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">{notif.message}</p>
              </div>
              {!notif.read && (
                <button
                  onClick={() => onRead(notif.id)}
                  className="shrink-0 w-6 h-6 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors"
                >
                  <Check className="w-3 h-3 text-slate-500" />
                </button>
              )}
            </div>

            {/* Details */}
            <div className="mt-2 flex flex-wrap gap-3">
              {session && (
                <span className="text-xs text-slate-400 flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Session: {session.id.replace('session-', '#')}
                </span>
              )}
              {replacement && (
                <div className="flex items-center gap-1.5">
                  <PhysicianAvatar physicianId={replacement.id} size="sm" />
                  <span className="text-xs text-slate-500">{replacement.name}</span>
                </div>
              )}
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatTimestamp(notif.timestamp)}
              </span>
            </div>

            {/* Recipient badge */}
            <div className="mt-2">
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                notif.recipientRole === 'physician' ? 'bg-teal-50 text-teal-600 border border-teal-200' :
                notif.recipientRole === 'admin' ? 'bg-slate-100 text-slate-600 border border-slate-200' :
                'bg-purple-50 text-purple-600 border border-purple-200'
              }`}>
                For: {notif.recipientRole.charAt(0).toUpperCase() + notif.recipientRole.slice(1)}
                {notif.recipientId && ` – ${physicians.find(p => p.id === notif.recipientId)?.name ?? notif.recipientId}`}
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default function NotificationsPanel() {
  const { notifications, markNotificationRead } = useApp();

  return (
    <div className="p-5 max-w-3xl mx-auto space-y-3">
      <AnimatePresence>
        {notifications.map(notif => (
          <NotifCard key={notif.id} notif={notif} onRead={markNotificationRead} />
        ))}
      </AnimatePresence>
    </div>
  );
}
