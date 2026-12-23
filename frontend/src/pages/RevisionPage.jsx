import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Calendar, CheckCircle2, Clock, RotateCcw, Trash2, Save } from 'lucide-react';
import { plannerApi, revisionApi } from '../api/client';
import { DifficultyBadge, ProblemLink } from '../components/StatusBadges';
import { CardSkeleton } from '../components/Skeletons';

export default function RevisionPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState('ALL'); // ALL, OVERDUE, DUE_TODAY, UPCOMING
  const [editingId, setEditingId] = useState(null);
  const [editNotes, setEditNotes] = useState('');
  const [editDate, setEditDate] = useState('');
  const [intervalsInput, setIntervalsInput] = useState('');
  const [editingSchedule, setEditingSchedule] = useState(false);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['revision'],
    queryFn: revisionApi.list
  });

  const { data: planner } = useQuery({
    queryKey: ['planner'],
    queryFn: plannerApi.get
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['revision'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['questions'] });
    queryClient.invalidateQueries({ queryKey: ['analytics'] });
  };

  const completeRevMutation = useMutation({
    mutationFn: (questionId) => revisionApi.update(questionId, { markCompleted: true }),
    onSuccess: invalidate
  });

  const saveEditMutation = useMutation({
    mutationFn: ({ questionId, notes, nextRevisionDate }) =>
      revisionApi.update(questionId, { notes, nextRevisionDate: nextRevisionDate || null }),
    onSuccess: () => {
      setEditingId(null);
      invalidate();
    }
  });

  const removeMutation = useMutation({
    mutationFn: (questionId) => revisionApi.remove(questionId),
    onSuccess: invalidate
  });

  const scheduleMutation = useMutation({
    mutationFn: (intervals) =>
      plannerApi.saveGoals({
        dailyTarget: planner?.dailyTarget || 3,
        weeklyTarget: planner?.weeklyTarget || 21,
        targetCompletionDate: planner?.targetCompletionDate || null,
        revisionIntervals: intervals
      }),
    onSuccess: () => {
      setEditingSchedule(false);
      queryClient.invalidateQueries({ queryKey: ['revision'] });
      queryClient.invalidateQueries({ queryKey: ['planner'] });
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <CardSkeleton key={i} className="h-24" />)}
        </div>
        <CardSkeleton className="h-64" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-6 text-sm text-status-error">
        Failed to load revision queue.
      </div>
    );
  }

  const filtered = data.items.filter((item) => filter === 'ALL' || item.urgency === filter);

  const urgencyBadge = (urgency) => {
    if (urgency === 'OVERDUE') {
      return <span className="rounded-md border border-status-error/30 bg-status-error/10 px-2 py-0.5 text-[11px] font-medium text-status-error">Overdue</span>;
    }
    if (urgency === 'DUE_TODAY') {
      return <span className="rounded-md border border-status-warning/30 bg-status-warning/10 px-2 py-0.5 text-[11px] font-medium text-status-warning">Due Today</span>;
    }
    return <span className="rounded-md border border-border-subtle bg-bg-main px-2 py-0.5 text-[11px] font-medium text-text-secondary">Upcoming</span>;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Revision System</h1>
          <p className="text-sm text-text-secondary">
            Spaced repetition schedule (intervals in days: <span className="font-mono text-text-primary">{data.revisionIntervals}</span>)
          </p>
        </div>
        {!editingSchedule ? (
          <button
            type="button"
            onClick={() => {
              setIntervalsInput(data.revisionIntervals);
              setEditingSchedule(true);
            }}
            className="self-start rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-primary hover:border-accent"
          >
            Edit Revision Schedule
          </button>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              scheduleMutation.mutate(intervalsInput);
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={intervalsInput}
              onChange={(e) => setIntervalsInput(e.target.value)}
              placeholder="1,3,7,14"
              className="w-32 rounded-lg border border-border-subtle bg-bg-card px-2.5 py-1.5 text-xs font-mono text-text-primary"
            />
            <button type="submit" className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white">Save</button>
            <button type="button" onClick={() => setEditingSchedule(false)} className="text-xs text-text-secondary">Cancel</button>
          </form>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Total Marked</span>
            <RotateCcw className="h-4 w-4 text-accent" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-text-primary">{data.totalMarked}</div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Overdue</span>
            <AlertCircle className="h-4 w-4 text-status-error" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-status-error">{data.overdueCount}</div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Due Today</span>
            <Clock className="h-4 w-4 text-status-warning" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-status-warning">{data.dueTodayCount}</div>
        </div>
        <div className="rounded-xl border border-border-subtle bg-bg-card p-4">
          <div className="flex items-center justify-between text-xs text-text-secondary">
            <span>Upcoming</span>
            <Calendar className="h-4 w-4 text-status-success" />
          </div>
          <div className="mt-2 text-2xl font-semibold text-status-success">{data.upcomingCount}</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'ALL', label: `All (${data.totalMarked})` },
          { key: 'OVERDUE', label: `Overdue (${data.overdueCount})` },
          { key: 'DUE_TODAY', label: `Due Today (${data.dueTodayCount})` },
          { key: 'UPCOMING', label: `Upcoming (${data.upcomingCount})` }
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
              filter === t.key
                ? 'bg-accent/15 border-accent/40 text-accent'
                : 'bg-bg-card border-border-subtle text-text-secondary hover:text-text-primary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-bg-card p-10 text-center text-sm text-text-secondary">
          No questions in this revision category. Mark questions for revision from All Questions or Topics!
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isEditing = editingId === item.questionId;
            return (
              <div key={item.id} className="rounded-xl border border-border-subtle bg-bg-card p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-text-secondary">#{item.questionNumber}</span>
                      <span className="text-sm font-semibold text-text-primary">{item.title}</span>
                      {urgencyBadge(item.urgency)}
                      <DifficultyBadge difficulty={item.difficulty} />
                    </div>
                    <div className="mt-1 text-xs text-text-secondary">
                      {item.topicName} • {item.subtopicName} • Revisions completed: <strong className="text-text-primary">{item.revisionCount}</strong> • Next due: <span className="font-mono text-text-primary">{item.nextRevisionDate || 'Not set'}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <ProblemLink url={item.problemUrl} label="Practice" />
                    <button
                      type="button"
                      onClick={() => completeRevMutation.mutate(item.questionId)}
                      className="inline-flex items-center gap-1 rounded-lg bg-status-success/15 border border-status-success/30 px-2.5 py-1.5 text-xs font-medium text-status-success hover:bg-status-success/25"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Revised
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(isEditing ? null : item.questionId);
                        setEditNotes(item.notes || '');
                        setEditDate(item.nextRevisionDate || '');
                      }}
                      className="rounded-lg border border-border-subtle bg-bg-main px-2.5 py-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
                    >
                      {isEditing ? 'Close' : 'Edit'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeMutation.mutate(item.questionId)}
                      className="rounded-lg border border-border-subtle p-1.5 text-text-muted hover:text-status-error"
                      title="Remove from revision"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {item.notes && !isEditing && (
                  <div className="rounded-lg bg-bg-main border border-border-subtle px-3 py-2 text-xs text-text-secondary">
                    {item.notes}
                  </div>
                )}

                {isEditing && (
                  <div className="border-t border-border-subtle pt-3 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block text-[11px] text-text-secondary mb-1">Revision Notes</label>
                        <input
                          type="text"
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Key pattern or mistake to avoid..."
                          className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-1.5 text-xs text-text-primary"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-text-secondary mb-1">Next Revision Date</label>
                        <input
                          type="date"
                          value={editDate}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-1.5 text-xs text-text-primary"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        saveEditMutation.mutate({
                          questionId: item.questionId,
                          notes: editNotes,
                          nextRevisionDate: editDate
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
                    >
                      <Save className="h-3.5 w-3.5" /> Save Changes
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
