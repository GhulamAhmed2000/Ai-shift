import type { SessionStatus, LeaveStatus, OutreachStatus } from '../../types';

const sessionStatusConfig: Record<SessionStatus, { label: string; className: string }> = {
  scheduled: {
    label: 'Scheduled',
    className: 'bg-blue-100 text-blue-700 border border-blue-200',
  },
  pending_replacement: {
    label: 'Pending Replacement',
    className: 'bg-amber-100 text-amber-700 border border-amber-200',
  },
  confirmed: {
    label: 'Confirmed',
    className: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  },
  cancelled: {
    label: 'Cancelled',
    className: 'bg-red-100 text-red-700 border border-red-200',
  },
  escalated: {
    label: 'Escalated',
    className: 'bg-orange-100 text-orange-700 border border-orange-200',
  },
  unresolved: {
    label: 'Unresolved',
    className: 'bg-red-100 text-red-700 border border-red-200',
  },
};

const leaveStatusConfig: Record<LeaveStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-100 text-amber-700 border border-amber-200' },
  auto_approved: {
    label: 'Auto-Approved',
    className: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
  },
  approved: { label: 'Approved', className: 'bg-emerald-100 text-emerald-700 border border-emerald-200' },
  rejected: { label: 'Rejected', className: 'bg-red-100 text-red-700 border border-red-200' },
};

const outreachStatusConfig: Record<OutreachStatus, { label: string; className: string }> = {
  sent: { label: 'Sent', className: 'bg-slate-100 text-slate-600 border border-slate-200' },
  delivered: { label: 'Delivered', className: 'bg-blue-100 text-blue-600 border border-blue-200' },
  read: { label: 'Read', className: 'bg-blue-100 text-blue-700 border border-blue-200' },
  accepted: { label: 'Accepted', className: 'bg-emerald-100 text-emerald-700 border border-emerald-200' },
  declined: { label: 'Declined', className: 'bg-red-100 text-red-700 border border-red-200' },
  expired: { label: 'Expired', className: 'bg-slate-100 text-slate-500 border border-slate-200' },
  slot_filled: { label: 'Slot Filled', className: 'bg-purple-100 text-purple-700 border border-purple-200' },
};

interface Props {
  type?: 'session' | 'leave' | 'outreach';
  status: string;
  size?: 'sm' | 'md';
}

export function StatusBadge({ type = 'session', status, size = 'sm' }: Props) {
  let config = { label: status, className: 'bg-slate-100 text-slate-600 border border-slate-200' };

  if (type === 'session') {
    config = sessionStatusConfig[status as SessionStatus] ?? config;
  } else if (type === 'leave') {
    config = leaveStatusConfig[status as LeaveStatus] ?? config;
  } else if (type === 'outreach') {
    config = outreachStatusConfig[status as OutreachStatus] ?? config;
  }

  const sizeClass = size === 'sm' ? 'text-xs px-2 py-0.5' : 'text-sm px-3 py-1';

  return (
    <span className={`inline-flex items-center rounded-full font-medium ${sizeClass} ${config.className}`}>
      {config.label}
    </span>
  );
}
