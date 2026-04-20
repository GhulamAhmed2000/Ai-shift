import { useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarCheck,
  RefreshCw,
  Filter,
  Lock,
  User,
  Clock,
  MapPin,
  Users,
  ChevronLeft,
  ChevronRight,
  Wifi,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';
import { StatusBadge } from '../components/shared/StatusBadge';
import { PhysicianAvatar } from '../components/shared/PhysicianAvatar';

const hours = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'];

const sessionColors: Record<string, string> = {
  scheduled: 'bg-blue-100 border-blue-300 text-blue-700',
  pending_replacement: 'bg-amber-100 border-amber-300 text-amber-700',
  confirmed: 'bg-emerald-100 border-emerald-300 text-emerald-700',
  unresolved: 'bg-red-100 border-red-300 text-red-700',
  cancelled: 'bg-slate-100 border-slate-300 text-slate-500',
};

export default function ScheduleUpdate() {
  const { sessions, role } = useApp();
  const [view, setView] = useState<'list' | 'timeline'>('list');
  const [lastUpdated] = useState('just now');

  const todaySessions = sessions.filter(s => s.date === '2026-04-16');
  const allSessions = sessions;

  return (
    <div className="p-5 max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center">
              <CalendarCheck className="w-5 h-5 text-emerald-600" />
            </div>
            <div>
              <h2 className="text-slate-800">Master Schedule</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <p className="text-xs text-emerald-600">Live · Updated {lastUpdated}</p>
                <Wifi className="w-3 h-3 text-emerald-500" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex border border-slate-200 rounded-lg overflow-hidden text-sm">
              <button
                onClick={() => setView('list')}
                className={`px-4 py-1.5 transition-colors ${view === 'list' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                List
              </button>
              <button
                onClick={() => setView('timeline')}
                className={`px-4 py-1.5 transition-colors ${view === 'timeline' ? 'bg-slate-800 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                Timeline
              </button>
            </div>
            <button className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 rounded-lg text-sm text-slate-600 hover:bg-slate-50 transition-colors">
              <RefreshCw className="w-3.5 h-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-3">
        {[
          { status: 'scheduled', label: 'Scheduled' },
          { status: 'pending_replacement', label: 'Pending Replacement' },
          { status: 'confirmed', label: 'Confirmed (Replaced)' },
          { status: 'unresolved', label: 'Unresolved' },
        ].map(({ status, label }) => (
          <div key={status} className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs ${sessionColors[status]}`}>
            <div className={`w-2 h-2 rounded-full ${
              status === 'scheduled' ? 'bg-blue-400' :
              status === 'pending_replacement' ? 'bg-amber-400' :
              status === 'confirmed' ? 'bg-emerald-400' :
              'bg-red-400'
            }`} />
            {label}
          </div>
        ))}
      </div>

      {/* Date Navigator */}
      <div className="flex items-center gap-3 bg-white rounded-xl border border-slate-200 px-5 py-3 shadow-sm">
        <button className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="flex gap-2 flex-1 justify-center flex-wrap">
          {['Apr 15', 'Apr 16', 'Apr 17', 'Apr 18', 'Apr 19'].map((date, i) => (
            <button
              key={date}
              className={`px-4 py-1.5 rounded-lg text-sm transition-colors ${
                i === 1 ? 'bg-teal-500 text-white font-medium' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span className={i === 1 ? 'text-teal-100 mr-1 text-xs' : 'hidden'}>TODAY</span>
              {date}
            </button>
          ))}
        </div>
        <button className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 transition-colors">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {view === 'list' ? (
        /* List View */
        <div className="space-y-3">
          {/* Dr. Chen affected sessions */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 bg-slate-50 flex items-center gap-3">
              <PhysicianAvatar physicianId="dr-chen" size="sm" />
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-700">Dr. Sarah Chen</p>
                <p className="text-xs text-slate-400">Cardiology · On Leave Apr 16</p>
              </div>
              <span className="text-xs bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full">On Leave</span>
            </div>
            <div className="divide-y divide-slate-50">
              {todaySessions.filter(s => s.physicianId === 'dr-chen').map((session, i) => (
                <motion.div
                  key={session.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className="flex items-center gap-4 px-5 py-4"
                >
                  <div className={`w-1 h-12 rounded-full ${
                    session.status === 'confirmed' ? 'bg-emerald-400' :
                    session.status === 'unresolved' ? 'bg-red-400' :
                    session.status === 'pending_replacement' ? 'bg-amber-400' :
                    'bg-blue-400'
                  }`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-slate-800">{session.type}</p>
                      {session.status === 'confirmed' && session.replacementPhysicianId && (
                        <span className="text-xs bg-emerald-50 text-emerald-600 border border-emerald-200 px-1.5 py-0.5 rounded-full flex items-center gap-1">
                          <RefreshCw className="w-2.5 h-2.5" />
                          Replaced
                        </span>
                      )}
                      {session.status === 'unresolved' && (
                        <span className="text-xs bg-red-50 text-red-600 border border-red-200 px-1.5 py-0.5 rounded-full">
                          Needs Manual Assignment
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-400 mt-1">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{session.startTime} – {session.endTime}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{session.location}</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{session.patientCount} patients</span>
                    </div>
                    {session.replacementPhysicianId && (
                      <div className="flex items-center gap-2 mt-2">
                        <PhysicianAvatar physicianId={session.replacementPhysicianId} size="sm" showName showRole />
                        <Lock className="w-3 h-3 text-teal-400" />
                      </div>
                    )}
                  </div>
                  <StatusBadge type="session" status={session.status} size="md" />
                </motion.div>
              ))}
            </div>
          </div>

          {/* Dr. Johnson added sessions */}
          <div className="bg-white rounded-xl border border-emerald-200 shadow-sm overflow-hidden">
            <div className="px-5 py-3 border-b border-emerald-100 bg-emerald-50/50 flex items-center gap-3">
              <PhysicianAvatar physicianId="dr-johnson" size="sm" />
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-700">Dr. Marcus Johnson</p>
                <p className="text-xs text-slate-400">Cardiology · Replacement Physician</p>
              </div>
              <span className="text-xs bg-emerald-100 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">Covering</span>
            </div>
            <div className="divide-y divide-emerald-50">
              {sessions.filter(s => s.date === '2026-04-16' && (s.physicianId === 'dr-johnson' || s.replacementPhysicianId === 'dr-johnson')).map((session, i) => (
                <div key={session.id} className="flex items-center gap-4 px-5 py-4">
                  <div className={`w-1 h-12 rounded-full ${session.replacementPhysicianId === 'dr-johnson' ? 'bg-emerald-400' : 'bg-blue-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-slate-800">{session.type}</p>
                      {session.replacementPhysicianId === 'dr-johnson' && (
                        <span className="text-xs bg-emerald-100 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                          ✨ Added via replacement
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-3 text-xs text-slate-400 mt-1">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{session.startTime} – {session.endTime}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{session.location}</span>
                    </div>
                  </div>
                  <StatusBadge type="session" status={session.status} size="md" />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Timeline View */
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[600px] p-5">
              <div className="flex gap-4">
                {/* Time column */}
                <div className="w-14 shrink-0 space-y-0">
                  {hours.map(h => (
                    <div key={h} className="h-10 flex items-center">
                      <span className="text-xs text-slate-400">{h}</span>
                    </div>
                  ))}
                </div>

                {/* Physician columns */}
                {[
                  { id: 'dr-chen', label: 'Dr. Chen', sessions: todaySessions.filter(s => s.physicianId === 'dr-chen') },
                  { id: 'dr-johnson', label: 'Dr. Johnson', sessions: sessions.filter(s => s.date === '2026-04-16' && (s.physicianId === 'dr-johnson' || s.replacementPhysicianId === 'dr-johnson')) },
                ].map(col => (
                  <div key={col.id} className="flex-1 relative">
                    <div className="flex items-center gap-2 mb-2">
                      <PhysicianAvatar physicianId={col.id} size="sm" />
                      <span className="text-xs font-medium text-slate-600">{col.label}</span>
                    </div>
                    <div className="relative border-l border-slate-100" style={{ height: hours.length * 40 }}>
                      {col.sessions.map(session => {
                        const startH = parseInt(session.startTime.split(':')[0]);
                        const endH = parseInt(session.endTime.split(':')[0]);
                        const top = (startH - 8) * 40;
                        const height = (endH - startH) * 40;
                        const isReplacement = session.replacementPhysicianId === col.id;

                        return (
                          <div
                            key={session.id}
                            className={`absolute left-2 right-2 rounded-lg border text-xs p-2 overflow-hidden ${sessionColors[session.status]}`}
                            style={{ top, height: height - 4 }}
                          >
                            <p className="font-medium truncate">{session.type}</p>
                            <p className="opacity-70 text-xs">{session.startTime}–{session.endTime}</p>
                            {isReplacement && (
                              <span className="absolute top-1 right-1 text-xs">🔄</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
