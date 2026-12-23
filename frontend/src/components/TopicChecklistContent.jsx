import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCheck,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  StickyNote,
  Trash2
} from 'lucide-react';
import { progressApi, revisionApi, topicsApi } from '../api/client';
import {
  DifficultyBadge,
  PlatformBadge,
  ProblemLink,
  QuestionCheckbox,
  StatusSelect
} from './StatusBadges';
import ConfirmModal from './ConfirmModal';
import QuestionNotesModal from './QuestionNotesModal';
import { TableSkeleton } from './Skeletons';

export default function TopicChecklistContent({ topicId, compact = false }) {
  const queryClient = useQueryClient();
  const [filterMode, setFilterMode] = useState('ALL'); // ALL, UNSOLVED, REVISION
  const [collapsedSubs, setCollapsedSubs] = useState({});
  const [confirmAction, setConfirmAction] = useState(null); // 'complete' | 'reset' | null
  const [activeQuestion, setActiveQuestion] = useState(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['topicDetail', String(topicId)],
    queryFn: () => topicsApi.detail(topicId)
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ['topicDetail', String(topicId)] });
    queryClient.invalidateQueries({ queryKey: ['topics'] });
    queryClient.invalidateQueries({ queryKey: ['questions'] });
    queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    queryClient.invalidateQueries({ queryKey: ['revision'] });
    queryClient.invalidateQueries({ queryKey: ['planner'] });
  };

  const progressMutation = useMutation({
    mutationFn: ({ questionId, payload }) => progressApi.update(questionId, payload),
    onSuccess: invalidateAll
  });

  const revisionMutation = useMutation({
    mutationFn: ({ questionId, add, notes }) =>
      add ? revisionApi.mark(questionId, { notes }) : revisionApi.remove(questionId),
    onSuccess: invalidateAll
  });

  const bulkMutation = useMutation({
    mutationFn: (action) =>
      action === 'complete' ? topicsApi.completeAll(topicId) : topicsApi.reset(topicId),
    onSuccess: () => {
      setConfirmAction(null);
      invalidateAll();
    }
  });

  if (isLoading) return <TableSkeleton rows={6} />;
  if (isError || !data) {
    return (
      <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-4 text-sm text-status-error">
        Failed to load topic checklist.
      </div>
    );
  }

  const { topic, subtopics } = data;

  const toggleSub = (subId) => {
    setCollapsedSubs((prev) => ({ ...prev, [subId]: !prev[subId] }));
  };

  return (
    <div className="space-y-4">
      {!compact && (
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-xs font-mono text-accent">Step {topic.displayOrder}</span>
              <h1 className="text-2xl font-semibold text-text-primary mt-0.5">{topic.name}</h1>
              <p className="text-xs text-text-secondary mt-1">
                {topic.solvedQuestions} of {topic.totalQuestions} solved ({topic.completionPercentage}%) • {topic.remainingQuestions} remaining
              </p>
            </div>
            <div className="w-full sm:w-56">
              <div className="h-2.5 w-full rounded-full bg-bg-main overflow-hidden">
                <div
                  className="h-full rounded-full bg-status-success transition-all"
                  style={{ width: `${topic.completionPercentage}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Topic Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'ALL', label: 'All Questions' },
            { key: 'UNSOLVED', label: 'Unsolved Only' },
            { key: 'REVISION', label: 'Revision Only' }
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterMode(tab.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
                filterMode === tab.key
                  ? 'bg-accent/15 border-accent/40 text-accent'
                  : 'bg-bg-card border-border-subtle text-text-secondary hover:text-text-primary'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmAction('complete')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-status-success/30 bg-status-success/10 px-3 py-1.5 text-xs font-medium text-status-success hover:bg-status-success/20"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Completed
          </button>
          <button
            type="button"
            onClick={() => setConfirmAction('reset')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-status-error/30 bg-status-error/10 px-3 py-1.5 text-xs font-medium text-status-error hover:bg-status-error/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Reset Topic
          </button>
        </div>
      </div>

      {/* Subtopics */}
      <div className="space-y-3">
        {subtopics.map((sub) => {
          const filtered = sub.questions.filter((q) => {
            if (filterMode === 'UNSOLVED') return q.status !== 'SOLVED';
            if (filterMode === 'REVISION') return q.markedForRevision || q.status === 'NEED_REVISION';
            return true;
          });
          if (filtered.length === 0) return null;

          const isCollapsed = Boolean(collapsedSubs[sub.id]);

          return (
            <div key={sub.id} className="rounded-xl border border-border-subtle bg-bg-card overflow-hidden">
              <button
                type="button"
                onClick={() => toggleSub(sub.id)}
                className="w-full flex items-center justify-between px-4 py-3 bg-bg-secondary hover:bg-bg-hover/60 transition-colors text-left"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4 text-text-secondary shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-text-secondary shrink-0" />
                  )}
                  <span className="text-sm font-medium text-text-primary truncate">{sub.name}</span>
                </div>
                <span className="text-xs font-mono text-text-secondary shrink-0">
                  {sub.solvedQuestions}/{sub.totalQuestions}
                </span>
              </button>

              {!isCollapsed && (
                <div className="divide-y divide-border-subtle">
                  {filtered.map((q) => {
                    const isSolved = q.status === 'SOLVED';
                    return (
                      <div
                        key={q.id}
                        className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-bg-hover/40"
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                          <QuestionCheckbox
                            status={q.status}
                            onToggle={() =>
                              progressMutation.mutate({
                                questionId: q.id,
                                payload: { status: isSolved ? 'NOT_STARTED' : 'SOLVED' }
                              })
                            }
                          />
                          <span className="font-mono text-xs text-text-muted shrink-0">
                            #{q.questionNumber}
                          </span>
                          <div className="min-w-0 flex-1">
                            {q.problemUrl ? (
                              <a
                                href={q.problemUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`text-sm font-medium hover:text-accent transition-colors ${
                                  isSolved ? 'line-through text-text-secondary' : 'text-text-primary'
                                }`}
                              >
                                {q.title}
                              </a>
                            ) : (
                              <span className="text-sm font-medium text-text-primary">{q.title}</span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0 pl-8 sm:pl-0">
                          <DifficultyBadge difficulty={q.difficulty} />
                          <PlatformBadge platform={q.platform} verificationStatus={q.linkVerificationStatus} />
                          <ProblemLink url={q.problemUrl} label="Solve" />
                          <StatusSelect
                            status={q.status}
                            onChange={(next) =>
                              progressMutation.mutate({ questionId: q.id, payload: { status: next } })
                            }
                          />
                          <button
                            type="button"
                            onClick={() => setActiveQuestion(q)}
                            className={`rounded-md border border-border-subtle p-1.5 ${
                              q.personalNotes ? 'text-accent' : 'text-text-muted hover:text-text-primary'
                            }`}
                            title="Notes"
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              revisionMutation.mutate({ questionId: q.id, add: !q.markedForRevision })
                            }
                            className={`rounded-md border p-1.5 ${
                              q.markedForRevision
                                ? 'border-status-warning/40 bg-status-warning/15 text-status-warning'
                                : 'border-border-subtle text-text-muted hover:text-text-primary'
                            }`}
                            title="Revision"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <ConfirmModal
        open={confirmAction !== null}
        title={confirmAction === 'complete' ? `Mark all questions in "${topic.name}" as Solved?` : `Reset progress for "${topic.name}"?`}
        message={
          confirmAction === 'complete'
            ? `This will mark all ${topic.totalQuestions} questions in this topic as Solved.`
            : `This will reset all ${topic.totalQuestions} questions in this topic back to Not Started.`
        }
        confirmLabel={confirmAction === 'complete' ? 'Complete All' : 'Reset Topic'}
        danger={confirmAction === 'reset'}
        loading={bulkMutation.isPending}
        onConfirm={() => bulkMutation.mutate(confirmAction)}
        onCancel={() => setConfirmAction(null)}
      />

      {activeQuestion && (
        <QuestionNotesModal
          question={activeQuestion}
          onClose={() => setActiveQuestion(null)}
          onSaveProgress={(questionId, payload) =>
            progressMutation.mutateAsync({ questionId, payload })
          }
          onToggleRevision={(questionId, add, notes) =>
            revisionMutation.mutateAsync({ questionId, add, notes })
          }
        />
      )}
    </div>
  );
}
