import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Flame, Save, Target, TrendingUp, Trophy } from 'lucide-react';
import { plannerApi } from '../api/client';
import { CardSkeleton } from '../components/Skeletons';

export default function StudyPlannerPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ['planner'],
    queryFn: plannerApi.get
  });

  const [dailyTarget, setDailyTarget] = useState(3);
  const [weeklyTarget, setWeeklyTarget] = useState(21);
  const [targetDate, setTargetDate] = useState('');
  const [revisionIntervals, setRevisionIntervals] = useState('1,3,7,14');
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (data) {
      setDailyTarget(data.dailyTarget);
      setWeeklyTarget(data.weeklyTarget);
      setTargetDate(data.targetCompletionDate || '');
      setRevisionIntervals(data.revisionIntervals || '1,3,7,14');
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => plannerApi.saveGoals(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['planner'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['revision'] });
      setSavedMsg('Study plan saved!');
      setTimeout(() => setSavedMsg(''), 3000);
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} className="h-24" />)}
        </div>
        <CardSkeleton className="h-72" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-6 text-sm text-status-error">
        Failed to load study planner.
      </div>
    );
  }

  const dailyPct = data.dailyTarget > 0 ? Math.min(100, Math.round((data.todayCompleted * 100) / data.dailyTarget)) : 0;
  const weeklyPct = data.weeklyTarget > 0 ? Math.min(100, Math.round((data.weekCompleted * 100) / data.weeklyTarget)) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Study Planner</h1>
        <p className="text-sm text-text-secondary">
          Configure daily and weekly goals, target completion date, and track your required pace.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Remaining Sheet</span>
            <Target className="h-4 w-4 text-accent" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-text-primary">{data.remainingQuestions}</div>
          <div className="mt-1 text-[11px] text-text-secondary">
            {data.solvedQuestions} / {data.totalQuestions} solved
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Required Daily Pace</span>
            <TrendingUp className="h-4 w-4 text-status-success" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-status-success">{data.requiredDailyPace}/day</div>
          <div className="mt-1 text-[11px] text-text-secondary">
            {data.targetCompletionDate ? `By ${data.targetCompletionDate}` : 'Based on daily target'}
          </div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Current Streak</span>
            <Flame className="h-4 w-4 text-status-warning" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-status-warning">{data.currentStreak} days</div>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Longest Streak</span>
            <Trophy className="h-4 w-4 text-accent" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-text-primary">{data.longestStreak} days</div>
        </div>
      </div>

      {/* Progress Bars */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">Today&apos;s Progress</h2>
            <span className="font-mono text-xs text-text-secondary">
              {data.todayCompleted} / {data.dailyTarget}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-bg-main overflow-hidden">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${dailyPct}%` }} />
          </div>
          <p className="text-xs text-text-secondary">
            {data.remainingDailyTarget === 0
              ? 'Daily target completed! Keep the momentum going.'
              : `${data.remainingDailyTarget} questions left for today.`}
          </p>
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">This Week&apos;s Progress</h2>
            <span className="font-mono text-xs text-text-secondary">
              {data.weekCompleted} / {data.weeklyTarget}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-bg-main overflow-hidden">
            <div className="h-full rounded-full bg-status-success transition-all" style={{ width: `${weeklyPct}%` }} />
          </div>
          <p className="text-xs text-text-secondary">
            {data.remainingWeeklyTarget === 0
              ? 'Weekly target achieved!'
              : `${data.remainingWeeklyTarget} questions left for this week.`}
          </p>
        </div>
      </div>

      {/* Goals Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          saveMutation.mutate({
            dailyTarget: Number(dailyTarget),
            weeklyTarget: Number(weeklyTarget),
            targetCompletionDate: targetDate || null,
            revisionIntervals
          });
        }}
        className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
          <CalendarClock className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Edit Study Goals</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Daily Target (questions)</label>
            <input
              type="number"
              min={1}
              max={50}
              required
              value={dailyTarget}
              onChange={(e) => setDailyTarget(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Weekly Target (questions)</label>
            <input
              type="number"
              min={1}
              max={350}
              required
              value={weeklyTarget}
              onChange={(e) => setWeeklyTarget(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Target Completion Date</label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Revision Intervals (days)</label>
            <input
              type="text"
              value={revisionIntervals}
              onChange={(e) => setRevisionIntervals(e.target.value)}
              placeholder="1,3,7,14"
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm font-mono text-text-primary focus:border-accent focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <span className="text-xs text-status-success">{savedMsg}</span>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
          >
            <Save className="h-3.5 w-3.5" />
            {saveMutation.isPending ? 'Saving...' : 'Save Goals'}
          </button>
        </div>
      </form>
    </div>
  );
}
