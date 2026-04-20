import { useState } from 'react';
import { MessageSquare, X, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { physicians } from '../data/mockData';

const sessionInfo: Record<string, { type: string; date: string; time: string }> = {
  'session-1': { type: 'Morning Rounds', date: 'Apr 16, 2026', time: '8:00 AM – 12:00 PM' },
  'session-2': { type: 'Outpatient Clinic', date: 'Apr 16, 2026', time: '1:00 PM – 5:00 PM' },
  'session-3': { type: 'Evening On-Call', date: 'Apr 16, 2026', time: '6:00 PM – 10:00 PM' },
};

interface ChatMsg {
  id: string;
  sender: 'admin' | 'doctor';
  text: string;
  time: string;
}

// Conversation flow: each step has admin quick messages, doctor response, and next follow-ups
const conversationFlow: Record<string, { doctorResponse: { delay: number; text: string }; followUps: string[] }> = {
  // Step 1: Initial messages
  "Can you cover this session?": {
    doctorResponse: { delay: 1200, text: "Let me check my schedule... Yes, I can cover it. Please confirm my assignment." },
    followUps: ["Great! I'll assign you now", "Can you arrive 10 mins early?", "Do you need any handover notes?"],
  },
  "Are you available for this time?": {
    doctorResponse: { delay: 1000, text: "Yes, I'm free during that time slot. Happy to help!" },
    followUps: ["Perfect, assigning you to this session", "Can you cover the full duration?", "Any special requirements from your side?"],
  },
  "This is urgent, please respond ASAP": {
    doctorResponse: { delay: 800, text: "Understood, I'm available. Go ahead and assign me." },
    followUps: ["Thanks! Assignment confirmed", "Patient list will be shared shortly", "Please check in at the nurse station"],
  },
  "Any chance you can help with this shift?": {
    doctorResponse: { delay: 1500, text: "Sure, I can adjust my schedule to accommodate this. Count me in." },
    followUps: ["Awesome, you're confirmed!", "I'll send the patient details", "Thanks for being flexible!"],
  },
  // Step 2: Follow-up responses
  "Great! I'll assign you now": {
    doctorResponse: { delay: 1000, text: "Thank you! I'll be there on time." },
    followUps: ["Patient list has been shared", "Contact nurse station if needed", "Thanks again!"],
  },
  "Can you arrive 10 mins early?": {
    doctorResponse: { delay: 900, text: "Sure, I'll be there 10 minutes before the session starts." },
    followUps: ["Perfect, see you then", "Handover notes are in the system", "Thanks for confirming!"],
  },
  "Do you need any handover notes?": {
    doctorResponse: { delay: 1100, text: "Yes please, that would be helpful. Can you share them?" },
    followUps: ["Sent! Check your inbox", "Notes are in the patient portal", "Let me know if you need anything else"],
  },
  "Perfect, assigning you to this session": {
    doctorResponse: { delay: 1000, text: "Great, I'll prepare accordingly. Thanks for the update!" },
    followUps: ["Patient details are shared", "Reach out if any questions", "See you there!"],
  },
  "Can you cover the full duration?": {
    doctorResponse: { delay: 800, text: "Yes, I can stay for the entire session. No issues." },
    followUps: ["Confirmed! You're all set", "Thanks for the commitment!"],
  },
  "Any special requirements from your side?": {
    doctorResponse: { delay: 1200, text: "No special requirements. Just share the patient list and I'm good." },
    followUps: ["Patient list sent!", "You're all set. Thanks!"],
  },
  "Thanks! Assignment confirmed": {
    doctorResponse: { delay: 800, text: "Received. I'll review the details and prepare." },
    followUps: ["Let me know if you need anything"],
  },
  "Patient list will be shared shortly": {
    doctorResponse: { delay: 900, text: "Looking forward to it. Thanks!" },
    followUps: ["Sent! Check the portal"],
  },
  "Please check in at the nurse station": {
    doctorResponse: { delay: 700, text: "Will do. See you there!" },
    followUps: [],
  },
  "Awesome, you're confirmed!": {
    doctorResponse: { delay: 800, text: "Thank you! Happy to help the team." },
    followUps: ["Patient details are on the way"],
  },
  "I'll send the patient details": {
    doctorResponse: { delay: 900, text: "Perfect, I'll review them before the session." },
    followUps: ["Sent! Good luck!"],
  },
  "Thanks for being flexible!": {
    doctorResponse: { delay: 700, text: "No problem at all. Team work!" },
    followUps: [],
  },
  "Sorry, we don't need coverage anymore": {
    doctorResponse: { delay: 900, text: "No worries, thanks for letting me know. I'm available if anything changes." },
    followUps: [],
  },
};

const initialQuickMessages = [
  "Can you cover this session?",
  "Are you available for this time?",
  "This is urgent, please respond ASAP",
  "Sorry, we don't need coverage anymore",
];

// Responses that mean doctor accepted
const acceptKeywords = ["yes", "i can", "i'll cover", "count me in", "go ahead", "happy to help", "i'm available", "sure"];
// Responses that mean doctor declined
const declineKeywords = ["sorry", "can't", "unable", "not available", "unavailable"];

function getResponseType(text: string): 'accepted' | 'declined' | 'pending' {
  const lower = text.toLowerCase();
  if (declineKeywords.some(k => lower.includes(k))) return 'declined';
  if (acceptKeywords.some(k => lower.includes(k))) return 'accepted';
  return 'pending';
}

const defaultResponse = { delay: 1000, text: "Thanks for reaching out. Let me get back to you shortly." };

export default function AutomatedOutreach() {
  const { outreachMessages } = useApp();
  const [openChatId, setOpenChatId] = useState<string | null>(null);
  const [chats, setChats] = useState<Record<string, ChatMsg[]>>({});
  const [lastSent, setLastSent] = useState<Record<string, string>>({});
  const [cardStatuses, setCardStatuses] = useState<Record<string, 'accepted' | 'declined' | 'pending'>>({});
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  const openMsg = outreachMessages.find(m => m.id === openChatId);
  const openDoctor = openMsg ? physicians.find(p => p.id === openMsg.recipientId) : null;
  const openSession = openMsg ? sessionInfo[openMsg.sessionId] : null;
  const currentChat = openChatId ? (chats[openChatId] ?? []) : [];

  // Get current suggestions based on last sent message
  const currentSuggestions = openChatId
    ? (lastSent[openChatId]
      ? (conversationFlow[lastSent[openChatId]]?.followUps ?? [])
      : initialQuickMessages)
    : [];

  const sendMessage = (text: string) => {
    if (!text.trim() || !openChatId) return;

    const adminMsg: ChatMsg = {
      id: `msg-${Date.now()}`,
      sender: 'admin',
      text: text.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChats(prev => ({
      ...prev,
      [openChatId]: [...(prev[openChatId] ?? []), adminMsg],
    }));
    setInput('');
    setTyping(true);
    setLastSent(prev => ({ ...prev, [openChatId]: text.trim() }));

    const flow = conversationFlow[text.trim()];
    const response = flow?.doctorResponse ?? defaultResponse;

    setTimeout(() => {
      setTyping(false);
      const doctorMsg: ChatMsg = {
        id: `msg-${Date.now()}-doc`,
        sender: 'doctor',
        text: response.text,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChats(prev => ({
        ...prev,
        [openChatId!]: [...(prev[openChatId!] ?? []), doctorMsg],
      }));
      // Update card status based on doctor response
      const status = getResponseType(response.text);
      if (status !== 'pending') {
        setCardStatuses(prev => ({ ...prev, [openChatId!]: status }));
      }
    }, response.delay);
  };

  return (
    <div className="p-5">
      {/* Doctor Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {outreachMessages.map(msg => {
          const physician = physicians.find(p => p.id === msg.recipientId)!;
          const chatStatus = cardStatuses[msg.id];
          const isAccepted = chatStatus === 'accepted';
          const isDeclined = chatStatus === 'declined';
          const isPending = !chatStatus;
          const isActive = openChatId === msg.id;

          return (
            <div
              key={msg.id}
              className={`bg-white rounded-xl border shadow-sm p-4 transition-all ${
                isActive ? 'border-teal-400 ring-1 ring-teal-200' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-sm font-medium text-slate-800">{physician.name}</p>
                <div className={`w-2.5 h-2.5 rounded-full ${
                  isAccepted ? 'bg-emerald-500' :
                  isDeclined ? 'bg-red-500' :
                  'bg-amber-400'
                }`} />
              </div>
              <p className="text-xs text-slate-500">{physician.specialization} · {physician.department}</p>

              <div className="mt-3 flex items-center justify-between">
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${
                  isAccepted ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                  isDeclined ? 'bg-red-50 text-red-700 border-red-200' :
                  'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  {isAccepted ? 'Accepted' : isDeclined ? 'Declined' : 'Pending'}
                </span>

                <button
                  onClick={() => setOpenChatId(isActive ? null : msg.id)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors ${
                    isActive
                      ? 'bg-teal-500 text-white'
                      : 'bg-slate-100 text-slate-500 hover:bg-teal-50 hover:text-teal-600'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* LinkedIn-style Small Chat Box */}
      {openChatId && openDoctor && openSession && (
        <div className="fixed bottom-0 right-6 w-80 bg-white rounded-t-xl border border-slate-200 shadow-2xl z-50 flex flex-col" style={{ height: '420px' }}>
          {/* Chat Header */}
          <div className="px-4 py-2.5 border-b border-slate-200 flex items-center justify-between shrink-0 bg-slate-800 rounded-t-xl">
            <div>
              <p className="text-sm font-medium text-white">{openDoctor.name}</p>
              <p className="text-xs text-slate-400">{openDoctor.specialization}</p>
            </div>
            <button onClick={() => setOpenChatId(null)} className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Session Info */}
          <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 shrink-0">
            <p className="text-xs text-slate-500">
              <span className="font-medium text-slate-700">{openSession.type}</span> · {openSession.date} · {openSession.time}
            </p>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
            {/* Initial system message */}
            {currentChat.length === 0 && (
              <div className="text-center">
                <p className="text-xs text-slate-400 bg-slate-50 inline-block px-3 py-1 rounded-full">
                  Start conversation with {openDoctor.name.split(' ')[1]}
                </p>
              </div>
            )}

            {currentChat.map(msg => (
              <div key={msg.id} className={`flex ${msg.sender === 'admin' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] px-3 py-2 text-xs leading-relaxed ${
                  msg.sender === 'admin'
                    ? 'bg-teal-500 text-white rounded-2xl rounded-br-sm'
                    : 'bg-slate-100 text-slate-700 rounded-2xl rounded-bl-sm'
                }`}>
                  <p>{msg.text}</p>
                  <p className={`text-right mt-1 ${msg.sender === 'admin' ? 'text-teal-200' : 'text-slate-400'}`} style={{ fontSize: '10px' }}>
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
          </div>

          {/* Quick Suggestions */}
          {currentSuggestions.length > 0 && !typing && (
            <div className="px-3 pb-2 shrink-0">
              <div className="flex flex-wrap gap-1.5">
                {currentSuggestions.map(qm => (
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

          {/* Input */}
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
        </div>
      )}
    </div>
  );
}
