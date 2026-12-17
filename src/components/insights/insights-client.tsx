'use client';

import React, { useState } from 'react';
import { toast } from 'sonner';
import {
  AlertTriangle,
  BookOpen,
  Brain,
  Compass,
  Dumbbell,
  Loader2,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { formatMinutes } from '@/lib/date-utils';
import type { ProductivityInsightsReport } from '@/lib/insights';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface InsightsClientProps {
  initialReport: ProductivityInsightsReport;
}

export function InsightsClient({ initialReport }: InsightsClientProps) {
  const [report, setReport] = useState<ProductivityInsightsReport>(initialReport);
  const [refreshing, setRefreshing] = useState(false);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch('/api/insights', { method: 'POST' });
      if (!res.ok) {
        toast.error('Could not refresh insights');
        return;
      }
      const data = (await res.json()) as ProductivityInsightsReport;
      setReport(data);
      toast.success(
        data.source === 'ai'
          ? 'AI-enhanced insights updated!'
          : 'Rule-based productivity insights refreshed!'
      );
    } catch {
      toast.error('Network error while refreshing insights');
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight">AI Productivity Insights</h1>
            <Badge variant="secondary">
              {report.source === 'ai' ? 'AI Powered' : 'Smart Rule-Based Engine'}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            Personalized analysis generated strictly from your recorded habits, learning, and exercise history.
          </p>
        </div>

        <Button onClick={handleRefresh} disabled={refreshing}>
          {refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          Regenerate Insights
        </Button>
      </div>

      {/* Key Metrics Snapshot */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Weekly Avg Score</p>
            <p className="text-2xl font-bold mt-1">{report.metrics.weeklyAverageScore}/100</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Monthly Avg Score</p>
            <p className="text-2xl font-bold mt-1">{report.metrics.monthlyAverageScore}/100</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Learning Target Hit (7d)</p>
            <p className="text-2xl font-bold mt-1">{report.metrics.learningTargetDaysHit}/7 days</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatMinutes(report.metrics.totalLearningMinutes7d)} total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">Exercise Target Hit (7d)</p>
            <p className="text-2xl font-bold mt-1">{report.metrics.exerciseTargetDaysHit}/7 days</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {formatMinutes(report.metrics.totalExerciseMinutes7d)} total
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <TrendingUp className="h-4 w-4 text-primary" />
              Weekly &amp; Monthly Performance Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="rounded-lg bg-secondary/50 p-3.5 space-y-1">
              <p className="text-xs font-semibold uppercase text-muted-foreground">This Week</p>
              <p className="leading-relaxed">{report.weeklySummary}</p>
            </div>
            <div className="rounded-lg bg-secondary/50 p-3.5 space-y-1">
              <p className="text-xs font-semibold uppercase text-muted-foreground">30-Day Trend</p>
              <p className="leading-relaxed">{report.monthlySummary}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Brain className="h-4 w-4 text-indigo-500" />
              Consistency Analysis
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex items-start gap-3 rounded-lg border border-border p-3.5">
              <BookOpen className="h-4 w-4 text-indigo-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-xs uppercase text-muted-foreground mb-1">
                  Learning Consistency
                </p>
                <p className="leading-relaxed">{report.learningConsistency}</p>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-border p-3.5">
              <Dumbbell className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-xs uppercase text-muted-foreground mb-1">
                  Exercise Consistency
                </p>
                <p className="leading-relaxed">{report.exerciseConsistency}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-amber-500" />
              Missed Habit Analysis
            </CardTitle>
            <CardDescription>Habits that need extra attention or schedule adjustment</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-sm">
              {report.missedHabitsAnalysis.map((item, i) => (
                <li key={i} className="flex items-start gap-2 rounded-lg bg-secondary/50 p-3">
                  <span className="text-amber-500 font-bold">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Sparkles className="h-4 w-4 text-primary" />
              Suggestions &amp; Plan for Tomorrow
            </CardTitle>
            <CardDescription>Actionable next steps based on your recent patterns</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                Productivity Improvements
              </p>
              <ul className="space-y-1.5">
                {report.productivitySuggestions.map((s, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-primary">→</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-2 pt-2 border-t border-border">
              <p className="text-xs font-semibold uppercase text-muted-foreground flex items-center gap-1.5">
                <Compass className="h-3.5 w-3.5 text-emerald-500" />
                Tomorrow&apos;s Focus
              </p>
              <ul className="space-y-1.5">
                {report.tomorrowRecommendations.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-emerald-500">✓</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
