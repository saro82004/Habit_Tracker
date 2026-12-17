# PulseHabit — Smart Daily Habit Tracker & Personal Productivity Analyzer

A full-stack, production-ready productivity platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **shadcn/ui**, **Recharts**, and **Supabase (PostgreSQL + Auth + Row Level Security)**.

## Key Features

- **Secure Authentication & RLS**: Email/password sign up, sign in, logout, forgot password, password reset, and strict PostgreSQL Row Level Security (`auth.uid() = user_id`) across all 10 tables.
- **Interactive Dashboard**: Live daily KPIs (habits progress, learning time, exercise time, reading time, productive hours), 0–100 daily performance score ring, and 1-click habit completion.
- **Flexible Habit Management**: Create, edit, pause/enable, archive (safe-delete preserving historical reports), and schedule habits (`daily`, `weekly`, or `custom` days) across 9 categories with priorities and time windows.
- **Learning & Exercise Trackers**: Log focused learning blocks (Java, Python, DSA, SQL, etc.) with auto-calculated durations, and track workouts (Running, Gym, Yoga, Cycling, Meditation, Custom) with weekly & monthly charts.
- **Daily Activity Timeline**: Chronological time-blocked activity log with idempotency protection to prevent duplicate submissions.
- **Dynamic 0–100 Performance Scoring**: Configurable weighted scoring across Habits (40%), Learning (25%), Exercise (20%), Reading & Personal Dev (10%), and Consistency (5%). Future habits are never penalized as missed.
- **Calendar & Advanced Analytics**: Monthly performance heatmap with click-to-inspect daily reports, plus Daily, Weekly, and Monthly interactive Recharts visualizations.
- **AI Productivity Insights**: Server-side insights API (`/api/insights`) with optional OpenAI enhancement and automatic deterministic rule-based fallback.
- **Reminders & Settings**: Customizable reminder rules, browser notifications, light/dark themes, 12h/24h time format, and configurable scoring weights.

## Folder Structure

```text
├── supabase/
│   └── schema.sql                 # Complete PostgreSQL schema, triggers, indexes & RLS policies
├── src/
│   ├── actions/                   # Zod-validated Next.js Server Actions
│   │   ├── habits.ts
│   │   ├── trackers.ts
│   │   └── settings.ts
│   ├── app/
│   │   ├── (app)/                 # Protected application routes
│   │   │   ├── dashboard/
│   │   │   ├── habits/
│   │   │   ├── learning/
│   │   │   ├── exercise/
│   │   │   ├── activities/
│   │   │   ├── calendar/
│   │   │   ├── analytics/
│   │   │   ├── insights/
│   │   │   └── settings/
│   │   ├── api/insights/          # AI + rule-based insights endpoint
│   │   ├── auth/callback/         # Supabase auth callback handler
│   │   ├── login/
│   │   ├── signup/
│   │   ├── forgot-password/
│   │   └── reset-password/
│   ├── components/                # UI primitives & feature client components
│   ├── lib/
│   │   ├── supabase/              # Browser, Server, and Middleware Supabase clients
│   │   ├── constants.ts
│   │   ├── data-loader.ts
│   │   ├── date-utils.ts
│   │   ├── insights.ts
│   │   ├── scoring.ts
│   │   └── validations.ts
│   ├── types/database.ts
│   └── __tests__/scoring.test.ts  # Vitest unit tests
├── .env.example
└── package.json
```

## Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase Database

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard.
3. Copy and run the entire contents of [`supabase/schema.sql`](supabase/schema.sql).
   - This creates all 10 tables, indexes, unique constraints, `updated_at` triggers, `handle_new_user` auto-provisioning trigger, and Row Level Security policies.

### 3. Configure Environment Variables

Copy `.env.example` to `.env.local` and fill in your Supabase credentials:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
OPENAI_API_KEY= # Optional: leave blank to use built-in rule-based insights
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

> **Security Note:** Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code or `NEXT_PUBLIC_*` variables.

### 4. Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Testing

Run unit tests (scoring engine, date/timezone logic, Zod validations, and rule-based insights):

```bash
npm test
```

Run ESLint & TypeScript production build check:

```bash
npm run lint
npm run build
```

## Deploying to Vercel

1. Push your repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_APP_URL`, and (optionally) `OPENAI_API_KEY` in Vercel **Project Settings → Environment Variables**.
4. In Supabase **Authentication → URL Configuration**, add your Vercel production URL (e.g. `https://your-app.vercel.app/auth/callback`) to **Redirect URLs**.
5. Deploy!
