import { useState } from 'react';
import {
  CheckCircle,
  Lock,
  Bell,
  Users,
  MessageSquare,
  Send,
  X,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';
import { StatusBadge } from '../components/shared/StatusBadge';

interface ChatMsg {
  id: string;
  sender: 'system' | 'doctor';
  text: string;
  time: string;
}

const quickMessages = [
  "Can you cover this session?",
  "Are you available for 1:00 PM – 5:00 PM?",
  "This is urgent, please respond",
];

const doctorResponses: Record<string, { delay: number; text: string }> = {
  "Can you cover this session?": {
    delay: 1200, text: "Yes, I just checked and I'm free. I'll cover the session!",
  },
  "Are you available for 1:00 PM – 5:00 PM?": {
    delay: 1000, text: "Yes, I'm available during that time. Happy to help!",
  },
  "This is urgent, please respond": {
    delay: 800, text: "Understood, I can take it. Please assign me.",
  },
};

const defaultDoctorResponse = { delay: 1000, text: "Let me check and get back to you shortly." };

export default function AcceptanceHandling() {
  const { sessions, outreachMessages, updateSessionStatus, addAuditEntry } = useApp();

  const session2 = sessions.find(s => s.id === 'session-2')!;
  const acceptedPhysician = physicians.find(p => p.id === session2.replacementPhysicianId);

  const notifiedCandidates = outreachMessages
    .filter(m => m.sessionId === 'session-2' && m.status === 'slot_filled')
    .map(m => physicians.find(p => p.id === m.recipientId)!);

  const [cancelled, setCancelled] = useState(false);
  const [chatDoctor, setChatDoctor] = useState<typeof notifiedCandidates[0] | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [reassigned, setReassigned] = useState(false);

  const handleNotifyDoctor = (doctor: typeof notifiedCandidates[0]) => {
    // First time clicking = cancel the original assignment
    if (!cancelled) {
      setCancelled(true);
      updateSessionStatus('session-2', 'pending_replacement');
      addAuditEntry(
        'Replacement Cancelled',
        `${acceptedPhysician?.name} cancelled. Re-outreach to ${doctor.name} initiated.`,
        'system'
      );
    }

    setChatDoctor(doctor);
    setChatMessages([
      {
        id: 'sys-auto',
        sender: 'system',
        text: `Hi ${doctor.name.split(' ').pop()}, ${acceptedPhysician?.name} who was assigned to Outpatient Clinic (1:00 – 5:00 PM) has cancelled. Are you available to cover this session?`,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  const sendMessage = (text: string) => {
    if (!text.trim() || !chatDoctor) return;

    const msg: ChatMsg = {
      id: `msg-${Date.now()}`,
      sender: 'system',
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setChatMessages(prev => [...prev, msg]);
    setInput('');
    setTyping(true);

    const response = doctorResponses[text.trim()] ?? defaultDoctorResponse;

    setTimeout(() => {
      setTyping(false);
      const reply: ChatMsg = {
        id: `msg-${Date.now()}-doc`,
        sender: 'doctor',
        text: response.text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages(prev => [...prev, reply]);

      const lower = response.text.toLowerCase();
      if (lower.includes('yes') || lower.includes("i'll cover") || lower.includes('i can take') || lower.includes('happy to help')) {
        setReassigned(true);
        updateSessionStatus('session-2', 'confirmed');
        addAuditEntry(
          'Replacement Reassigned',
          `${chatDoctor!.name} accepted the session after ${acceptedPhysician?.name}'s cancellation.`,
          'ai'
        );
      }
    }, response.delay);
  };

  return (
    <div className="p-5 max-w-4xl mx-auto space-y-5">
      {/* Status Overview */}
      <div className="grid sm:grid-cols-3 gap-4">
        {[
          {
            icon: cancelled ? AlertTriangle : CheckCircle,
            label: cancelled ? (reassigned ? 'Reassigned' : 'Re-assignment Needed') : 'Session Accepted',
            value: 'Session 2 – Outpatient Clinic',
            color: cancelled ? (reassigned ? 'text-emerald-600' : 'text-amber-600') : 'text-emerald-600',
            bg: cancelled ? (reassigned ? 'bg-emerald-50' : 'bg-amber-50') : 'bg-emerald-50',
            border: cancelled ? (reassigned ? 'border-emerald-200' : 'border-amber-200') : 'border-emerald-200',
          },
          {
            icon: Lock,
            label: cancelled && !reassigned ? 'Slot Unlocked' : 'Slot Locked',
            value: cancelled && !reassigned ? 'Looking for new replacement' : 'Duplicate assignments prevented',
            color: cancelled && !reassigned ? 'text-amber-600' : 'text-teal-600',
            bg: cancelled && !reassigned ? 'bg-amber-50' : 'bg-teal-50',
            border: cancelled && !reassigned ? 'border-amber-200' : 'border-teal-200',
          },
          {
            icon: Bell,
            label: 'Others Notified',
            value: `${notifiedCandidates.length} candidate(s)`,
            color: 'text-blue-600',
            bg: 'bg-blue-50',
            border: 'border-blue-200',
          },
        ].map(card => (
          <div key={card.label} className={`${card.bg} ${card.border} border rounded-xl p-4`}>
            <div className="w-9 h-9 bg-white rounded-lg flex items-center justify-center mb-3 shadow-sm">
              <card.icon className={`w-4 h-4 ${card.color}`} />
            </div>
            <p className={`text-sm font-medium ${card.color}`}>{card.label}</p>
            <p className="text-xs text-slate-500 mt-0.5">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Accepted Session Card */}
      <div className={`bg-white rounded-xl border shadow-sm overflow-hidden ${
        cancelled && !reassigned ? 'border-red-200' : 'border-emerald-200'
      }`}>
        <div className={`px-5 py-3 flex items-center gap-2 ${cancelled && !reassigned ? 'bg-red-500' : 'bg-emerald-500'}`}>
          {cancelled && !reassigned ? <AlertTriangle className="w-4 h-4 text-white" /> : <CheckCircle className="w-4 h-4 text-white" />}
          <p className="text-white text-sm font-medium">
            {cancelled && !reassigned ? 'Assignment Cancelled — Re-outreach in Progress' : reassigned ? 'Session Reassigned' : 'Session Successfully Assigned'}
          </p>
        </div>
        <div className="p-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h3 className="text-slate-800">Outpatient Clinic</h3>
              <p className="text-sm text-slate-500 mt-0.5">April 16, 2026 · 1:00 PM – 5:00 PM · Clinic Room 5</p>
              <div className="mt-3">
                <StatusBadge type="session" status={session2.status} size="md" />
              </div>
            </div>
            {acceptedPhysician && (
              <div className="text-center">
                <p className="text-sm font-medium text-slate-700">{acceptedPhysician.name}</p>
                <p className="text-xs text-slate-400">{acceptedPhysician.specialization}</p>
                {cancelled ? (
                  <span className="inline-block mt-1 text-xs bg-red-50 text-red-600 border border-red-200 px-2 py-0.5 rounded-full">
                    Cancelled
                  </span>
                ) : (
                  <span className="inline-block mt-1 text-xs bg-emerald-50 text-emerald-600 border border-emerald-200 px-2 py-0.5 rounded-full">
                    Replacement
                  </span>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Notified Candidates - with re-outreach button */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center gap-2">
          <Users className="w-4 h-4 text-slate-500" />
          <h3 className="text-slate-800">Other Candidates</h3>
        </div>
        {notifiedCandidates.length > 0 ? (
          <div className="divide-y divide-slate-50">
            {notifiedCandidates.map(physician => (
              <div key={physician.id} className="flex items-center justify-between px-5 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-700">{physician.name}</p>
                  <p className="text-xs text-slate-400">{physician.specialization}</p>
                </div>
                <div className="flex items-center gap-2">
                  {!cancelled && (
                    <>
                      <Lock className="w-3.5 h-3.5 text-purple-400" />
                      <StatusBadge type="outreach" status="slot_filled" />
                    </>
                  )}
                  <button
                    onClick={() => handleNotifyDoctor(physician)}
                    disabled={reassigned}
                    className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg transition-colors ${
                      chatDoctor?.id === physician.id
                        ? 'bg-teal-500 text-white'
                        : reassigned
                        ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {cancelled ? 'Message' : 'Notify — Previous Cancelled'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="px-5 py-4 text-sm text-slate-400">No other candidates available.</div>
        )}
      </div>

      {/* LinkedIn-style Chat Box */}
      {chatDoctor && (
        <div className="fixed bottom-0 right-6 w-80 bg-white rounded-t-xl border border-slate-200 shadow-2xl z-50 flex flex-col" style={{ height: '400px' }}>
          <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-slate-800 rounded-t-xl">
            <div>
              <p className="text-sm font-medium text-white">{chatDoctor.name}</p>
              <p className="text-xs text-slate-400">{chatDoctor.specialization}</p>
            </div>
            <button onClick={() => setChatDoctor(null)} className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 shrink-0">
            <p className="text-xs text-slate-500">
              <span className="font-medium text-slate-700">Outpatient Clinic</span> · Apr 16 · 1:00 – 5:00 PM
            </p>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {chatMessages.map(msg => (
              <div key={msg.id} className={`flex ${msg.sender === 'system' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] px-3 py-2 text-xs leading-relaxed ${
                  msg.sender === 'system'
                    ? 'bg-teal-500 text-white rounded-2xl rounded-br-sm'
                    : 'bg-slate-100 text-slate-700 rounded-2xl rounded-bl-sm'
                }`}>
                  <p>{msg.text}</p>
                  <p className={`text-right mt-1 ${msg.sender === 'system' ? 'text-teal-200' : 'text-slate-400'}`} style={{ fontSize: '10px' }}>
                    {msg.time}
                  </p>
                </div>
              </div>
            ))}

            {typing && (
              <div className="flex justify-start">
                <div className="bg-slate-100 rounded-2xl rounded-bl-sm px-3 py-2 flex items-center gap-1">
                  {[0, 1, 2].map(i => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              </div>
            )}

            {reassigned && (
              <div className="text-center">
                <span className="text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                  Session reassigned successfully
                </span>
              </div>
            )}
          </div>

          {!reassigned && !typing && (
            <div className="px-3 pb-2 shrink-0">
              <div className="flex flex-wrap gap-1.5">
                {quickMessages.map(qm => (
                  <button
                    key={qm}
                    onClick={() => sendMessage(qm)}
                    className="text-xs bg-slate-100 hover:bg-teal-50 hover:text-teal-700 text-slate-600 px-2.5 py-1 rounded-full border border-slate-200 hover:border-teal-200 transition-colors"
                  >
                    {qm}
                  </button>
                ))}
              </div>
            </div>
          )}

          {!reassigned && (
            <div className="px-3 py-2 border-t border-slate-200 shrink-0">
              <div className="flex items-center gap-2 bg-slate-50 rounded-lg border border-slate-200 px-3 py-2">
                <input
                  type="text"
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                  placeholder="Type a message..."
                  className="flex-1 bg-transparent text-xs text-slate-700 placeholder-slate-400 outline-none"
                />
                <button
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim()}
                  className="w-6 h-6 bg-teal-500 disabled:opacity-40 hover:bg-teal-600 text-white rounded-md flex items-center justify-center transition-colors"
                >
                  <Send className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
