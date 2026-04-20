import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  AlertTriangle,
  RefreshCw,
  User,
  Send,
  CheckCircle,
  X,
  Shield,
  Clock,
  Users,
  ArrowRight,
  Zap,
  Phone,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';
import { PhysicianAvatar } from '../components/shared/PhysicianAvatar';
import { StatusBadge } from '../components/shared/StatusBadge';

export default function FailureHandling() {
  const { sessions, manualAssign } = useApp();
  const [retrying, setRetrying] = useState(false);
  const [retryDone, setRetryDone] = useState(false);
  const [selectedManual, setSelectedManual] = useState<string | null>(null);
  const [manualAssigned, setManualAssigned] = useState(false);

  const unresolvedSession = sessions.find(s => s.id === 'session-3');
  const availableForManual = physicians.filter(p => p.isAvailable && p.id !== 'dr-chen');

  const handleRetry = () => {
    setRetrying(true);
    setTimeout(() => {
      setRetrying(false);
      setRetryDone(true);
    }, 2500);
  };

  const handleManualAssign = () => {
    if (selectedManual) {
      manualAssign('session-3', selectedManual);
      setManualAssigned(true);
    }
  };

  const escalationSteps = [
    { step: 1, label: 'All candidates declined or did not respond', done: true, color: 'text-red-600', icon: X },
    { step: 2, label: 'System flagged session as "Unresolved"', done: true, color: 'text-amber-600', icon: AlertTriangle },
    { step: 3, label: 'Admin escalation notification sent', done: true, color: 'text-orange-600', icon: Send },
    { step: 4, label: 'Retry outreach or manual assignment required', done: false, color: 'text-blue-600', icon: RefreshCw },
  ];

  return (
    <div className="p-5 max-w-4xl mx-auto space-y-5">
      {/* Alert Banner */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-red-50 border border-red-300 rounded-xl p-5 flex items-start gap-4"
      >
        <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5 text-red-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-red-800">Unresolved Session — Escalated to Admin</h2>
          <p className="text-sm text-red-600 mt-1">
            No replacement was found for the Evening On-Call session on April 16. All outreach candidates have declined or not responded. Immediate action required.
          </p>
          <div className="flex flex-wrap gap-2 mt-3">
            <span className="text-xs bg-red-100 text-red-600 border border-red-300 px-2 py-0.5 rounded-full">Session ID: session-3</span>
            <span className="text-xs bg-red-100 text-red-600 border border-red-300 px-2 py-0.5 rounded-full">Escalated: 08:30 AM</span>
            <span className="text-xs bg-red-100 text-red-600 border border-red-300 px-2 py-0.5 rounded-full">5 patients at risk</span>
          </div>
        </div>
      </motion.div>

      {/* Unresolved Session Card */}
      {unresolvedSession && (
        <div className="bg-white rounded-xl border border-red-200 shadow-sm overflow-hidden">
          <div className="bg-red-500 px-5 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-white" />
              <p className="text-white text-sm font-medium">Unresolved Session</p>
            </div>
            <StatusBadge type="session" status={unresolvedSession.status} size="md" />
          </div>
          <div className="p-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <p className="text-lg font-medium text-slate-800">{unresolvedSession.type}</p>
                <div className="space-y-1.5 mt-2 text-sm text-slate-500">
                  <p className="flex items-center gap-2"><Clock className="w-4 h-4" /> April 16, 2026 · {unresolvedSession.startTime} – {unresolvedSession.endTime}</p>
                  <p className="flex items-center gap-2"><Shield className="w-4 h-4" /> {unresolvedSession.department}</p>
                  <p className="flex items-center gap-2"><Users className="w-4 h-4" /> {unresolvedSession.patientCount} patients scheduled</p>
                </div>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <p className="text-xs text-red-500 font-medium uppercase tracking-wider mb-2">Outreach Summary</p>
                <div className="space-y-1.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Candidates contacted</span>
                    <span className="font-medium text-slate-800">2</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Declined</span>
                    <span className="font-medium text-red-600">1</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">No response (expired)</span>
                    <span className="font-medium text-amber-600">1</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-600">Accepted</span>
                    <span className="font-medium text-emerald-600">0</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Escalation Timeline */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
        <h3 className="text-slate-800 mb-4">Escalation Pathway</h3>
        <div className="space-y-3">
          {escalationSteps.map((step, i) => (
            <div key={step.step} className="flex items-center gap-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                step.done ? 'bg-red-500' : 'bg-slate-200'
              }`}>
                <step.icon className={`w-3.5 h-3.5 ${step.done ? 'text-white' : 'text-slate-400'}`} />
              </div>
              {i < escalationSteps.length - 1 && (
                <div className="absolute mt-8 ml-3.5 w-px h-3 bg-slate-200" />
              )}
              <div className={`flex-1 rounded-lg px-4 py-2.5 ${step.done ? 'bg-red-50 border border-red-100' : 'bg-slate-50 border border-slate-200 border-dashed'}`}>
                <p className={`text-sm font-medium ${step.done ? step.color : 'text-slate-400'}`}>{step.label}</p>
              </div>
              {step.done && <CheckCircle className="w-4 h-4 text-red-500 shrink-0" />}
              {!step.done && <ArrowRight className="w-4 h-4 text-slate-300 shrink-0" />}
            </div>
          ))}
        </div>
      </div>

      {/* Action Panel */}
      <div className="grid sm:grid-cols-3 gap-4">
        {/* Option 1: Retry Outreach */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col">
          <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center mb-3">
            <RefreshCw className="w-4 h-4 text-blue-600" />
          </div>
          <h4 className="text-slate-800 mb-1">Retry Outreach</h4>
          <p className="text-xs text-slate-500 flex-1 mb-4">Send messages to next-tier candidates or re-contact previous ones who haven't responded.</p>
          <button
            onClick={handleRetry}
            disabled={retrying || retryDone}
            className={`flex items-center justify-center gap-2 w-full px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              retryDone
                ? 'bg-emerald-100 text-emerald-700'
                : retrying
                ? 'bg-blue-100 text-blue-600'
                : 'bg-blue-500 hover:bg-blue-600 text-white'
            }`}
          >
            {retrying ? (
              <>
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                Sending...
              </>
            ) : retryDone ? (
              <>
                <CheckCircle className="w-3.5 h-3.5" />
                Outreach Sent
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                Retry Outreach
              </>
            )}
          </button>
          {retryDone && (
            <p className="text-xs text-emerald-600 text-center mt-2">Messages sent to 3 new candidates</p>
          )}
        </div>

        {/* Option 2: Manual Assignment */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-col sm:col-span-2">
          <div className="w-9 h-9 bg-amber-50 rounded-lg flex items-center justify-center mb-3">
            <User className="w-4 h-4 text-amber-600" />
          </div>
          <h4 className="text-slate-800 mb-1">Manual Assignment</h4>
          <p className="text-xs text-slate-500 mb-3">Admin selects a physician directly. The schedule will be updated immediately and all parties notified.</p>

          {manualAssigned ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3"
            >
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              <div>
                <p className="text-sm font-medium text-emerald-700">Session Manually Assigned</p>
                <p className="text-xs text-emerald-600">
                  {physicians.find(p => p.id === selectedManual)?.name} has been assigned.
                </p>
              </div>
            </motion.div>
          ) : (
            <>
              <div className="space-y-2 mb-3 flex-1">
                {availableForManual.map(physician => (
                  <button
                    key={physician.id}
                    onClick={() => setSelectedManual(physician.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all text-left ${
                      selectedManual === physician.id
                        ? 'border-amber-400 bg-amber-50'
                        : 'border-slate-200 hover:border-amber-200 hover:bg-amber-50/50'
                    }`}
                  >
                    <PhysicianAvatar physicianId={physician.id} size="sm" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-700 truncate">{physician.name}</p>
                      <p className="text-xs text-slate-400">{physician.specialization} · {physician.shiftsThisWeek} shifts/wk</p>
                    </div>
                    {physician.specialization === 'Cardiology' && (
                      <span className="text-xs bg-teal-50 text-teal-600 border border-teal-200 px-1.5 py-0.5 rounded-full shrink-0">Match</span>
                    )}
                    {selectedManual === physician.id && (
                      <CheckCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                  </button>
                ))}
              </div>
              <button
                onClick={handleManualAssign}
                disabled={!selectedManual}
                className="flex items-center justify-center gap-2 w-full px-4 py-2 bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white rounded-lg text-sm font-medium transition-colors"
              >
                <User className="w-3.5 h-3.5" />
                Assign Manually
              </button>
            </>
          )}
        </div>
      </div>

      {/* Multiple Cancellations Edge Case */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-500" />
          <h3 className="text-slate-800">Edge Cases Handled</h3>
        </div>
        <div className="divide-y divide-slate-50">
          {[
            {
              title: 'Multiple Physicians Cancel Simultaneously',
              desc: 'AI processes each leave request independently, queuing replacements without conflicts. Admin sees consolidated view.',
              icon: '👥',
              status: 'Handled',
              color: 'text-emerald-600 bg-emerald-50',
            },
            {
              title: 'All Candidates Unavailable',
              desc: 'Session is immediately flagged "Unresolved", admin is escalated, and retry options with expanded search radius are offered.',
              icon: '🚫',
              status: 'Escalated',
              color: 'text-red-600 bg-red-50',
            },
            {
              title: 'Partial-Day Unavailability',
              desc: 'Only sessions overlapping the unavailable window are affected. Other sessions remain unchanged.',
              icon: '🕐',
              status: 'Handled',
              color: 'text-emerald-600 bg-emerald-50',
            },
            {
              title: 'Replacement Cancels After Assignment',
              desc: 'AI re-initiates the full outreach process with remaining candidates. Admin notified. Original leave still in place.',
              icon: '↩️',
              status: 'Handled',
              color: 'text-emerald-600 bg-emerald-50',
            },
          ].map(item => (
            <div key={item.title} className="flex items-start gap-3 px-5 py-4">
              <span className="text-xl shrink-0">{item.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-medium text-slate-700">{item.title}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium border border-current/20 ${item.color}`}>
                    {item.status}
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
