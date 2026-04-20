import { useState, useRef, useEffect } from 'react';
import { Menu, Bell, CheckCircle, AlertTriangle, Users, Calendar, Clock, Check, CheckCheck, Shield, User, Lock, Trash2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { physicians } from '../../data/mockData';
import { PhysicianAvatar } from '../shared/PhysicianAvatar';
import type { Notification } from '../../types';

const notifConfig: Record<string, { icon: typeof Bell; color: string; bg: string; border: string; label: string }> = {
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

function NotifItem({ notif, onRead, onDelete }: { notif: Notification; onRead: (id: string) => void; onDelete: (id: string) => void }) {
  const config = notifConfig[notif.type] ?? notifConfig.admin_summary;
  const Icon = config.icon;
  const session = notif.sessionId ? { id: notif.sessionId } : null;
  const replacement = notif.replacementId ? physicians.find(p => p.id === notif.replacementId) : null;

  return (
    <div className={`group p-3 border-b border-slate-100 last:border-b-0 hover:bg-slate-50/50 transition-colors ${!notif.read ? 'bg-blue-50/40' : ''}`}>
      <div className="flex items-start gap-2.5">
        <div className={`w-7 h-7 ${config.bg} rounded-lg flex items-center justify-center shrink-0 mt-0.5`}>
          <Icon className={`w-3.5 h-3.5 ${config.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <p className={`text-xs ${!notif.read ? 'font-semibold text-slate-900' : 'font-medium text-slate-700'}`}>{notif.title}</p>
                {!notif.read && <div className="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0" />}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{notif.message}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
              {!notif.read && (
                <button
                  onClick={() => onRead(notif.id)}
                  title="Mark as read"
                  className="w-6 h-6 rounded-md bg-slate-100 hover:bg-teal-100 hover:text-teal-600 flex items-center justify-center transition-colors text-slate-400"
                >
                  <Check className="w-3 h-3" />
                </button>
              )}
              <button
                onClick={() => onDelete(notif.id)}
                title="Delete notification"
                className="w-6 h-6 rounded-md bg-slate-100 hover:bg-red-100 hover:text-red-600 flex items-center justify-center transition-colors text-slate-400"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {session && (
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <Calendar className="w-2.5 h-2.5" />
                {session.id.replace('session-', '#')}
              </span>
            )}
            {replacement && (
              <div className="flex items-center gap-1">
                <PhysicianAvatar physicianId={replacement.id} size="sm" />
                <span className="text-xs text-slate-500">{replacement.name}</span>
              </div>
            )}
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <Clock className="w-2.5 h-2.5" />
              {formatTimestamp(notif.timestamp)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

interface Props {
  onMenuClick: () => void;
  title: string;
}

export function Header({ onMenuClick, title }: Props) {
  const { role, setRole, notifications, markNotificationRead, markAllNotificationsRead, deleteNotification, clearAllNotifications } = useApp();
  const [showNotifs, setShowNotifs] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filter notifications by role
  const roleNotifications = notifications.filter(n => n.recipientRole === role);
  const unreadCount = roleNotifications.filter(n => !n.read).length;

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowNotifs(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200 shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="lg:hidden text-slate-500 hover:text-slate-700"
        >
          <Menu className="w-5 h-5" />
        </button>
        <h1 className="text-slate-800 text-base">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {/* Role Selector */}
        <select
          value={role}
          onChange={e => setRole(e.target.value as 'physician' | 'admin' | 'staff')}
          className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 bg-slate-50 text-slate-600 outline-none"
        >
          <option value="physician">Physician</option>
          <option value="admin">Admin</option>
        </select>

        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowNotifs(prev => !prev)}
            className="relative p-2 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition-colors"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 bg-red-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="absolute right-0 top-full mt-2 w-96 bg-white rounded-xl shadow-xl border border-slate-200 overflow-hidden z-50 flex flex-col" style={{ maxHeight: '30rem' }}>
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-800">Notifications</p>
                  {unreadCount > 0 && (
                    <span className="bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5 leading-none">{unreadCount}</span>
                  )}
                </div>
                <button
                  onClick={() => setShowNotifs(false)}
                  className="w-6 h-6 rounded-md hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Actions bar */}
              {roleNotifications.length > 0 && (
                <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/50">
                  {unreadCount > 0 ? (
                    <button
                      onClick={markAllNotificationsRead}
                      className="text-xs text-teal-600 hover:text-teal-700 flex items-center gap-1 font-medium transition-colors"
                    >
                      <CheckCheck className="w-3.5 h-3.5" />
                      Mark all as read
                    </button>
                  ) : (
                    <span className="text-xs text-slate-400">All caught up</span>
                  )}
                  <button
                    onClick={clearAllNotifications}
                    className="text-xs text-red-500 hover:text-red-600 flex items-center gap-1 font-medium transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear all
                  </button>
                </div>
              )}

              {/* Notification list */}
              <div className="overflow-y-auto flex-1">
                {roleNotifications.length === 0 ? (
                  <div className="p-8 text-center">
                    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Bell className="w-5 h-5 text-slate-400" />
                    </div>
                    <p className="text-sm font-medium text-slate-600">No notifications</p>
                    <p className="text-xs text-slate-400 mt-1">You're all caught up!</p>
                  </div>
                ) : (
                  roleNotifications.map(notif => (
                    <NotifItem key={notif.id} notif={notif} onRead={markNotificationRead} onDelete={deleteNotification} />
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}