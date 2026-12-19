'use client';

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CircleCheck,
  Clock,
  Loader2,
  PhoneCall,
  RotateCcw,
  Send,
  ShieldCheck,
  Siren,
  Sparkles,
  Stethoscope,
  TriangleExclamationPoint,
  UserRound,
  type LucideIcon,
} from 'lucide-react';
import { DoctorRecommendationCard } from '@/components/ai/DoctorRecommendationCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';
import type { TriageApiResponse, TriageResult, TriageUrgency } from '@/types/ai';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  result?: TriageResult;
  error?: boolean;
}

const URGENCY_META: Record<
  TriageUrgency,
  { label: string; hint: string; className: string; icon: LucideIcon }
> = {
  low: {
    label: 'Low urgency',
    hint: 'Routine consultation',
    className: 'border-primary/25 bg-primary/10 text-primary',
    icon: CircleCheck,
  },
  moderate: {
    label: 'Moderate urgency',
    hint: 'See a doctor soon',
    className: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400',
    icon: Clock,
  },
  urgent: {
    label: 'Urgent',
    hint: 'Seek emergency care now',
    className: 'border-destructive/35 bg-destructive/10 text-destructive',
    icon: Siren,
  },
};

const SYMPTOM_CHIPS: Array<{ label: string; message: string }> = [
  { label: 'Fever & sore throat', message: 'I have had a fever and sore throat for 2 days.' },
  {
    label: 'Chest tightness',
    message: 'I am feeling chest tightness and palpitations after climbing stairs.',
  },
  {
    label: 'Child with cough',
    message: 'My 4-year-old child has a dry cough and mild fever since yesterday.',
  },
  {
    label: 'Skin rash',
    message: 'I have an itchy red rash on my arm that appeared three days ago.',
  },
  {
    label: 'Knee pain',
    message: 'My right knee has been painful and swollen when walking for a week.',
  },
  {
    label: 'Persistent headache',
    message: 'I have had a persistent headache with dizziness for five days.',
  },
];

const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  text: "Assalamu Alaikum! I'm the Darul Shifa AI assistant. Tell me your symptoms in plain language and I'll suggest the right department, flag how urgent it might be, and show BMDC-verified specialists you can book. How are you feeling today?",
};

const HOW_IT_WORKS_STEPS: Array<{ title: string; description: string }> = [
  {
    title: 'Describe your symptoms',
    description: 'Type how you feel, how long it has lasted, and anything that makes it worse.',
  },
  {
    title: 'Get department & urgency',
    description: 'Receive a suggested department, an urgency level, and red-flag guidance.',
  },
  {
    title: 'Book a verified specialist',
    description: 'Choose from BMDC-verified doctors matched to your symptoms and budget.',
  },
];

const EMERGENCY_SIGNS: string[] = [
  'Chest pain or pressure lasting more than a few minutes',
  'Difficulty breathing or shortness of breath',
  'Face drooping, arm weakness, or slurred speech',
  'Severe bleeding, fainting, or a seizure',
  'Thoughts of self-harm or suicide',
];

const MAX_INPUT_LENGTH = 1500;
const MIN_INPUT_LENGTH = 3;

function AssistantAvatar() {
  return (
    <span
      className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"
      aria-hidden="true"
    >
      <Sparkles className="size-4" />
    </span>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end gap-2.5">
      <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line text-primary-foreground shadow-xs">
        {text}
      </div>
      <span
        className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground"
        aria-hidden="true"
      >
        <UserRound className="size-4" />
      </span>
    </div>
  );
}

