import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Activity, ArrowRight, BarChart3, Brain, Calendar, CheckCircle2, Dumbbell, BookOpen } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';

async function AuthRedirectCheck() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect('/dashboard');
    }
  } catch {
    // Allow rendering landing page even if env vars aren't configured yet
  }
  return null;
}

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Suspense fallback={null}>
        <AuthRedirectCheck />
      </Suspense>
      <header className="border-b border-border/60 bg-card/60 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-lg">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Activity className="h-5 w-5" />
            </div>
            <span>PulseHabit</span>
          </div>
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-24 text-center space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-muted-foreground shadow-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Smart Daily Habit Tracker &amp; Personal Productivity Analyzer
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight max-w-3xl mx-auto">
            Master your daily routine with{' '}
            <span className="text-primary">measurable clarity</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto">
            Track habits, log focused learning hours, monitor workouts, and get an automated 0–100
            daily performance score backed by real data and AI insights.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Button asChild size="lg">
              <Link href="/signup">
                Start Tracking Free
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href="/login">Sign in to Dashboard</Link>
            </Button>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              icon: CheckCircle2,
              title: 'Flexible Habit Engine',
              desc: 'Daily, weekly, or custom schedules with priorities, time windows, and duplicate-safe completion tracking.',
            },
            {
              icon: BookOpen,
              title: 'Learning Time Tracker',
              desc: 'Log Java, Python, DSA, SQL, and custom subjects with automatic duration calculation and target tracking.',
            },
            {
              icon: Dumbbell,
              title: 'Exercise & Health Logs',
              desc: 'Monitor running, gym, yoga, cycling, and meditation minutes against your daily fitness targets.',
            },
            {
              icon: BarChart3,
              title: '0–100 Performance Score',
              desc: 'Dynamic weighted scoring across habits, learning, exercise, reading, and consistency with clear explanations.',
            },
            {
              icon: Calendar,
              title: 'Interactive Calendar',
              desc: 'Visual monthly heatmap of Excellent, Good, Average, and Poor days with click-to-inspect daily reports.',
            },
            {
              icon: Brain,
              title: 'AI Productivity Insights',
              desc: 'Data-driven weekly & monthly summaries, missed-habit detection, and next-day recommendations.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-border bg-card p-6 space-y-3 shadow-xs hover:shadow-md transition-shadow"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="font-semibold text-base">{item.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
