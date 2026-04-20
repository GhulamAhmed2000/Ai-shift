import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  Bot,
  Mic,
  Paperclip,
  CheckCheck,
  Zap,
  Check,
  X,
  Pencil,
  Search,
  Eye,
  RefreshCw,
  Bell,
  CalendarDays,
  MessageCircle,
  ShieldCheck,
  Heart,
  Users,
  User,
  Briefcase,
  AlertCircle,
  Clock,
  Leaf,
} from 'lucide-react';
import { useNavigate } from 'react-router';

// Minimal inline markdown renderer
function MessageContent({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
          <p key={i} className="leading-relaxed">
            {parts.map((part, j) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={j}>{part.slice(2, -2)}</strong>;
              }
              if (part.startsWith('*') && part.endsWith('*')) {
                return <em key={j}>{part.slice(1, -1)}</em>;
              }
              return <span key={j}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

type ActionVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
type IconKey =
  | 'check'
  | 'x'
  | 'pencil'
  | 'search'
  | 'eye'
  | 'refresh'
  | 'bell'
  | 'calendar'
  | 'message'
  | 'shield'
  | 'heart'
  | 'users'
  | 'user'
  | 'briefcase'
  | 'alert'
  | 'clock'
  | 'leaf';

const ICONS: Record<IconKey, typeof Check> = {
  check: Check,
  x: X,
  pencil: Pencil,
  search: Search,
  eye: Eye,
  refresh: RefreshCw,
  bell: Bell,
  calendar: CalendarDays,
  message: MessageCircle,
  shield: ShieldCheck,
  heart: Heart,
  users: Users,
  user: User,
  briefcase: Briefcase,
  alert: AlertCircle,
  clock: Clock,
  leaf: Leaf,
};

type ReasonKey = 'medical' | 'family' | 'personal' | 'professional';

type ChatAction = {
  id: string;
  label: string;
  icon?: IconKey;
  variant?: ActionVariant;
  nextFlow?: string;
  userEcho?: string;
  navigateTo?: string;
  setReason?: ReasonKey;
  // Stores a flow key that can be resumed later via nextFlow: '__continue__'.
  // Useful for inserting a shared intermediate step (like the patient
  // briefing) between a flow and its downstream outreach flow.
  setPendingFlow?: string;
};

type FlowContext = { reason: ReasonKey | null };

type FlowStep = {
  delay: number;
  content: string | ((ctx: FlowContext) => string);
  actions?: ChatAction[];
};

// Personalized closing lines — tone/wording changes with the leave reason.
const reasonClosing = (reason: ReasonKey | null): string => {
  switch (reason) {
    case 'medical':
      return "🙏 Wishing you a **speedy recovery**, Dr. Chen. Please take care of yourself — we look forward to having you back soon.";
    case 'family':
      return "🙏 I hope you and your family get through this smoothly. We'll be here whenever you're ready to return, Dr. Chen.";
    case 'personal':
      return "🙏 Hope your personal matter resolves quickly, Dr. Chen. We look forward to seeing you back with us soon.";
    case 'professional':
      return "🙏 Best wishes with your commitment, Dr. Chen. See you back soon.";
    default:
      return "🙏 Take care, Dr. Chen — we look forward to having you back soon.";
  }
};

type Message = {
  id: string;
  sender: 'user' | 'ai';
  content: string;
  timestamp: string;
  actions?: ChatAction[];
  actionsResolved?: boolean;
  resolvedLabel?: string;
};

// Extra pause applied before every AI response so it feels like the
// assistant is actually "thinking" rather than replying instantly.
const THINKING_DELAY_MS = 3000;

const suggestedReplies = [
  "I can't attend today's sessions",
  'I need to take the morning off tomorrow',
  'I need an afternoon off',
  'Cancel my sessions for the next 2 days',
];

// Each flow is a sequence of AI messages. The LAST step usually carries actions;
// when the user clicks one, we start the nextFlow. Intermediate steps stream
// automatically with a delay so the conversation feels alive.
const flows: Record<string, FlowStep[]> = {
  // ── Full-day leave (today) ─────────────────────────────────────
  // Step 1: ask for the reason
  'leave-today-full': [
    {
      delay: 900,
      content:
        "I'm sorry to hear that, Dr. Chen. 🙏\n\nBefore I process this, could you share the **reason for your leave**? This helps me prioritize and notify admin appropriately.",
      actions: [
        {
          id: 'reason-medical',
          setReason: 'medical',
          label: 'Medical / Health',
          icon: 'heart',
          variant: 'secondary',
          nextFlow: 'leave-today-ask-urgency',
          userEcho: "It's a medical / health issue",
        },
        {
          id: 'reason-family',
          setReason: 'family',
          label: 'Family emergency',
          icon: 'users',
          variant: 'secondary',
          nextFlow: 'leave-today-ask-urgency',
          userEcho: "Family emergency",
        },
        {
          id: 'reason-personal',
          setReason: 'personal',
          label: 'Personal matter',
          icon: 'user',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: "Personal matter",
        },
        {
          id: 'reason-professional',
          setReason: 'professional',
          label: 'Professional commitment',
          icon: 'briefcase',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: "Professional commitment elsewhere",
        },
        {
          id: 'reason-cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Never mind',
        },
      ],
    },
  ],

  // Step 2: ask how urgent / important
  'leave-today-ask-urgency': [
    {
      delay: 700,
      content:
        "Thank you for sharing that. Noted. 🫶\n\nOne more quick thing — how **urgent** is this? I'll use this to decide whether to escalate outreach or run it as a normal request.",
      actions: [
        {
          id: 'urgency-high',
          label: 'Yes, very urgent',
          icon: 'alert',
          variant: 'danger',
          nextFlow: 'leave-today-sessions',
          userEcho: "Yes, it's very urgent",
        },
        {
          id: 'urgency-medium',
          label: 'Somewhat important',
          icon: 'clock',
          variant: 'secondary',
          nextFlow: 'leave-today-sessions',
          userEcho: 'Somewhat important',
        },
        {
          id: 'urgency-low',
          label: 'Routine leave',
          icon: 'leaf',
          variant: 'ghost',
          nextFlow: 'leave-today-sessions',
          userEcho: 'Just a routine leave',
        },
      ],
    },
  ],

  // Step 3: show affected sessions, ask to find replacements
  'leave-today-sessions': [
    {
      delay: 800,
      content:
        "Thanks — I've logged your reason and urgency level. Let me pull up **today's sessions** that would need coverage...",
    },
    {
      delay: 1800,
      content:
        "📋 **Today's Sessions**\n• Morning Rounds — 8:00 – 10:00 AM\n• Afternoon Clinic — 1:00 – 3:00 PM\n• Evening Consult — 4:00 – 5:00 PM\n\nShould I proceed to **find replacement physicians** for all 3 sessions?",
      actions: [
        {
          id: 'confirm',
          label: 'Yes, find replacements',
          icon: 'check',
          variant: 'primary',
          setPendingFlow: 'leave-today-outreach',
          nextFlow: 'briefing-ask',
          userEcho: 'Yes, please find replacements',
        },
        {
          id: 'modify',
          label: 'Modify details',
          icon: 'pencil',
          variant: 'secondary',
          nextFlow: 'modify-leave',
          userEcho: "I'd like to modify",
        },
        {
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Cancel this request',
        },
      ],
    },
  ],

  'leave-today-outreach': [
    {
      delay: 700,
      content:
        '✅ Got it — your handover will be attached to the request.\n\n📩 Forwarding to available alternate physicians...',
    },
    {
      delay: 2800,
      content:
        "✅ Request has been sent to alternate physicians.\n\n⏳ Your leave is now in **PENDING** status — it will remain pending until a physician accepts each session. I'll notify you the moment a response comes in.",
    },
    // — Morning Rounds —
    {
      delay: 5200,
      content:
        '🤖 System has forwarded the **Morning Rounds** request to alternate physician **Dr. Park**. Awaiting response...',
    },
    {
      delay: 9800,
      content:
        '🔔 **Dr. Park has accepted** the request!\n\n✅ Morning Rounds (8:00 – 10:00 AM) is now **approved**.',
    },
    // — Afternoon Clinic —
    {
      delay: 12400,
      content:
        '🤖 System has forwarded the **Afternoon Clinic** request to alternate physician **Dr. Kim**. Awaiting response...',
    },
    {
      delay: 17000,
      content:
        '🔔 **Dr. Kim has accepted** the request!\n\n✅ Afternoon Clinic (1:00 – 3:00 PM) is now **approved**.',
    },
    // — Evening Consult —
    {
      delay: 19600,
      content:
        '🤖 System has forwarded the **Evening Consult** request to alternate physician **Dr. Davis**. Awaiting response...',
    },
    {
      delay: 24200,
      content:
        '🔔 **Dr. Davis has accepted** the request!\n\n✅ Evening Consult (4:00 – 5:00 PM) is now **approved**.',
    },
    // — Final summary —
    {
      delay: 26800,
      content:
        "🎉 **All 3 sessions are approved!** Your leave is fully confirmed, Dr. Chen.\n\n📋 Schedule auto-updated\n📩 Patients notified of physician change\n🛌 Enjoy your day off!",
    },
    {
      delay: 29400,
      content: ({ reason }) => reasonClosing(reason),
    },
  ],

  // ── Morning off tomorrow ───────────────────────────────────────
  // Step 1: ask for the reason (entry point from user input)
  'leave-morning-off': [
    {
      delay: 900,
      content:
        "Understood, Dr. Chen. 🙏\n\nBefore I block your availability for tomorrow morning, could you share the **reason for your leave**?",
      actions: [
        {
          id: 'reason-medical',
          setReason: 'medical',
          label: 'Medical / Health',
          icon: 'heart',
          variant: 'secondary',
          nextFlow: 'leave-morning-confirm',
          userEcho: "It's a medical / health issue",
        },
        {
          id: 'reason-family',
          setReason: 'family',
          label: 'Family emergency',
          icon: 'users',
          variant: 'secondary',
          nextFlow: 'leave-morning-confirm',
          userEcho: 'Family emergency',
        },
        {
          id: 'reason-personal',
          setReason: 'personal',
          label: 'Personal matter',
          icon: 'user',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: 'Personal matter',
        },
        {
          id: 'reason-professional',
          setReason: 'professional',
          label: 'Professional commitment',
          icon: 'briefcase',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: 'Professional commitment elsewhere',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Never mind',
        },
      ],
    },
  ],

  // Step 2: reason was accepted — show the affected session and confirm
  'leave-morning-confirm': [
    {
      delay: 800,
      content:
        "Thanks for sharing. Let me check tomorrow morning's schedule...",
    },
    {
      delay: 1800,
      content:
        "You'd be **unavailable tomorrow morning** (8:00 AM – 12:00 PM).\n\n📋 1 session affected: **Morning Rounds** (8:00 – 10:00 AM)\n\nShall I find a replacement?",
      actions: [
        {
          id: 'yes',
          label: 'Find a replacement',
          icon: 'check',
          variant: 'primary',
          setPendingFlow: 'leave-morning-confirmed',
          nextFlow: 'briefing-ask',
          userEcho: 'Yes, find a replacement',
        },
        {
          id: 'modify',
          label: 'Change times',
          icon: 'pencil',
          variant: 'secondary',
          nextFlow: 'modify-leave',
          userEcho: 'I need different hours',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Never mind',
        },
      ],
    },
  ],

  'leave-morning-confirmed': [
    {
      delay: 700,
      content:
        '✅ Got it — your handover will be attached to the request.\n\n📩 Forwarding to an available alternate physician...',
    },
    {
      delay: 2800,
      content:
        "✅ Request has been sent to an alternate physician.\n\n⏳ Your leave is now in **PENDING** status — it will remain pending until a physician accepts. I'll notify you the moment a response comes in.",
    },
    {
      delay: 5200,
      content:
        '🤖 System has forwarded the **Morning Rounds** request to alternate physician **Dr. Park**. Awaiting response...',
    },
    {
      delay: 9800,
      content:
        '🔔 **Dr. Park has accepted** the request!\n\n✅ Morning Rounds (8:00 – 10:00 AM) is now **approved**.',
    },
    {
      delay: 12400,
      content:
        '🎉 All done, Dr. Chen! Your morning is blocked and Dr. Park will cover Morning Rounds.\n\n📋 Schedule auto-updated\n📩 Patients notified',
    },
    {
      delay: 14800,
      content: ({ reason }) => reasonClosing(reason),
    },
  ],

  // ── Afternoon off ──────────────────────────────────────────────
  // Step 1: ask for reason
  'leave-friday-afternoon-only': [
    {
      delay: 900,
      content:
        "Got it, Dr. Chen. 🙏\n\nBefore I block your afternoon session, could you share the **reason for your leave**?",
      actions: [
        {
          id: 'reason-medical',
          setReason: 'medical',
          label: 'Medical / Health',
          icon: 'heart',
          variant: 'secondary',
          nextFlow: 'leave-friday-confirm',
          userEcho: "It's a medical / health issue",
        },
        {
          id: 'reason-family',
          setReason: 'family',
          label: 'Family emergency',
          icon: 'users',
          variant: 'secondary',
          nextFlow: 'leave-friday-confirm',
          userEcho: 'Family emergency',
        },
        {
          id: 'reason-personal',
          setReason: 'personal',
          label: 'Personal matter',
          icon: 'user',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: 'Personal matter',
        },
        {
          id: 'reason-professional',
          setReason: 'professional',
          label: 'Professional commitment',
          icon: 'briefcase',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: 'Professional commitment elsewhere',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Never mind',
        },
      ],
    },
  ],

  // Step 2: reason accepted — show sessions + confirm
  'leave-friday-confirm': [
    {
      delay: 800,
      content: 'Thanks for sharing. Pulling up the afternoon schedule...',
    },
    {
      delay: 1800,
      content:
        "You'll be **unavailable in the afternoon** (1:00 PM – 5:00 PM) and **available in the morning**.\n\n📋 2 afternoon sessions need coverage:\n• Afternoon Clinic (1:00 – 3:00 PM)\n• Evening Consult (4:00 – 5:00 PM)\n\nShall I search for replacements?",
      actions: [
        {
          id: 'yes',
          label: 'Find replacements',
          icon: 'check',
          variant: 'primary',
          setPendingFlow: 'leave-friday-outreach',
          nextFlow: 'briefing-ask',
          userEcho: 'Find replacements',
        },
        {
          id: 'modify',
          label: 'Change details',
          icon: 'pencil',
          variant: 'secondary',
          nextFlow: 'modify-leave',
          userEcho: 'Change details',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Never mind',
        },
      ],
    },
  ],

  'leave-friday-outreach': [
    {
      delay: 700,
      content:
        '✅ Got it — your handover will be attached to the request.\n\n📩 Forwarding to available alternate physicians...',
    },
    {
      delay: 2800,
      content:
        "✅ Request has been sent to alternate physicians.\n\n⏳ Your leave is now in **PENDING** status — it will remain pending until a physician accepts each session. I'll notify you the moment a response comes in.",
    },
    // — Afternoon Clinic —
    {
      delay: 5200,
      content:
        '🤖 System has forwarded the **Afternoon Clinic** request to alternate physician **Dr. Kim**. Awaiting response...',
    },
    {
      delay: 9800,
      content:
        '🔔 **Dr. Kim has accepted** the request!\n\n✅ Afternoon Clinic (1:00 – 3:00 PM) is now **approved**.',
    },
    // — Evening Consult —
    {
      delay: 12400,
      content:
        '🤖 System has forwarded the **Evening Consult** request to alternate physician **Dr. Davis**. Awaiting response...',
    },
    {
      delay: 17000,
      content:
        '🔔 **Dr. Davis has accepted** the request!\n\n✅ Evening Consult (4:00 – 5:00 PM) is now **approved**.',
    },
    {
      delay: 19600,
      content:
        '🎉 **Both afternoon sessions are approved!** Your afternoon is fully covered, Dr. Chen.\n\n📋 Schedule auto-updated\n📩 Patients notified',
    },
    {
      delay: 22000,
      content:
        '✅ Your **afternoon leave request has been accepted**. Enjoy your time off, Dr. Chen!',
    },
    {
      delay: 24400,
      content: ({ reason }) => reasonClosing(reason),
    },
  ],

  // ── Multi-day leave ────────────────────────────────────────────
  // Step 1: ask for reason (multi-day needs extra scrutiny)
  'leave-multi-day': [
    {
      delay: 900,
      content:
        "A 2-day leave is a larger request, Dr. Chen. 🙏\n\nBefore I submit this for admin approval, could you share the **reason for your leave**?",
      actions: [
        {
          id: 'reason-medical',
          setReason: 'medical',
          label: 'Medical / Health',
          icon: 'heart',
          variant: 'secondary',
          nextFlow: 'leave-multi-confirm',
          userEcho: "It's a medical / health issue",
        },
        {
          id: 'reason-family',
          setReason: 'family',
          label: 'Family emergency',
          icon: 'users',
          variant: 'secondary',
          nextFlow: 'leave-multi-confirm',
          userEcho: 'Family emergency',
        },
        {
          id: 'reason-personal',
          setReason: 'personal',
          label: 'Personal matter',
          icon: 'user',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: 'Personal matter',
        },
        {
          id: 'reason-professional',
          setReason: 'professional',
          label: 'Professional commitment',
          icon: 'briefcase',
          variant: 'secondary',
          nextFlow: 'leave-rejected',
          userEcho: 'Professional commitment elsewhere',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Never mind',
        },
      ],
    },
  ],

  // Step 2: reason accepted — summarize affected sessions + ask to submit
  'leave-multi-confirm': [
    {
      delay: 900,
      content:
        'Thanks for sharing. Summarizing the affected sessions...',
    },
    {
      delay: 2000,
      content:
        "Here's your **2-day leave request**:\n\n📋 5 sessions affected:\n• Day 1: Morning Rounds, Afternoon Clinic, Evening Consult\n• Day 2: Morning Rounds, Afternoon Clinic\n\nThis requires **admin approval** before I can start outreach. Submit the request?",
      actions: [
        {
          id: 'submit',
          label: 'Submit for approval',
          icon: 'shield',
          variant: 'primary',
          setPendingFlow: 'leave-multi-process',
          nextFlow: 'briefing-ask',
          userEcho: 'Submit it',
        },
        {
          id: 'modify',
          label: 'Edit dates',
          icon: 'pencil',
          variant: 'secondary',
          nextFlow: 'modify-leave',
          userEcho: 'Edit dates',
        },
        {
          id: 'cancel',
          label: 'Cancel',
          icon: 'x',
          variant: 'ghost',
          nextFlow: 'leave-cancelled',
          userEcho: 'Cancel',
        },
      ],
    },
  ],

  // Continuous flow: submit → notify alternates → wait for acceptances →
  // admin approval (triggered by successful coverage) → final summary.
  // Admin only approves once all sessions have been covered by alternates.
  'leave-multi-process': [
    {
      delay: 700,
      content:
        '✅ Got it — your handover will be attached to the request.\n\n📨 Submitting your 2-day leave request to **Admin Morgan**...',
    },
    {
      delay: 3100,
      content:
        "📩 **Alternate physicians** across both days have been **notified**. Once their responses come in, Admin Morgan will approve your leave request.",
    },
    {
      delay: 5400,
      content:
        "⏳ Your request is now in **PENDING** status — I'll notify you as each physician accepts.",
    },
    // Day 1 — summarized acceptance
    {
      delay: 10100,
      content:
        '🔔 **Day 1** — All 3 sessions accepted:\n• Morning Rounds → **Dr. Park** ✅\n• Afternoon Clinic → **Dr. Kim** ✅\n• Evening Consult → **Dr. Davis** ✅',
    },
    // Day 2 — summarized acceptance
    {
      delay: 14900,
      content:
        '🔔 **Day 2** — Both sessions accepted:\n• Morning Rounds → **Dr. Nguyen** ✅\n• Afternoon Clinic → **Dr. Osei** ✅',
    },
    // Admin approval triggered by successful coverage
    {
      delay: 18200,
      content:
        '✅ **Admin Morgan has approved your leave request!** All 5 sessions are now fully covered.',
    },
    // Final summary
    {
      delay: 20400,
      content:
        "🎉 Your **2-day leave is fully confirmed**, Dr. Chen.\n\n📋 Schedule auto-updated\n📩 Patients notified\n🛌 Enjoy your time off!",
    },
    {
      delay: 22600,
      content: ({ reason }) => reasonClosing(reason),
    },
  ],

  // ── Shared sub-flows ───────────────────────────────────────────
  // Shared intermediate step — asks the physician to provide a brief
  // handover about their scheduled patients so the alternate has context.
  // Routes back to whichever outreach flow was stashed via setPendingFlow.
  'briefing-ask': [
    {
      delay: 900,
      content:
        "📋 Before I forward to the alternate physician(s), here's the **patient context** I'll be attaching so they can step in smoothly:\n\n🩺 **Rounds you were scheduled to check:**\n• **Mr. Ahmed** — post-op care (leg fracture from a road accident)\n• **Mrs. Chen** — cardiac monitoring under observation\n\n📅 **Appointments booked with you:**\n• **Sarah** — follow-up for fever check\n• **David** — routine blood pressure review\n• **Maria** — post-operative review\n\nAnything you'd like to **add or flag** before I forward this?",
      actions: [
        {
          id: 'brief-ok',
          label: 'Looks good, forward as-is',
          icon: 'check',
          variant: 'primary',
          nextFlow: '__continue__',
          userEcho: 'Looks good — forward as-is',
        },
        {
          id: 'brief-flag',
          label: 'Flag an urgent case',
          icon: 'alert',
          variant: 'danger',
          nextFlow: '__continue__',
          userEcho: "Flag Mr. Ahmed — accident case, needs close monitoring",
        },
        {
          id: 'brief-note',
          label: 'Add a personal note',
          icon: 'pencil',
          variant: 'secondary',
          nextFlow: '__continue__',
          userEcho: "I'll leave a note in the shared record for the alternate",
        },
      ],
    },
  ],

  'modify-leave': [
    {
      delay: 700,
      content:
        'No problem — what would you like to change?',
      actions: [
        {
          id: 'dates',
          label: 'Change dates',
          icon: 'calendar',
          variant: 'secondary',
          nextFlow: 'modify-follow',
          userEcho: 'Change dates',
        },
        {
          id: 'hours',
          label: 'Change hours',
          icon: 'pencil',
          variant: 'secondary',
          nextFlow: 'modify-follow',
          userEcho: 'Change hours',
        },
        {
          id: 'sessions',
          label: 'Change sessions',
          icon: 'pencil',
          variant: 'secondary',
          nextFlow: 'modify-follow',
          userEcho: 'Change sessions',
        },
      ],
    },
  ],

  'modify-follow': [
    {
      delay: 700,
      content:
        'Go ahead and type the new details below — I\'ll re-calculate affected sessions and walk you through confirmation again.',
    },
  ],

  'leave-cancelled': [
    {
      delay: 600,
      content:
        "Okay — request cancelled. Nothing has been submitted. Let me know when you're ready!",
    },
  ],

  // Triggered when the reason doesn't meet the bar for disrupting patient
  // care (e.g. "Personal matter", "Professional commitment elsewhere").
  'leave-rejected': [
    {
      delay: 900,
      content:
        "I understand, Dr. Chen — but the reason provided doesn't appear urgent enough to disrupt your scheduled patient sessions right now. 😕",
    },
    {
      delay: 2400,
      content:
        "❌ Unfortunately, your leave request has been **cancelled**.\n\nIf this is actually a critical matter, please reach out to **Admin Morgan** directly for manual review.",
    },
  ],

  'wrap-up': [
    {
      delay: 500,
      content:
        "You're welcome, Dr. Chen 😊 I'll keep monitoring and ping you on any updates. Type anything here to start a new request.",
    },
  ],

  // ── Default clarification ──────────────────────────────────────
  default: [
    {
      delay: 800,
      content:
        "I think you're asking about a **leave/unavailability**. To confirm:",
      actions: [
        {
          id: 'today',
          label: 'Full day today',
          icon: 'calendar',
          variant: 'secondary',
          nextFlow: 'leave-today-full',
          userEcho: "Full day today",
        },
        {
          id: 'tomorrow-morning',
          label: 'Tomorrow morning only',
          icon: 'calendar',
          variant: 'secondary',
          nextFlow: 'leave-morning-off',
          userEcho: 'Tomorrow morning only',
        },
        {
          id: 'multi',
          label: 'Multiple days',
          icon: 'calendar',
          variant: 'secondary',
          nextFlow: 'leave-multi-day',
          userEcho: 'Multiple days',
        },
      ],
    },
  ],
};

// Follow-up Q&A responses (pure text, no flow continuation)
const followUpReplies: { keywords: string[]; response: string }[] = [
  {
    keywords: ['how much time', 'how long', 'when will', 'notify', 'notification', 'update', 'how soon'],
    response:
      "You'll receive a **real-time notification** as soon as a replacement physician confirms. Typically:\n\n⚡ **Outreach sent** — within 30 seconds\n⏱️ **First response** — 15–30 minutes\n✅ **Confirmation** — 1–2 hours\n\nAfter 4 hours with no response, the system auto-escalates to admin.",
  },
  {
    keywords: ['who', 'replacement', 'replace me', 'covering', 'who is covering', 'assigned'],
    response:
      'The AI matching engine picks replacements based on:\n\n🏥 **Specialty match**\n📅 **Availability** (no double-booking)\n⭐ **Match score** (experience, preference, workload)\n\nYou\'ll see the assigned physician in your confirmation notification.',
  },
  {
    keywords: ['status', 'progress', 'where', 'check', 'track'],
    response:
      'Track your leave request in:\n\n📋 **Schedule Cancellation** — affected sessions\n🔔 **Notifications** — live updates\n📊 **Dashboard** — overview\n\nCurrent status: Being processed by the AI matching engine.',
  },
  {
    keywords: ['thank', 'thanks', 'great', 'perfect', 'awesome', 'cool'],
    response: "You're welcome! 😊 Ping me anytime. Have a good day, Dr. Chen!",
  },
  {
    keywords: ['help', 'what can you do', 'options', 'what else'],
    response:
      "Here's what I can help with:\n\n💬 **Request leave**\n📅 **Check schedule**\n🔍 **Track requests**\n❌ **Cancel leave**\n❓ **Answer questions**\n\nJust type naturally.",
  },
  {
    keywords: ['schedule', 'sessions', 'upcoming', 'my sessions', 'what sessions'],
    response:
      'Your upcoming sessions, Dr. Chen:\n\n📋 **Today**\n• Morning Rounds — 8:00 – 10:00 AM\n• Afternoon Clinic — 1:00 – 3:00 PM\n• Evening Consult — 4:00 – 5:00 PM\n\n📋 **Tomorrow**\n• Morning Rounds — 8:00 – 10:00 AM\n• Afternoon Clinic — 1:00 – 3:00 PM',
  },
];

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function matchFlowKey(text: string): string | null {
  const lower = text.trim().toLowerCase();
  const exact: Record<string, string> = {
    "i can't attend today's sessions": 'leave-today-full',
    'i need to take the morning off tomorrow': 'leave-morning-off',
    'i need an afternoon off': 'leave-friday-afternoon-only',
    'cancel my sessions for the next 2 days': 'leave-multi-day',
  };
  if (exact[lower]) return exact[lower];
  if (lower.includes('next 2 days') || lower.includes('2 days') || lower.includes('multiple days')) return 'leave-multi-day';
  if (lower.includes('afternoon off') || lower.includes('afternoon only')) return 'leave-friday-afternoon-only';
  if (lower.includes('morning off') || lower.includes('morning')) return 'leave-morning-off';
  if (lower.includes("can't attend") || lower.includes('full day')) return 'leave-today-full';
  return null;
}

const variantClasses: Record<ActionVariant, string> = {
  primary:
    'bg-teal-600 text-white border border-teal-600 hover:bg-teal-700 hover:border-teal-700 shadow-sm',
  secondary:
    'bg-white text-teal-700 border border-teal-300 hover:bg-teal-50',
  ghost:
    'bg-transparent text-slate-500 border border-slate-200 hover:bg-slate-50 hover:text-slate-700',
  danger:
    'bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100',
  success:
    'bg-emerald-600 text-white border border-emerald-600 hover:bg-emerald-700',
};

export default function ChatLeaveRequest() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'ai-welcome',
      sender: 'ai',
      content:
        "Hi Dr. Chen! 👋 I'm your **ShiftAI Assistant**. How can I help you today?\n\nTell me about any upcoming leave or unavailability and I'll walk you through it step by step — finding replacements, handling outreach, and updating your schedule.",
      timestamp: new Date().toISOString(),
    },
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  // Tracks the reason the physician picked at the start of a request, so
  // the final flow step can personalize its closing line.
  const reasonRef = useRef<ReasonKey | null>(null);
  // Flow key to resume after a shared intermediate step (e.g. briefing).
  const pendingFlowRef = useRef<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const runFlow = (flowKey: string) => {
    const flow = flows[flowKey];
    if (!flow) return;

    flow.forEach((step, i) => {
      // Typing indicator appears ~700ms before each message and hides when
      // the message arrives — during long gaps the dots disappear, so it
      // feels like we're "waiting" for an external event (e.g. a physician
      // replying) rather than one continuous AI reply. THINKING_DELAY_MS is
      // added on top so every message has a visible "thinking" pause.
      const totalDelay = step.delay + THINKING_DELAY_MS;
      const typingStart = Math.max(0, totalDelay - 1200);
      setTimeout(() => setTyping(true), typingStart);

      setTimeout(() => {
        setTyping(false);
        const resolvedContent =
          typeof step.content === 'function'
            ? step.content({ reason: reasonRef.current })
            : step.content;
        setMessages(prev => [
          ...prev,
          {
            id: `ai-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
            sender: 'ai',
            content: resolvedContent,
            timestamp: new Date().toISOString(),
            actions: step.actions,
          },
        ]);
      }, totalDelay);
    });
  };

  const pushUserMessage = (text: string) => {
    setMessages(prev => [
      ...prev,
      {
        id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sender: 'user',
        content: text,
        timestamp: new Date().toISOString(),
      },
    ]);
  };

  const handleAction = (messageId: string, action: ChatAction) => {
    // Capture reason so the final closing message can be personalized.
    if (action.setReason) {
      reasonRef.current = action.setReason;
    }
    // Stash a flow key to resume after an inserted intermediate step.
    if (action.setPendingFlow) {
      pendingFlowRef.current = action.setPendingFlow;
    }

    // Lock the buttons on the originating message
    setMessages(prev =>
      prev.map(m =>
        m.id === messageId
          ? { ...m, actionsResolved: true, resolvedLabel: action.label }
          : m
      )
    );

    if (action.userEcho) {
      pushUserMessage(action.userEcho);
    }

    if (action.navigateTo) {
      setTimeout(() => navigate(action.navigateTo!), 400);
      return;
    }

    if (action.nextFlow) {
      let flowKey = action.nextFlow;
      // Sentinel: resume whatever flow was stashed via setPendingFlow.
      if (flowKey === '__continue__') {
        const pending = pendingFlowRef.current;
        pendingFlowRef.current = null;
        if (!pending) return;
        flowKey = pending;
      }
      runFlow(flowKey);
    }
  };

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    pushUserMessage(text.trim());
    setInput('');

    const lower = text.trim().toLowerCase();
    const flowKey = matchFlowKey(lower);

    if (flowKey) {
      runFlow(flowKey);
      return;
    }

    // Try follow-up Q&A
    const followUp = followUpReplies.find(f =>
      f.keywords.some(kw => lower.includes(kw))
    );

    if (followUp) {
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        setMessages(prev => [
          ...prev,
          {
            id: `ai-${Date.now()}`,
            sender: 'ai',
            content: followUp.response,
            timestamp: new Date().toISOString(),
          },
        ]);
      }, 800 + THINKING_DELAY_MS);
      return;
    }

    runFlow('default');
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Chat header — sticky, full width */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-slate-100 bg-white/90 backdrop-blur-sm sticky top-0 z-10">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shadow-sm">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-800">ShiftAI Assistant</p>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <p className="text-xs text-emerald-600">Online · Responds instantly</p>
          </div>
        </div>
      </div>

      {/* Messages — full-width scroll area, centered content */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto w-full px-6 py-6 space-y-4">
          {/* System message */}
          <div className="flex justify-center">
            <span className="text-xs text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
              Today
            </span>
          </div>

          <AnimatePresence initial={false}>
            {messages.map(msg => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'} gap-2.5`}
              >
                {msg.sender === 'ai' && (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shrink-0 mt-1 shadow-sm">
                    <Bot className="w-4 h-4 text-white" />
                  </div>
                )}
                <div className="flex flex-col gap-2 max-w-[85%] sm:max-w-[75%] md:max-w-[65%] lg:max-w-[60%]">
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm shadow-sm ${
                      msg.sender === 'user'
                        ? 'bg-teal-500 text-white rounded-br-sm'
                        : 'bg-slate-100 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    <MessageContent content={msg.content} />
                    <div className={`flex items-center gap-1 mt-1.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <span className={`text-xs ${msg.sender === 'user' ? 'text-teal-200' : 'text-slate-400'}`}>
                        {formatTime(msg.timestamp)}
                      </span>
                      {msg.sender === 'user' && (
                        <CheckCheck className="w-3 h-3 text-teal-200" />
                      )}
                    </div>
                  </div>

                  {/* Inline action buttons */}
                  {msg.sender === 'ai' && msg.actions && msg.actions.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.15 }}
                      className="flex flex-wrap gap-2 pl-1"
                    >
                      {msg.actionsResolved ? (
                        <div className="inline-flex items-center gap-1.5 text-xs text-slate-400 italic px-2 py-1">
                          <CheckCheck className="w-3 h-3" />
                          You chose: {msg.resolvedLabel}
                        </div>
                      ) : (
                        msg.actions.map(action => {
                          const Icon = action.icon ? ICONS[action.icon] : null;
                          const variant = action.variant ?? 'secondary';
                          return (
                            <button
                              key={action.id}
                              onClick={() => handleAction(msg.id, action)}
                              className={`inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-full transition-all hover:scale-[1.02] ${variantClasses[variant]}`}
                            >
                              {Icon && <Icon className="w-3.5 h-3.5" />}
                              {action.label}
                            </button>
                          );
                        })
                      )}
                    </motion.div>
                  )}
                </div>
              </motion.div>
            ))}

            {typing && (
              <motion.div
                key="typing"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex gap-2.5"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-500 to-teal-600 flex items-center justify-center shrink-0 shadow-sm">
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="bg-slate-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5 shadow-sm">
                  {[0, 1, 2].map(i => (
                    <div
                      key={i}
                      className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer — full width, centered content */}
      <div className="border-t border-slate-100 bg-white">
        <div className="max-w-4xl mx-auto w-full px-6 pt-3 pb-4">
          {/* Suggested Replies */}
          <div className="mb-3">
            <p className="text-xs text-slate-400 mb-2 flex items-center gap-1">
              <Zap className="w-3 h-3" /> Quick phrases
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestedReplies.map(reply => (
                <button
                  key={reply}
                  onClick={() => sendMessage(reply)}
                  className="text-xs bg-slate-100 hover:bg-teal-50 hover:text-teal-700 hover:border-teal-200 border border-slate-200 text-slate-600 px-3 py-1.5 rounded-full transition-colors"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <div className="flex items-center gap-2 bg-slate-50 rounded-2xl border border-slate-200 px-4 py-3 focus-within:border-teal-400 focus-within:ring-2 focus-within:ring-teal-100 transition-all">
            <input
              type="text"
              placeholder="Type your message..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
              className="flex-1 bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none"
            />
            <div className="flex items-center gap-2">
              <button className="text-slate-400 hover:text-slate-600 transition-colors">
                <Paperclip className="w-4 h-4" />
              </button>
              <button className="text-slate-400 hover:text-slate-600 transition-colors">
                <Mic className="w-4 h-4" />
              </button>
              <button
                onClick={() => sendMessage(input)}
                disabled={!input.trim()}
                className="w-9 h-9 bg-teal-500 disabled:opacity-40 hover:bg-teal-600 text-white rounded-xl flex items-center justify-center transition-colors shadow-sm"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
