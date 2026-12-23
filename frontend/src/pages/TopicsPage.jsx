import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, ArrowUpRight } from 'lucide-react';
import { topicsApi } from '../api/client';
import { CardSkeleton } from '../components/Skeletons';
import TopicChecklistContent from '../components/TopicChecklistContent';

export default function TopicsPage() {
  const [expandedId, setExpandedId] = useState(null);

  const { data: topics = [], isLoading, isError } = useQuery({
    queryKey: ['topics'],
    queryFn: topicsApi.list
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <CardSkeleton key={i} className="h-24" />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-xl border border-status-error/30 bg-status-error/10 p-6 text-sm text-status-error">
        Failed to load topics.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Topics</h1>
        <p className="text-sm text-text-secondary">
          Expand any module inline or open its dedicated page to manage checklists and bulk actions.
        </p>
      </div>

      <div className="space-y-3">
        {topics.map((t) => {
          const isOpen = expandedId === t.id;
          return (
            <div key={t.id} className="rounded-xl border border-border-subtle bg-bg-card overflow-hidden">
              <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : t.id)}
                  className="flex items-center gap-3 text-left flex-1 min-w-0"
                >
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-text-secondary shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-text-secondary shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-accent">Step {t.displayOrder}</span>
                      <h2 className="text-sm font-semibold text-text-primary truncate">{t.name}</h2>
                    </div>
                    <div className="mt-1 flex items-center gap-4 text-xs text-text-secondary">
                      <span>{t.solvedQuestions} / {t.totalQuestions} solved</span>
                      <span>{t.remainingQuestions} remaining</span>
                      <span className="font-mono text-text-primary">{t.completionPercentage}%</span>
                    </div>
                  </div>
                </button>

                <div className="flex items-center gap-3 sm:w-56 shrink-0">
                  <div className="flex-1 h-2 rounded-full bg-bg-main overflow-hidden">
                    <div
                      className="h-full rounded-full bg-status-success transition-all"
                      style={{ width: `${t.completionPercentage}%` }}
                    />
                  </div>
                  <Link
                    to={`/topics/${t.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-border-subtle bg-bg-main px-2.5 py-1.5 text-xs font-medium text-text-primary hover:border-accent hover:text-accent transition-colors"
                  >
                    Open
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>

              {isOpen && (
                <div className="border-t border-border-subtle bg-bg-main/50 p-4">
                  <TopicChecklistContent topicId={t.id} compact />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
