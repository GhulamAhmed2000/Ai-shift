import { useNavigate, useParams } from 'react-router';
import { CheckCircle, AlertCircle, ArrowLeft } from 'lucide-react';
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

export default function LeaveDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { leaveRequests } = useApp();

  const leave = leaveRequests.find(l => l.id === id) ?? null;

  if (!leave) {
    return (
      <div className="p-5 max-w-2xl mx-auto">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
          <p className="text-sm text-slate-500">Leave request not found.</p>
        </div>
      </div>
    );
  }

  const status = statusConfig[leave.status] ?? statusConfig.pending;
  const isApproved = leave.status === 'auto_approved' || leave.status === 'approved';

  const formattedDate = new Date(leave.date).toLocaleDateString('en-US', {
    weekday: 'long', year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <div className="p-5 max-w-2xl mx-auto space-y-4">
      {/* Back button */}
      <button
        onClick={() => navigate('/leave-creation')}
        className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Leave Detail Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-slate-800 font-medium">Leave Request Details</h3>
          <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${status.bg} ${status.color} ${status.border}`}>
            {isApproved ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
            {status.label}
          </span>
        </div>

        <div className="px-5 py-4">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-3 text-slate-400 w-28">Date</td>
                <td className="py-3 text-slate-800 font-medium">{formattedDate}</td>
              </tr>
              <tr>
                <td className="py-3 text-slate-400">Duration</td>
                <td className="py-3 text-slate-800 font-medium">{durationLabels[leave.duration]}</td>
              </tr>
              <tr>
                <td className="py-3 text-slate-400">Reason</td>
                <td className="py-3 text-slate-800 font-medium flex items-center gap-2">
                  {leave.reason ?? 'Not provided'}
                  {leave.reasonInferred && (
                    <span className="text-xs bg-violet-100 text-violet-600 border border-violet-200 px-1.5 py-0.5 rounded-full">
                      AI Inferred
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 text-slate-400">Status</td>
                <td className="py-3 text-slate-800 font-medium">{status.label}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
