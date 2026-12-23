import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  RotateCcw,
  StickyNote,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { progressApi, questionsApi, revisionApi, topicsApi } from '../api/client';
import {
  DifficultyBadge,
  PlatformBadge,
  ProblemLink,
  QuestionCheckbox,
  StatusSelect
} from '../components/StatusBadges';
import QuestionNotesModal from '../components/QuestionNotesModal';
import { TableSkeleton } from '../components/Skeletons';

export default function AllQuestionsPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [difficulty, setDifficulty] = useState('ALL');
  const [platform, setPlatform] = useState('ALL');
  const [topicId, setTopicId] = useState('');
  const [verifiedLeetcodeOnly, setVerifiedLeetcodeOnly] = useState(false);
  const [sortBy, setSortBy] = useState('order');
  const [page, setPage] = useState(0);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const pageSize = 50;

  const { data: topics = [] } = useQuery({
    queryKey: ['topics'],
    queryFn: topicsApi.list
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['questions', { search, status, difficulty, platform, topicId, verifiedLeetcodeOnly, sortBy, page }],
    queryFn: () =>
      questionsApi.list({
        search: search || undefined,
        status: status !== 'ALL' ? status : undefined,
        difficulty: difficulty !== 'ALL' ? difficulty : undefined,
        platform: platform !== 'ALL' ? platform : undefined,
        topicId: topicId || undefined,
        verifiedLeetcodeOnly,
        sortBy,
        page,
        size: pageSize
      })
  });

  const progressMutation = useMutation({
    mutationFn: ({ questionId, payload }) => progressApi.update(questionId, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['topics'] });
      queryClient.invalidateQueries({ queryKey: ['revision'] });
      queryClient.invalidateQueries({ queryKey: ['planner'] });
    }
  });

  const revisionMutation = useMutation({
    mutationFn: ({ questionId, add, notes }) =>
      add ? revisionApi.mark(questionId, { notes }) : revisionApi.remove(questionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['questions'] });
      queryClient.invalidateQueries({ queryKey: ['revision'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    }
  });

  const handleCheckboxToggle = (q) => {
    const nextStatus = q.status === 'SOLVED' ? 'NOT_STARTED' : 'SOLVED';
    progressMutation.mutate({ questionId: q.id, payload: { status: nextStatus } });
  };

  const resetFilters = () => {
    setSearch('');
    setStatus('ALL');
    setDifficulty('ALL');
    setPlatform('ALL');
    setTopicId('');
    setVerifiedLeetcodeOnly(false);
    setSortBy('order');
    setPage(0);
  };

  const questions = data?.content || [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">All Questions</h1>
          <p className="text-sm text-text-secondary">
            {data ? `${data.totalElements} matching questions` : 'Explore and track every Striver A2Z question'}
          </p>
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="self-start rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-bg-hover hover:text-text-primary"
        >
          Reset Filters
        </button>
      </div>

      {/* Filter Toolbar */}
      <div className="rounded-xl border border-border-subtle bg-bg-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search by title, #number, topic, or subtopic..."
              className="w-full rounded-lg border border-border-subtle bg-bg-main pl-9 pr-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(0);
            }}
            className="md:col-span-2 rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Statuses</option>
            <option value="SOLVED">Solved</option>
            <option value="UNSOLVED">Unsolved</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="REVISION">Revision</option>
          </select>

          <select
            value={difficulty}
            onChange={(e) => {
              setDifficulty(e.target.value);
              setPage(0);
            }}
            className="md:col-span-2 rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>

          <select
            value={platform}
            onChange={(e) => {
              setPlatform(e.target.value);
              setPage(0);
            }}
            className="md:col-span-3 rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-xs text-text-primary focus:border-accent focus:outline-none"
          >
            <option value="ALL">All Platforms</option>
            <option value="LEETCODE">LeetCode</option>
            <option value="GFG">GeeksforGeeks</option>
            <option value="TUF">TakeUForward</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={topicId}
              onChange={(e) => {
                setTopicId(e.target.value);
                setPage(0);
              }}
              className="rounded-lg border border-border-subtle bg-bg-main px-3 py-1.5 text-xs text-text-primary focus:border-accent focus:outline-none max-w-[260px]"
            >
              <option value="">All Topics (20 Modules)</option>
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.displayOrder}. {t.name}
                </option>
              ))}
            </select>

            <label className="inline-flex items-center gap-2 text-xs text-text-secondary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={verifiedLeetcodeOnly}
                onChange={(e) => {
                  setVerifiedLeetcodeOnly(e.target.checked);
                  setPage(0);
                }}
                className="rounded border-border-subtle bg-bg-main text-accent focus:ring-accent"
              />
              <ShieldCheck className="h-3.5 w-3.5 text-status-success" />
              <span>Verified LeetCode Links Only</span>
            </label>
          </div>

          <div className="flex items-center gap-2 text-xs text-text-secondary">
            <span>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(0);
              }}
              className="rounded-lg border border-border-subtle bg-bg-main px-2.5 py-1.5 text-xs text-text-primary focus:border-accent focus:outline-none"
            >
              <option value="order">Original Order</option>
              <option value="alphabetical">Alphabetical</option>
              <option value="difficulty">Difficulty</option>
              <option value="recent">Recently Solved</option>
            </select>
          </div>
        </div>
      </div>

      {/* Questions List */}
      {isLoading ? (
        <TableSkeleton rows={10} />
      ) : isError ? (
        <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-6 text-sm text-status-error">
          Could not load questions. Please verify backend connection.
        </div>
      ) : questions.length === 0 ? (
        <div className="rounded-xl border border-border-subtle bg-bg-card p-10 text-center text-sm text-text-secondary">
          No questions match the current filters.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden lg:block rounded-xl border border-border-subtle bg-bg-card overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border-subtle bg-bg-secondary text-[11px] uppercase tracking-wider text-text-secondary">
                  <th className="py-3 pl-4 pr-2 w-10">Done</th>
                  <th className="py-3 px-2 w-16">#</th>
                  <th className="py-3 px-3">Question</th>
                  <th className="py-3 px-3 w-24">Difficulty</th>
                  <th className="py-3 px-3 w-32">Platform</th>
                  <th className="py-3 px-3 w-28">Problem</th>
                  <th className="py-3 px-3 w-40">Status / Revision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {questions.map((q) => {
                  const isSolved = q.status === 'SOLVED';
                  return (
                    <tr
                      key={q.id}
                      className={`hover:bg-bg-hover/60 transition-colors ${isSolved ? 'opacity-80' : ''}`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <QuestionCheckbox
                          status={q.status}
                          onToggle={() => handleCheckboxToggle(q)}
                        />
                      </td>
                      <td className="py-3 px-2 font-mono text-xs text-text-secondary">
                        {q.questionNumber}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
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
                          <button
                            type="button"
                            onClick={() => setActiveQuestion(q)}
                            title={q.personalNotes ? 'Edit notes' : 'Add personal notes'}
                            className={`rounded p-1 transition-colors ${
                              q.personalNotes ? 'text-accent' : 'text-text-muted hover:text-text-primary'
                            }`}
                          >
                            <StickyNote className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="text-[11px] text-text-secondary mt-0.5">
                          {q.topicName} • {q.subtopicName}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <DifficultyBadge difficulty={q.difficulty} />
                      </td>
                      <td className="py-3 px-3">
                        <PlatformBadge platform={q.platform} verificationStatus={q.linkVerificationStatus} />
                      </td>
                      <td className="py-3 px-3">
                        <ProblemLink url={q.problemUrl} label="Open Problem" />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
                          <StatusSelect
                            status={q.status}
                            onChange={(next) =>
                              progressMutation.mutate({ questionId: q.id, payload: { status: next } })
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              revisionMutation.mutate({ questionId: q.id, add: !q.markedForRevision })
                            }
                            title={q.markedForRevision ? 'Marked for revision (click to remove)' : 'Mark for revision'}
                            className={`rounded-md p-1.5 border transition-colors ${
                              q.markedForRevision
                                ? 'border-status-warning/40 bg-status-warning/15 text-status-warning'
                                : 'border-border-subtle text-text-muted hover:text-text-primary'
                            }`}
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Tablet / Mobile Cards */}
          <div className="lg:hidden space-y-2.5">
            {questions.map((q) => {
              const isSolved = q.status === 'SOLVED';
              return (
                <div key={q.id} className="rounded-xl border border-border-subtle bg-bg-card p-3.5 space-y-2.5">
                  <div className="flex items-start gap-3">
                    <div className="pt-0.5">
                      <QuestionCheckbox status={q.status} onToggle={() => handleCheckboxToggle(q)} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-text-secondary">#{q.questionNumber}</span>
                        <DifficultyBadge difficulty={q.difficulty} />
                      </div>
                      {q.problemUrl ? (
                        <a
                          href={q.problemUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mt-1 block text-sm font-medium ${
                            isSolved ? 'line-through text-text-secondary' : 'text-text-primary'
                          }`}
                        >
                          {q.title}
                        </a>
                      ) : (
                        <div className="mt-1 text-sm font-medium text-text-primary">{q.title}</div>
                      )}
                      <div className="mt-0.5 text-[11px] text-text-secondary truncate">
                        {q.topicName} • {q.subtopicName}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border-subtle">
                    <div className="flex items-center gap-2">
                      <PlatformBadge platform={q.platform} verificationStatus={q.linkVerificationStatus} />
                      {q.problemUrl && (
                        <a
                          href={q.problemUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md bg-accent/15 px-2.5 py-1 text-xs font-medium text-accent"
                        >
                          Open <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <StatusSelect
                        status={q.status}
                        onChange={(next) =>
                          progressMutation.mutate({ questionId: q.id, payload: { status: next } })
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setActiveQuestion(q)}
                        className="rounded-md border border-border-subtle p-1.5 text-text-secondary"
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
                            : 'border-border-subtle text-text-secondary'
                        }`}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-text-secondary">
                Page {data.page + 1} of {data.totalPages} ({data.totalElements} questions)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-hover disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <button
                  type="button"
                  disabled={page + 1 >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-card px-3 py-1.5 text-xs font-medium text-text-primary hover:bg-bg-hover disabled:opacity-40"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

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
