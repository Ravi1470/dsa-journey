import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Flame, RotateCcw, TrendingUp, Trophy } from 'lucide-react';
import { analyticsApi } from '../api/client';
import { CardSkeleton } from '../components/Skeletons';

function HorizontalBar({ label, value, max, colorClass = 'bg-accent', rightLabel }) {
  const pct = max > 0 ? Math.min(100, Math.round((value * 100) / max)) : 0;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="text-text-primary truncate">{label}</span>
        <span className="font-mono text-text-secondary shrink-0">{rightLabel ?? `${value} / ${max}`}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-bg-main overflow-hidden">
        <div className={`h-full rounded-full ${colorClass} transition-all`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['analytics', 'activity'],
    queryFn: analyticsApi.activity
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} className="h-24" />)}
        </div>
        <CardSkeleton className="h-80" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-6 text-sm text-status-error">
        Failed to load analytics.
      </div>
    );
  }

  const maxWeekly = Math.max(1, ...data.weeklyActivity.map((w) => w.solved + w.revised));
  const maxMonthly = Math.max(1, ...data.monthlyActivity.map((m) => m.solved + m.revised));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Analytics</h1>
        <p className="text-sm text-text-secondary">
          Real-time performance metrics computed directly from your MySQL progress records.
        </p>
      </div>

      {/* Top KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Overall Completion</span>
            <TrendingUp className="h-4 w-4 text-accent" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-text-primary">
            {data.summary.completionPercentage}%
          </div>
          <div className="mt-1 text-[11px] text-text-secondary">
            {data.summary.solvedQuestions} / {data.summary.totalQuestions} solved
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Daily Average</span>
            <TrendingUp className="h-4 w-4 text-status-success" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-status-success">{data.dailyAverage}</div>
          <div className="mt-1 text-[11px] text-text-secondary">questions / active span day</div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Streaks</span>
            <Flame className="h-4 w-4 text-status-warning" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-text-primary">
            {data.currentStreak}d <span className="text-sm font-normal text-text-secondary">/ {data.longestStreak}d max</span>
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Revision Stats</span>
            <RotateCcw className="h-4 w-4 text-status-warning" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-text-primary">
            {data.totalRevisionsCompleted} <span className="text-sm font-normal text-text-secondary">completed</span>
          </div>
          <div className="mt-1 text-[11px] text-text-secondary">
            {data.totalQuestionsInRevision} queued • {data.overdueRevisions} overdue
          </div>
        </div>
      </div>

      {/* Difficulty & Platform Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-text-primary">Difficulty-wise Completion</h2>
          <HorizontalBar
            label="Easy"
            value={data.difficultySolved.EASY || 0}
            max={data.difficultyTotal.EASY || 0}
            colorClass="bg-status-success"
          />
          <HorizontalBar
            label="Medium"
            value={data.difficultySolved.MEDIUM || 0}
            max={data.difficultyTotal.MEDIUM || 0}
            colorClass="bg-status-warning"
          />
          <HorizontalBar
            label="Hard"
            value={data.difficultySolved.HARD || 0}
            max={data.difficultyTotal.HARD || 0}
            colorClass="bg-status-error"
          />
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-4">
          <h2 className="text-sm font-semibold text-text-primary">Platform Distribution</h2>
          {Object.entries(data.platformDistribution).map(([plat, cnt]) => (
            <HorizontalBar
              key={plat}
              label={plat}
              value={cnt}
              max={data.summary.totalQuestions}
              rightLabel={`${cnt} problems`}
              colorClass={
                plat === 'LEETCODE' ? 'bg-amber-400' : plat === 'GFG' ? 'bg-status-success' : 'bg-accent'
              }
            />
          ))}
        </div>
      </div>

      {/* Weekly & Monthly Activity Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
          <h2 className="text-sm font-semibold text-text-primary mb-4">Weekly Activity (Last 8 Weeks)</h2>
          <div className="grid grid-cols-8 gap-2 items-end h-44 pt-4">
            {data.weeklyActivity.map((w) => {
              const total = w.solved + w.revised;
              const heightPct = Math.round((total * 100) / maxWeekly);
              return (
                <div key={w.label} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <span className="text-[10px] font-mono text-text-secondary">{total}</span>
                  <div className="w-full max-w-[32px] rounded-t bg-accent/80 transition-all" style={{ height: `${Math.max(4, heightPct)}%` }} title={`${w.label}: ${w.solved} solved, ${w.revised} revised`} />
                  <span className="text-[10px] text-text-muted truncate w-full text-center">{w.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
          <h2 className="text-sm font-semibold text-text-primary mb-4">Monthly Activity (Last 6 Months)</h2>
          <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4">
            {data.monthlyActivity.map((m) => {
              const total = m.solved + m.revised;
              const heightPct = Math.round((total * 100) / maxMonthly);
              return (
                <div key={m.label} className="flex flex-col items-center h-full justify-end gap-1.5">
                  <span className="text-[10px] font-mono text-text-secondary">{total}</span>
                  <div className="w-full max-w-[40px] rounded-t bg-status-success/80 transition-all" style={{ height: `${Math.max(4, heightPct)}%` }} title={`${m.label}: ${m.solved} solved, ${m.revised} revised`} />
                  <span className="text-[10px] text-text-muted truncate w-full text-center">{m.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Topic-wise Completion Chart */}
      <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-text-primary">Topic-wise Completion</h2>
          <Trophy className="h-4 w-4 text-accent" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
          {data.topics.map((t) => (
            <HorizontalBar
              key={t.id}
              label={`${t.displayOrder}. ${t.name}`}
              value={t.solvedQuestions}
              max={t.totalQuestions}
              rightLabel={`${t.solvedQuestions}/${t.totalQuestions} (${t.completionPercentage}%)`}
              colorClass="bg-accent"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