function AssistantBubble({ message }: { message: ChatMessage }) {
  if (!message.result) {
    return (
      <div className="flex items-start gap-2.5">
        <AssistantAvatar />
        <div
          className={cn(
            'max-w-[88%] rounded-2xl rounded-tl-sm border px-4 py-3 text-sm leading-relaxed shadow-xs whitespace-pre-line',
            message.error
              ? 'border-destructive/30 bg-destructive/5 text-destructive'
              : 'border-border/70 bg-card text-foreground',
          )}
        >
          {message.text}
        </div>
      </div>
    );
  }

  const result = message.result;
  const urgency = URGENCY_META[result.urgency];
  const UrgencyIcon = urgency.icon;

  return (
    <div className="flex items-start gap-2.5">
      <AssistantAvatar />
      <div className="min-w-0 flex-1 space-y-3">
        <div className="rounded-2xl rounded-tl-sm border border-border/70 bg-card px-4 py-3 shadow-xs">
          <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
            {result.reply}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="gap-1">
              <Stethoscope className="size-3" aria-hidden="true" />
              {result.department}
            </Badge>
            <Badge variant="outline" className={cn('gap-1', urgency.className)}>
              <UrgencyIcon className="size-3" aria-hidden="true" />
              {urgency.label} · {urgency.hint}
            </Badge>
          </div>

          {result.urgency === 'urgent' && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs leading-relaxed text-destructive"
            >
              <Siren className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>
                These symptoms may need emergency care. Call{' '}
                <a href="tel:999" className="font-bold underline">
                  999
                </a>{' '}
                now or go to the nearest hospital emergency department immediately.
              </p>
            </div>
          )}

          <p className="mt-3 flex items-start gap-1.5 border-t border-border/60 pt-2.5 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span>{result.disclaimer}</span>
          </p>
        </div>

        {result.doctors.length > 0 && (
          <div className="space-y-2">
            <p className="px-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
              Recommended {result.department} specialists
            </p>
            <div className="grid gap-2">
              {result.doctors.map((doctor) => (
                <DoctorRecommendationCard key={doctor._id} doctor={doctor} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex items-start gap-2.5" role="status" aria-label="AI assistant is typing">
      <AssistantAvatar />
      <div className="rounded-2xl rounded-tl-sm border border-border/70 bg-card px-4 py-3 shadow-xs">
        <div className="flex items-center gap-1.5">
          <span className="size-2 animate-bounce rounded-full bg-primary/60 [animation-delay:-0.3s]" />
          <span className="size-2 animate-bounce rounded-full bg-primary/60 [animation-delay:-0.15s]" />
          <span className="size-2 animate-bounce rounded-full bg-primary/60" />
          <span className="ml-1.5 text-xs text-muted-foreground">Analysing your symptoms…</span>
        </div>
      </div>
    </div>
  );
}

export function AiAssistantView() {
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const sendingRef = useRef(false);
  const idRef = useRef(0);

  const nextId = () => {
    idRef.current += 1;
    return `msg-${Date.now()}-${idRef.current}`;
  };

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTo({ top: container.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  async function sendMessage(raw: string) {
    const text = raw.trim();
    if (text.length < MIN_INPUT_LENGTH || sendingRef.current) return;

    sendingRef.current = true;
    setLoading(true);
    setInput('');
    setMessages((prev) => [...prev, { id: nextId(), role: 'user', text }]);

    try {
      const res = await api.post<TriageApiResponse>(
        '/ai/triage',
        { message: text },
        { auth: false },
      );
      const result: TriageResult = {
        reply: res.reply,
        department: res.department,
        urgency: res.urgency,
        disclaimer: res.disclaimer,
        doctors: res.doctors ?? [],
      };
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'assistant', text: res.reply, result },
      ]);
    } catch (err: unknown) {
      let description =
        'Could not reach the AI service right now. Please check your connection and try again.';
      if (err instanceof ApiError) {
        description =
          err.status === 429
            ? err.message ||
              'Too many AI triage requests. Please wait about a minute and try again.'
            : err.message || description;
      }
      setMessages((prev) => [
        ...prev,
        { id: nextId(), role: 'assistant', text: description, error: true },
      ]);
    } finally {
      sendingRef.current = false;
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void sendMessage(input);
    }
  }

  function resetChat() {
    if (loading) return;
    setMessages([WELCOME_MESSAGE]);
    setInput('');
  }

  const trimmedLength = input.trim().length;
  const canSend = !loading && trimmedLength >= MIN_INPUT_LENGTH;

  return (
    <main className="bg-background">
      {/* Hero */}
      <section className="border-b border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <Badge variant="secondary" className="gap-1.5">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            AI Symptom Navigator
          </Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            AI Health Assistant
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Describe your symptoms in plain language. Our assistant suggests the right
            department, flags how urgent your case may be, and recommends BMDC-verified
            specialists in Dhaka you can book right away.
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Disclaimer banner */}
        <div
          role="note"
          className="mb-6 flex items-start gap-3 rounded-xl border border-amber-500/35 bg-amber-500/10 p-4"
        >
          <TriangleExclamationPoint
            className="mt-0.5 size-5 shrink-0 text-amber-700 dark:text-amber-400"
            aria-hidden="true"
          />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-foreground">Not a medical diagnosis</p>
            <p className="leading-relaxed text-muted-foreground">
              This assistant provides general medical navigation only and is not a substitute
              for professional diagnosis or treatment. For life-threatening emergencies in
              Bangladesh, call{' '}
              <a href="tel:999" className="font-semibold text-destructive hover:underline">
                999
              </a>{' '}
              or go to the nearest hospital emergency department immediately.
            </p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
          {/* Chat panel */}
          <Card className="flex flex-col overflow-hidden">
            <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 border-b border-border/60">
              <div className="flex items-center gap-3">
                <span
                  className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
                  aria-hidden="true"
                >
                  <Sparkles className="size-5" />
                </span>
                <div>
                  <CardTitle className="text-base">Darul Shifa AI Assistant</CardTitle>
                  <CardDescription className="flex items-center gap-1.5 text-xs">
                    <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                    Online · Gemini-powered triage
                  </CardDescription>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetChat}
                disabled={loading || messages.length <= 1}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Clear chat
              </Button>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col gap-4 p-0">
              <div
                ref={scrollRef}
                role="log"
                aria-live="polite"
                aria-label="AI assistant conversation"
                className="max-h-[32rem] min-h-[24rem] space-y-4 overflow-y-auto px-4 py-5 sm:px-6"
              >
                {messages.map((message) =>
                  message.role === 'user' ? (
                    <UserBubble key={message.id} text={message.text} />
                  ) : (
                    <AssistantBubble key={message.id} message={message} />
                  ),
                )}
                {loading && <TypingBubble />}
              </div>

              <div className="border-t border-border/60 bg-muted/20 px-4 py-4 sm:px-6">
                <div
                  className="mb-3 flex gap-2 overflow-x-auto pb-1"
                  aria-label="Suggested symptoms"
                >
                  {SYMPTOM_CHIPS.map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      disabled={loading}
                      onClick={() => void sendMessage(chip.message)}
                      className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="flex items-end gap-2">
                  <div className="flex-1">
                    <label htmlFor="ai-symptom-input" className="sr-only">
                      Describe your symptoms
                    </label>
                    <Textarea
                      id="ai-symptom-input"
                      rows={2}
                      value={input}
                      maxLength={MAX_INPUT_LENGTH}
                      disabled={loading}
                      onChange={(event) => setInput(event.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Describe your symptoms, e.g. fever and sore throat for 2 days…"
                      className="min-h-[3.25rem] resize-none"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="icon"
                    disabled={!canSend}
                    aria-label="Send message"
                    className="size-10 shrink-0"
                  >
                    {loading ? (
                      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </form>

                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span>Press Enter to send · Shift + Enter for a new line</span>
                  <span>
                    {input.length}/{MAX_INPUT_LENGTH} · Up to 10 questions per minute
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Sidebar */}
          <aside className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">How it works</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ol className="space-y-3">
                  {HOW_IT_WORKS_STEPS.map((step, index) => (
                    <li key={step.title} className="flex gap-3">
                      <span
                        className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary"
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{step.title}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                          {step.description}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
                <Button asChild variant="outline" size="sm" className="w-full">
                  <Link href="/how-it-works">
                    Read the patient guide
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="border-destructive/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Siren className="size-4 text-destructive" aria-hidden="true" />
                  When to call 999
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2 text-xs leading-relaxed text-muted-foreground">
                  {EMERGENCY_SIGNS.map((sign) => (
                    <li key={sign} className="flex items-start gap-2">
                      <span
                        className="mt-1.5 size-1.5 shrink-0 rounded-full bg-destructive"
                        aria-hidden="true"
                      />
                      <span>{sign}</span>
                    </li>
                  ))}
                </ul>
                <Button asChild variant="destructive" className="w-full">
                  <a href="tel:999">
                    <PhoneCall className="size-4" aria-hidden="true" />
                    Call 999 now
                  </a>
                </Button>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  Emergency ambulance services in Bangladesh are free and available 24/7.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Prefer to browse?</CardTitle>
                <CardDescription className="text-xs leading-relaxed">
                  Search all verified specialists by department, fee, and city.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline" className="w-full">
                  <Link href="/doctors">
                    <Stethoscope className="size-4" aria-hidden="true" />
                    Browse Specialists
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </aside>
        </div>
      </section>
    </main>
  );
}
