import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

const durationLabels: Record<string, string> = {
  full_day: 'Full Day',
  morning: 'Morning (8 AM – 12 PM)',
  afternoon: 'Afternoon (1 PM – 5 PM)',
  custom: 'Custom Hours',
};

const statusConfig: Record<string, { label: string; color: string; bg: string; border: string }> = {
  pending: { label: 'Pending', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200' },
  auto_approved: { label: 'Auto-Approved', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  approved: { label: 'Approved', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200' },
  rejected: { label: 'Rejected', color: 'text-red-700', bg: 'bg-red-50', border: 'border-red-200' },
};

export default function LeaveCreation() {
  const { role, leaveRequests, addLeaveRequest } = useApp();
  const navigate = useNavigate();
  const isAdmin = role === 'admin';
  const [showForm, setShowForm] = useState(false);
  const [date, setDate] = useState('');
  const [duration, setDuration] = useState('full_day');
  const [reason, setReason] = useState('');

  const handleSubmit = () => {
    if (!date) return;
    const newLeave = {
      id: `LV-${Date.now()}`,
      physicianId: 'dr-chen',
      date,
      duration: duration as 'full_day' | 'morning' | 'afternoon' | 'custom',
      reason: reason || undefined,
      reasonInferred: false,
      status: reason.toLowerCase().includes('emergency') ? 'auto_approved' as const : 'pending' as const,
      createdAt: new Date().toISOString(),
      affectedSessions: [],
      submittedVia: 'form' as const,
    };
    addLeaveRequest(newLeave);
    setShowForm(false);
    setDate('');
    setDuration('full_day');
    setReason('');
  };

  return (
    <div className="p-5">
      {/* Top bar with Apply Leave button - only for physician */}
      {!isAdmin && (
        <div className="flex items-center justify-end mb-5">
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Apply Leave
          </button>
        </div>
      )}

      {/* Leave Form Modal */}
      {!isAdmin && showForm && (
        <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center" onClick={() => setShowForm(false)}>
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl p-5 w-full max-w-md space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-slate-800">Apply Leave</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700 outline-none focus:border-teal-400"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Duration</label>
              <select
                value={duration}
                onChange={e => setDuration(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700 outline-none focus:border-teal-400"
              >
                <option value="full_day">Full Day</option>
                <option value="morning">Morning (8 AM – 12 PM)</option>
                <option value="afternoon">Afternoon (1 PM – 5 PM)</option>
                <option value="custom">Custom Hours</option>
              </select>
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 mb-1.5 block">Reason (optional)</label>
              <textarea
                value={reason}
                onChange={e => setReason(e.target.value)}
                placeholder="Reason for leave"
                rows={2}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-slate-50 text-slate-700 outline-none focus:border-teal-400 resize-none"
              />
            </div>

            <button
              onClick={handleSubmit}
              disabled={!date}
              className="w-full py-2.5 bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Submit
            </button>
          </div>
        </div>
      )}

      {/* Leave Cards Grid */}
      {leaveRequests.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
          <p className="text-sm text-slate-500">No leave requests found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {leaveRequests.map(leave => {
            const status = statusConfig[leave.status] ?? statusConfig.pending;
            const isApproved = leave.status === 'auto_approved' || leave.status === 'approved';
            const formattedDate = new Date(leave.date).toLocaleDateString('en-US', {
              weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
            });

            return (
              <button
                key={leave.id}
                onClick={() => navigate(`/leave-creation/${leave.id}`)}
                className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 hover:border-teal-300 hover:shadow-md transition-all text-left"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${isApproved ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                  <span className={`text-xs font-medium px-2.5 py-1 rounded-full border ${status.bg} ${status.color} ${status.border}`}>
                    {status.label}
                  </span>
                </div>
                <p className="text-sm font-medium text-slate-800">{formattedDate}</p>
                <p className="text-xs text-slate-400 mt-1">{durationLabels[leave.duration]}</p>
                {leave.reason && <p className="text-xs text-slate-500 mt-1">{leave.reason}</p>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
