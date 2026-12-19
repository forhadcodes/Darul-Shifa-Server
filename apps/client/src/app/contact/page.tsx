'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  Ambulance,
  CircleCheck,
  Clock,
  ExternalLink,
  Headset,
  Loader2,
  Mail,
  MapPin,
  PhoneCall,
  Send,
} from 'lucide-react';
import { useAuth } from '@/components/auth/AuthProvider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/useToast';
import { api, ApiError } from '@/lib/api';
import { cn } from '@/lib/utils';

interface TicketForm {
  name: string;
  email: string;
  subject: string;
  message: string;
}

type TicketFieldErrors = Partial<Record<keyof TicketForm, string>>;

interface CreatedTicket {
  ticketId: string;
  subject: string;
  email: string;
}

const EMPTY_FORM: TicketForm = { name: '', email: '', subject: '', message: '' };

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MIN = 2;
const NAME_MAX = 80;
const SUBJECT_MIN = 3;
const SUBJECT_MAX = 160;
const MESSAGE_MIN = 10;
const MESSAGE_MAX = 3000;

const SUBJECT_SUGGESTIONS = [
  'Booking or payment issue',
  'Prescription or medical records',
  'Doctor verification query',
  'Technical problem',
] as const;

const HOTLINES = [
  {
    label: 'Darul Shifa Patient Support',
    number: '+880 1710-456789',
    tel: '+8801710456789',
    note: 'Sat–Thu, 9:00 AM – 9:00 PM · Fri, 2:00 PM – 9:00 PM',
    urgent: false,
  },
  {
    label: 'Clinic & Doctor Onboarding',
    number: '+880 1810-789012',
    tel: '+8801810789012',
    note: 'Sat–Thu, 10:00 AM – 6:00 PM · BMDC verification help',
    urgent: false,
  },
  {
    label: 'National Emergency Service',
    number: '999',
    tel: '999',
    note: '24/7 ambulance, fire and police emergency response across Bangladesh',
    urgent: true,
  },
] as const;

const OFFICE_ADDRESS =
  'House 42, Road 11, Block C, Banani, Dhaka 1213, Bangladesh';
const SUPPORT_EMAIL = 'support@darulshifa.com';
const MAP_EMBED_SRC =
  'https://maps.google.com/maps?q=Banani%2C%20Dhaka%2C%20Bangladesh&t=&z=14&ie=UTF8&iwloc=&output=embed';
const MAP_LINK =
  'https://www.google.com/maps/search/?api=1&query=Banani+Dhaka+Bangladesh';

function validateTicket(form: TicketForm): TicketFieldErrors {
  const errors: TicketFieldErrors = {};
  const name = form.name.trim();
  const email = form.email.trim();
  const subject = form.subject.trim();
  const message = form.message.trim();

  if (name.length < NAME_MIN || name.length > NAME_MAX) {
    errors.name = `Please enter your full name (${NAME_MIN}–${NAME_MAX} characters).`;
  }
  if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Please enter a valid email address, e.g. name@example.com.';
  }
  if (subject.length < SUBJECT_MIN || subject.length > SUBJECT_MAX) {
    errors.subject = `Subject must be ${SUBJECT_MIN}–${SUBJECT_MAX} characters.`;
  }
  if (message.length < MESSAGE_MIN) {
    errors.message = `Please describe your issue in at least ${MESSAGE_MIN} characters.`;
  } else if (message.length > MESSAGE_MAX) {
    errors.message = `Message cannot exceed ${MESSAGE_MAX} characters.`;
  }

  return errors;
}

