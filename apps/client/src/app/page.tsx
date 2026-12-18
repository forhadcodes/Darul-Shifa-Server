'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  BellRing,
  CheckCircle2,
  HeartPulse,
  Loader2,
  Moon,
  Server,
  Sparkles,
  Stethoscope,
  Sun,
} from 'lucide-react';
import { ApiError, API_BASE_URL, api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { useTheme } from './providers';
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
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

const DEPARTMENTS = [
  'Cardiology',
  'Internal Medicine',
  'Neurology',
  'Orthopedics',
  'Pediatrics',
  'Dermatology',
] as const;

const SWATCHES = [
  { name: 'Maroon', hex: '#8B1A1A', className: 'bg-brand-maroon' },
  { name: 'Coral', hex: '#E86A5C', className: 'bg-brand-coral' },
  { name: 'Surface', hex: '#FFF8F6', className: 'bg-brand-surface' },
  { name: 'Ink', hex: '#2A1A1A', className: 'bg-brand-ink' },
] as const;

export default function FoundationPreviewPage() {
  const { theme, toggleTheme, mounted } = useTheme();
  const toast = useToast();
  const [department, setDepartment] = useState('');
  const [checking, setChecking] = useState(false);

  async function checkHealth() {
    setChecking(true);
    try {
      const result = await api.get<{ status: string; db: string }>('/health');
      toast.success('Server is healthy', {
        description: `API status: ${result.status} · Database: ${result.db}`,
      });
    } catch (error) {
      const description =
        error instanceof ApiError
          ? error.message
          : 'Start the Express server on port 5000 and try again.';
      toast.error('Health check failed', { description });
    } finally {
      setChecking(false);
    }
  }

  function showSampleToast() {
    toast.success('Sonner is wired up', {
      description: 'Toasts follow the Darul Shifa theme in both light and dark mode.',
    });
  }

  return (
    <main className="relative flex min-h-screen flex-col overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-brand-coral/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -left-24 size-96 rounded-full bg-brand-maroon/15 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-soft">
            <Stethoscope className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold tracking-tight">Darul Shifa</p>
            <p className="text-xs text-muted-foreground">Doctor Portal</p>
          </div>
        </div>
        <Button
          variant="outline"
          size="icon"
          onClick={toggleTheme}
          aria-label={
            mounted && theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
          }
          title={mounted && theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {mounted && theme === 'dark' ? <Sun /> : <Moon />}
        </Button>
      </header>

      <motion.section
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-10 px-4 py-10"
      >
        <div className="mx-auto max-w-2xl text-center">
          <Badge variant="secondary" className="mb-4 gap-1.5 px-3 py-1">
            <CheckCircle2 className="size-3.5 text-primary" />
            Step 13 · Client foundation ready
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
            Compassionate care, built on the{' '}
            <span className="text-primary">Darul Shifa</span> foundation.
          </h1>
          <p className="mt-4 text-base text-pretty text-muted-foreground sm:text-lg">
            Next.js App Router, Tailwind CSS v4, ShadCN UI, Framer Motion, Lucide and Sonner
            are wired up with the reddish brand palette — ready for verified doctors across
            Bangladesh.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <BellRing className="size-4 text-primary" />
                Theme &amp; feedback
              </CardTitle>
              <CardDescription>
                Light and dark mode persist in localStorage with no reload flash. Toasts use
                Sonner.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <div className="grid grid-cols-2 gap-2">
                {SWATCHES.map((swatch) => (
                  <div
                    key={swatch.name}
                    className="flex items-center gap-2 rounded-lg border border-border bg-background/60 p-2"
                  >
                    <span
                      className={`size-7 shrink-0 rounded-md border border-border ${swatch.className}`}
                    />
                    <span className="min-w-0">
                      <span className="block text-xs font-medium">{swatch.name}</span>
                      <span className="block text-[10px] text-muted-foreground">
                        {swatch.hex}
                      </span>
                    </span>
                  </div>
                ))}
              </div>
              <Button onClick={showSampleToast} className="mt-auto w-full">
                <Sparkles className="size-4" />
                Show a Sonner toast
              </Button>
            </CardContent>
          </Card>

          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Stethoscope className="size-4 text-primary" />
                ShadCN UI primitives
              </CardTitle>
              <CardDescription>
                Button, Card, Badge, Input, Dialog, Select and Skeleton are ready to compose.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge>Verified specialist</Badge>
                <Badge variant="secondary">In-Person</Badge>
                <Badge variant="accent">Online</Badge>
                <Badge variant="outline">Dhaka</Badge>
              </div>
              <div className="space-y-2" aria-hidden="true">
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-4 w-3/5" />
                <Skeleton className="h-16 w-full rounded-lg" />
              </div>
            </CardContent>
            <CardFooter>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full">
                    Open dialog preview
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Accessible dialog preview</DialogTitle>
                    <DialogDescription>
                      Radix-powered focus trapping and escape handling, styled with Darul
                      Shifa tokens.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-3">
                    <div className="grid gap-1.5">
                      <label htmlFor="preview-patient" className="text-sm font-medium">
                        Patient name
                      </label>
                      <Input id="preview-patient" placeholder="e.g. Rahim Uddin" />
                    </div>
                    <div className="grid gap-1.5">
                      <label htmlFor="preview-department" className="text-sm font-medium">
                        Department
                      </label>
                      <Select value={department} onValueChange={setDepartment}>
                        <SelectTrigger id="preview-department" className="w-full">
                          <SelectValue placeholder="Select a department" />
                        </SelectTrigger>
                        <SelectContent>
                          {DEPARTMENTS.map((item) => (
                            <SelectItem key={item} value={item}>
                              {item}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <DialogClose asChild>
                      <Button type="button" variant="outline">
                        Cancel
                      </Button>
                    </DialogClose>
                    <DialogClose asChild>
                      <Button
                        type="button"
                        onClick={() =>
                          toast.success('Primitives look good', {
                            description: department
                              ? `Selected department: ${department}.`
                              : 'Dialog, input and select are working.',
                          })
                        }
                      >
                        Save preview
                      </Button>
                    </DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardFooter>
          </Card>

          <Card className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Server className="size-4 text-primary" />
                API connection
              </CardTitle>
              <CardDescription>
                Typed fetch helper with automatic Bearer JWT support. Public requests work
                before sign-in.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col gap-4">
              <div className="rounded-lg border border-border bg-muted/60 p-3">
                <p className="text-xs font-medium text-muted-foreground">Base URL</p>
                <code className="mt-1 block font-medium break-all">
                  {API_BASE_URL}/api
                </code>
              </div>
              <p className="text-sm text-muted-foreground">
                Start the Express server on port 5000 and run a live health check through
                the shared API client.
              </p>
            </CardContent>
            <CardFooter>
              <Button
                variant="outline"
                className="w-full"
                onClick={checkHealth}
                disabled={checking}
              >
                {checking ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Server className="size-4" />
                )}
                {checking ? 'Checking server…' : 'Check API health'}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </motion.section>

      <footer className="relative z-10 border-t border-border/70 bg-card/40">
        <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-muted-foreground sm:flex-row">
          <p className="flex items-center gap-1.5">
            <HeartPulse className="size-3.5 text-accent" />
            Darul Shifa Doctor Portal · Foundation preview (Step 13)
          </p>
          <p>More features arrive in the next build steps.</p>
        </div>
      </footer>
    </main>
  );
}
