import { NextResponse } from 'next/server';
import { loadUserProductivityData } from '@/lib/data-loader';
import { getPastDateRange } from '@/lib/date-utils';
import { generateRuleBasedInsights } from '@/lib/insights';
import { calculateDailyPerformance } from '@/lib/scoring';

export async function POST() {
  try {
    const {
      todayStr,
      currentTimeHHMM,
      habits,
      completions,
      learningSessions,
      exerciseSessions,
      dailyActivities,
      goals,
    } = await loadUserProductivityData(30);

    const last30Dates = getPastDateRange(todayStr, 30);
    const dailyScoresLast30Days = last30Dates.map((date) => ({
      date,
      score: calculateDailyPerformance({
        date,
        todayStr,
        currentTimeHHMM,
        habits,
        completions,
        learningSessions,
        exerciseSessions,
        dailyActivities,
        goals,
      }).performanceScore,
    }));

    const baseReport = generateRuleBasedInsights({
      todayStr,
      habits,
      completions,
      learningSessions,
      exerciseSessions,
      goals,
      dailyScoresLast30Days,
    });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(baseReport);
    }

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You are a personal productivity coach. Given verified user metrics JSON, return concise JSON with keys: weeklySummary, monthlySummary, productivitySuggestions (array of 3 strings), tomorrowRecommendations (array of 3 strings). Base everything strictly on the provided numbers.',
            },
            {
              role: 'user',
              content: JSON.stringify(baseReport.metrics),
            },
          ],
          temperature: 0.4,
        }),
      });

      if (response.ok) {
        const json = await response.json();
        const content = json.choices?.[0]?.message?.content;
        if (content) {
          const parsed = JSON.parse(content);
          return NextResponse.json({
            ...baseReport,
            source: 'ai',
            weeklySummary: parsed.weeklySummary || baseReport.weeklySummary,
            monthlySummary: parsed.monthlySummary || baseReport.monthlySummary,
            productivitySuggestions:
              Array.isArray(parsed.productivitySuggestions) && parsed.productivitySuggestions.length > 0
                ? parsed.productivitySuggestions
                : baseReport.productivitySuggestions,
            tomorrowRecommendations:
              Array.isArray(parsed.tomorrowRecommendations) && parsed.tomorrowRecommendations.length > 0
                ? parsed.tomorrowRecommendations
                : baseReport.tomorrowRecommendations,
          });
        }
      }
    } catch {
      // Fallback gracefully to rule-based insights
    }

    return NextResponse.json(baseReport);
  } catch {
    return NextResponse.json({ error: 'Unauthorized or unable to generate insights' }, { status: 401 });
  }
}
