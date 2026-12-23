import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  CircleDot,
  Clock,
  Flame,
  RotateCcw,
  Target,
  Trophy,
  ArrowRight,
  Calendar
} from 'lucide-react';
import { analyticsApi, plannerApi } from '../api/client';
import ActivityHeatmap from '../components/ActivityHeatmap';
import { DifficultyBadge, ProblemLink } from '../components/StatusBadges';
import { CardSkeleton } from '../components/Skeletons';

function CircularProgress({ percentage, solved, total }) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (Math.min(100, percentage) / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center w-36 h-36 mx-auto">
      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          className="text-border-subtle"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="#8B5CF6"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-2xl font-bold text-text-primary">{percentage}%</span>
        <span className="text-xs text-text-secondary">
          {solved} / {total}
        </span>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const queryClient = useQueryClient();
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['dashboard'],
    queryFn: analyticsApi.dashboard
  });

  const { data: planner } = useQuery({
    queryKey: ['planner'],
    queryFn: plannerApi.get
  });

  const targetMutation = useMutation({
    mutationFn: (newDaily) =>
      plannerApi.saveGoals({
        dailyTarget: Number(newDaily),
        weeklyTarget: planner?.weeklyTarget || Number(newDaily) * 7,
        targetCompletionDate: planner?.targetCompletionDate || null,
        revisionIntervals: planner?.revisionIntervals || '1,3,7,14'
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['planner'] });
      setEditingTarget(false);
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} className="h-24" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <CardSkeleton className="h-64" />
          <CardSkeleton className="h-64 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-6 text-sm text-status-error">
        Failed to load dashboard statistics. Make sure the backend API is running.
      </div>
    );
  }

  const { summary, topics, heatmap, currentStreak, longestStreak, recentSolved, recentRevised, lastActivityDate, dailyTarget, todayCompleted, remainingDailyTarget, overdueRevisions, dueTodayRevisions } = data;

  const statCards = [
    { label: 'Total Questions', value: summary.totalQuestions, icon: CircleDot, color: 'text-text-primary' },
    { label: 'Solved', value: summary.solvedQuestions, icon: CheckCircle2, color: 'text-status-success' },
    { label: 'Unsolved', value: summary.unsolvedQuestions, icon: Clock, color: 'text-text-secondary' },
    { label: 'In Progress', value: summary.inProgressQuestions, icon: Clock, color: 'text-accent' },
    { label: 'For Revision', value: summary.revisionQuestions, icon: RotateCcw, color: 'text-status-warning' },
    { label: 'Completion', value: `${summary.completionPercentage}%`, icon: Trophy, color: 'text-accent' }
  ];

  const dailyPct = dailyTarget > 0 ? Math.min(100, Math.round((todayCompleted * 100) / dailyTarget)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Dashboard</h1>
          <p className="text-sm text-text-secondary">
            Live progress across all {summary.totalQuestions} Striver A2Z DSA Sheet items.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/questions"
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Continue Solving
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="rounded-xl border border-border-subtle bg-bg-card p-4">
              <div className="flex items-center justify-between text-xs text-text-secondary">
                <span>{card.label}</span>
                <Icon className={`h-4 w-4 ${card.color}`} />
              </div>
              <div className={`mt-2 text-2xl font-semibold ${card.color}`}>{card.value}</div>
            </div>
          );
        })}
      </div>

      {/* Row 2: Overall Progress + Daily Target + Heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* A. Overall Progress & E. Daily Target */}
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 flex flex-col justify-between space-y-5">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Overall Progress</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              {summary.unsolvedQuestions} questions remaining
            </p>
          </div>
          <CircularProgress
            percentage={summary.completionPercentage}
            solved={summary.solvedQuestions}
            total={summary.totalQuestions}
          />
          <div className="border-t border-border-subtle pt-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-medium text-text-primary">
                <Target className="h-3.5 w-3.5 text-accent" />
                <span>Daily Target</span>
              </div>
              {!editingTarget ? (
                <button
                  onClick={() => {
                    setTargetInput(String(dailyTarget));
                    setEditingTarget(true);
                  }}
                  className="text-xs text-accent hover:underline"
                >
                  Edit ({dailyTarget}/day)
                </button>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (Number(targetInput) >= 1) targetMutation.mutate(targetInput);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={targetInput}
                    onChange={(e) => setTargetInput(e.target.value)}
                    className="w-14 rounded border border-border-subtle bg-bg-main px-1.5 py-0.5 text-xs text-text-primary"
                  />
                  <button type="submit" className="text-xs text-status-success font-medium">Save</button>
                  <button type="button" onClick={() => setEditingTarget(false)} className="text-xs text-text-secondary">Cancel</button>
                </form>
              )}
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-bg-main overflow-hidden">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${dailyPct}%` }} />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs text-text-secondary">
              <span>Today: {todayCompleted} / {dailyTarget}</span>
              <span>{remainingDailyTarget === 0 ? 'Target met!' : `${remainingDailyTarget} remaining`}</span>
            </div>
          </div>
        </div>

        {/* C. Daily Activity Heatmap & Streaks */}
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 lg:col-span-2 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Daily Activity</h2>
              <p className="text-xs text-text-secondary mt-0.5">
                Last activity: {lastActivityDate || 'No activity recorded yet'}
              </p>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-main px-3 py-1.5">
                <Flame className="h-4 w-4 text-status-warning" />
                <div className="text-xs">
                  <span className="font-semibold text-text-primary">{currentStreak}d</span>{' '}
                  <span className="text-text-secondary">current</span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-main px-3 py-1.5">
                <Trophy className="h-4 w-4 text-accent" />
                <div className="text-xs">
                  <span className="font-semibold text-text-primary">{longestStreak}d</span>{' '}
                  <span className="text-text-secondary">longest</span>
                </div>
              </div>
            </div>
          </div>

          <ActivityHeatmap heatmap={heatmap} />

          <div className="mt-4 pt-3 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
            <div className="flex items-center gap-2">
              <RotateCcw className="h-3.5 w-3.5 text-status-warning" />
              <span>
                Revisions: <strong className="text-text-primary">{overdueRevisions}</strong> overdue,{' '}
                <strong className="text-text-primary">{dueTodayRevisions}</strong> due today
              </span>
            </div>
            <Link to="/revision" className="text-accent hover:underline font-medium">
              Open Revision Queue →
            </Link>
          </div>
        </div>
      </div>

      {/* B. Topic Progress */}
      <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-semibold text-text-primary">Topic Progress</h2>
            <p className="text-xs text-text-secondary mt-0.5">
              All {topics.length} official Striver A2Z modules
            </p>
          </div>
          <Link to="/topics" className="text-xs font-medium text-accent hover:underline">
            View All Topics →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {topics.map((t) => (
            <Link
              key={t.id}
              to={`/topics/${t.id}`}
              className="group rounded-lg border border-border-subtle bg-bg-main p-3.5 hover:border-border-strong transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-text-primary group-hover:text-accent transition-colors truncate">
                  {t.displayOrder}. {t.name}
                </span>
                <span className="text-xs font-mono text-text-secondary shrink-0">
                  {t.solvedQuestions}/{t.totalQuestions} ({t.completionPercentage}%)
                </span>
              </div>
              <div className="mt-2 h-1.5 w-full rounded-full bg-bg-card overflow-hidden">
                <div
                  className="h-full rounded-full bg-status-success transition-all"
                  style={{ width: `${t.completionPercentage}%` }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-text-muted">
                <span>{t.remainingQuestions} remaining</span>
                {t.revisionQuestions > 0 && (
                  <span className="text-status-warning">{t.revisionQuestions} in revision</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* D. Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-text-primary">Recently Solved</h2>
            <Calendar className="h-4 w-4 text-text-secondary" />
          </div>
          {recentSolved.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No solved questions yet. Check off your first question in All Questions or Topics!
            </p>
          ) : (
            <div className="divide-y divide-border-subtle">
              {recentSolved.map((item) => (
                <div key={item.questionId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-text-primary truncate">
                      #{item.questionNumber} {item.title}
                    </div>
                    <div className="text-[11px] text-text-secondary truncate">{item.topicName}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <DifficultyBadge difficulty={item.difficulty} />
                    <ProblemLink url={item.problemUrl} label="Open" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-text-primary">Recently Revised</h2>
            <RotateCcw className="h-4 w-4 text-text-secondary" />
          </div>
          {recentRevised.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">
              No completed revisions yet. Mark questions for revision to build spaced repetition mastery.
            </p>
          ) : (
            <div className="divide-y divide-border-subtle">
              {recentRevised.map((item) => (
                <div key={item.questionId} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-text-primary truncate">
                      #{item.questionNumber} {item.title}
                    </div>
                    <div className="text-[11px] text-text-secondary">Revised on {item.activityDate}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <DifficultyBadge difficulty={item.difficulty} />
                    <ProblemLink url={item.problemUrl} label="Open" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