export default function ContactPage() {
  const toast = useToast();
  const { user } = useAuth();

  const [form, setForm] = useState<TicketForm>(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState<TicketFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState<CreatedTicket | null>(null);

  // Prefill name and email once for signed-in patients.
  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      email: prev.email || user.email || '',
    }));
  }, [user]);

  function updateField<K extends keyof TicketForm>(key: K, value: TicketForm[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    const errors = validateTicket(form);
    setFieldErrors(errors);
    setFormError(null);

    if (Object.keys(errors).length > 0) {
      toast.error('Please review the highlighted fields', {
        description: 'A few details need your attention before we can create the ticket.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        subject: form.subject.trim(),
        message: form.message.trim(),
      };

      const res = await api.post<{
        success: boolean;
        ticketId?: string;
        data?: { ticketId?: string };
      }>('/support', payload, { auth: false });

      const ticketId = res.ticketId ?? res.data?.ticketId ?? 'TKT-CREATED';
      setTicket({ ticketId, subject: payload.subject, email: payload.email });
      setFieldErrors({});

      toast.success('Support ticket created', {
        description: `Your reference is ${ticketId}. We will reply to ${payload.email} within one business day.`,
      });
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to send your message right now. Please try again.';
      setFormError(message);
      toast.error('Could not send your message', { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  function startNewTicket() {
    setTicket(null);
    setForm({
      name: user?.name ?? '',
      email: user?.email ?? '',
      subject: '',
      message: '',
    });
    setFieldErrors({});
    setFormError(null);
  }

  return (
    <main className="bg-background">
      <section className="border-b border-border/70 bg-muted/35">
        <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <Badge variant="secondary" className="mb-3 gap-1.5">
            <Headset className="size-3.5 text-primary" aria-hidden="true" />
            Contact &amp; Support
          </Badge>
          <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            We&apos;re here to help
          </h1>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground sm:text-base">
            Questions about a booking, a payment receipt, a prescription, or joining as a doctor?
            Send us a message and we will get back to you with a tracked ticket reference.
          </p>

          <div className="mt-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <Ambulance
              className="mt-0.5 size-5 shrink-0 text-destructive"
              aria-hidden="true"
            />
            <p className="text-sm leading-relaxed text-foreground">
              <span className="font-semibold">Medical emergency? </span>
              Call{' '}
              <a href="tel:999" className="font-semibold text-destructive hover:underline">
                999
              </a>{' '}
              or go to the nearest hospital emergency department immediately. Please do not use
              this form for urgent medical problems.
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
          <Card className="shadow-soft">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Send className="size-4 text-primary" aria-hidden="true" />
                Send Us a Message
              </CardTitle>
              <CardDescription>
                Every message creates a support ticket. Keep the ticket ID for follow-ups.
              </CardDescription>
            </CardHeader>

            <CardContent>
              {ticket ? (
                <div className="flex flex-col items-center gap-4 rounded-xl border border-primary/20 bg-secondary/40 px-4 py-8 text-center">
                  <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <CircleCheck className="size-7" aria-hidden="true" />
                  </span>
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-foreground">Ticket created</h2>
                    <p className="mx-auto max-w-md text-sm text-muted-foreground">
                      Thanks, {ticket.email.split('@')[0] || 'there'}. Our support team has received
                      your message about &ldquo;{ticket.subject}&rdquo; and will reply to{' '}
                      <span className="font-medium text-foreground">{ticket.email}</span> within
                      one business day.
                    </p>
                  </div>
                  <div className="rounded-lg border border-primary/25 bg-background px-4 py-2">
                    <p className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
                      Your Ticket ID
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold text-primary">
                      {ticket.ticketId}
                    </p>
                  </div>
                  <div className="flex flex-wrap justify-center gap-2">
                    <Button type="button" variant="outline" onClick={startNewTicket}>
                      Send another message
                    </Button>
                    <Button asChild variant="ghost">
                      <Link href="/doctors">Back to Doctors</Link>
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={(event) => void handleSubmit(event)} noValidate className="space-y-4">
                  {formError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-sm text-destructive"
                    >
                      {formError}
                    </div>
                  )}

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="text-sm font-medium text-foreground"
                      >
                        Full Name
                      </label>
                      <Input
                        id="contact-name"
                        name="name"
                        autoComplete="name"
                        value={form.name}
                        disabled={submitting}
                        onChange={(event) => updateField('name', event.target.value)}
                        placeholder="e.g. Rahim Uddin"
                        aria-invalid={Boolean(fieldErrors.name)}
                        aria-describedby={fieldErrors.name ? 'contact-name-error' : undefined}
                      />
                      {fieldErrors.name && (
                        <p id="contact-name-error" className="text-xs text-destructive">
                          {fieldErrors.name}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="text-sm font-medium text-foreground"
                      >
                        Email Address
                      </label>
                      <Input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        value={form.email}
                        disabled={submitting}
                        onChange={(event) => updateField('email', event.target.value)}
                        placeholder="you@example.com"
                        aria-invalid={Boolean(fieldErrors.email)}
                        aria-describedby={fieldErrors.email ? 'contact-email-error' : undefined}
                      />
                      {fieldErrors.email && (
                        <p id="contact-email-error" className="text-xs text-destructive">
                          {fieldErrors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-subject"
                      className="text-sm font-medium text-foreground"
                    >
                      Subject
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SUBJECT_SUGGESTIONS.map((suggestion) => (
                        <button
                          key={suggestion}
                          type="button"
                          disabled={submitting}
                          onClick={() => updateField('subject', suggestion)}
                          className={cn(
                            'rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                            form.subject === suggestion
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-background text-muted-foreground hover:border-primary/35 hover:text-foreground',
                          )}
                        >
                          {suggestion}
                        </button>
                      ))}
                    </div>
                    <Input
                      id="contact-subject"
                      name="subject"
                      value={form.subject}
                      maxLength={SUBJECT_MAX}
                      disabled={submitting}
                      onChange={(event) => updateField('subject', event.target.value)}
                      placeholder="Briefly tell us what this is about"
                      aria-invalid={Boolean(fieldErrors.subject)}
                      aria-describedby={fieldErrors.subject ? 'contact-subject-error' : undefined}
                    />
                    {fieldErrors.subject && (
                      <p id="contact-subject-error" className="text-xs text-destructive">
                        {fieldErrors.subject}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="contact-message"
                        className="text-sm font-medium text-foreground"
                      >
                        Message
                      </label>
                      <span className="text-xs text-muted-foreground">
                        {form.message.length}/{MESSAGE_MAX}
                      </span>
                    </div>
                    <Textarea
                      id="contact-message"
                      name="message"
                      rows={6}
                      value={form.message}
                      maxLength={MESSAGE_MAX}
                      disabled={submitting}
                      onChange={(event) => updateField('message', event.target.value)}
                      placeholder="Share your booking reference, transaction ID, or describe the issue in detail so we can help faster."
                      aria-invalid={Boolean(fieldErrors.message)}
                      aria-describedby={fieldErrors.message ? 'contact-message-error' : undefined}
                    />
                    {fieldErrors.message && (
                      <p id="contact-message-error" className="text-xs text-destructive">
                        {fieldErrors.message}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col-reverse items-start gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs text-muted-foreground">
                      We typically reply within one business day.
                    </p>
                    <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                      {submitting ? (
                        <>
                          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                          Sending message…
                        </>
                      ) : (
                        <>
                          <Send className="size-4" aria-hidden="true" />
                          Submit Ticket
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <PhoneCall className="size-4 text-primary" aria-hidden="true" />
                  Hotlines
                </CardTitle>
                <CardDescription>
                  Speak directly with our team or reach emergency services.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {HOTLINES.map((hotline) => (
                  <div
                    key={hotline.label}
                    className={cn(
                      'rounded-lg border p-3.5',
                      hotline.urgent
                        ? 'border-destructive/30 bg-destructive/5'
                        : 'border-border/70 bg-background',
                    )}
                  >
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      {hotline.label}
                    </p>
                    <a
                      href={`tel:${hotline.tel}`}
                      className={cn(
                        'mt-1 inline-flex items-center gap-1.5 text-base font-bold hover:underline',
                        hotline.urgent ? 'text-destructive' : 'text-primary',
                      )}
                    >
                      <PhoneCall className="size-4" aria-hidden="true" />
                      {hotline.number}
                    </a>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {hotline.note}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Mail className="size-4 text-primary" aria-hidden="true" />
                  Email &amp; Office
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Email
                    </p>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="font-medium text-foreground transition-colors hover:text-primary"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Office
                    </p>
                    <p className="font-medium text-foreground">{OFFICE_ADDRESS}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                      Support Hours
                    </p>
                    <p className="font-medium text-foreground">
                      Sat–Thu: 9:00 AM – 9:00 PM
                      <br />
                      Friday: 2:00 PM – 9:00 PM
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
                  Find Our Office
                </CardTitle>
                <CardDescription>Banani, Dhaka — visits by appointment only.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-hidden rounded-lg border border-border/70">
                  <iframe
                    title="Darul Shifa office location — Banani, Dhaka"
                    src={MAP_EMBED_SRC}
                    className="h-64 w-full"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    allowFullScreen
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button asChild variant="outline" size="sm">
                  <a href={MAP_LINK} target="_blank" rel="noopener noreferrer">
                    Open in Google Maps
                    <ExternalLink className="size-3.5" aria-hidden="true" />
                  </a>
                </Button>
              </CardFooter>
            </Card>
          </div>
        </div>
      </section>
    </main>
  );
}
