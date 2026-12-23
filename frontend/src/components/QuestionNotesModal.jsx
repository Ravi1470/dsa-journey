import React, { useState } from 'react';
import { X, RotateCcw, Save } from 'lucide-react';
import { DifficultyBadge, ProblemLink } from './StatusBadges';

export default function QuestionNotesModal({ question, onClose, onSaveProgress, onToggleRevision }) {
  const [status, setStatus] = useState(question.status || 'NOT_STARTED');
  const [notes, setNotes] = useState(question.personalNotes || '');
  const [revNotes, setRevNotes] = useState(question.revisionNotes || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProgress(question.id, { status, personalNotes: notes });
      if (question.markedForRevision && revNotes !== (question.revisionNotes || '')) {
        await onToggleRevision(question.id, true, revNotes);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="w-full max-w-lg rounded-xl border border-border-subtle bg-bg-card p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-border-subtle pb-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-text-secondary">
              <span>#{question.questionNumber}</span>
              <span>•</span>
              <span>{question.topicName}</span>
            </div>
            <h3 className="mt-1 text-base font-semibold text-text-primary">{question.title}</h3>
            <div className="mt-2 flex items-center gap-3">
              <DifficultyBadge difficulty={question.difficulty} />
              <ProblemLink url={question.problemUrl} label={`Open on ${question.platform}`} />
              {question.tufArticleUrl && (
                <ProblemLink url={question.tufArticleUrl} label="Article" />
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-text-secondary hover:bg-bg-hover hover:text-text-primary"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">Progress Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary focus:border-accent focus:outline-none"
            >
              <option value="NOT_STARTED">Not Started</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="SOLVED">Solved</option>
              <option value="NEED_REVISION">Need Revision</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-text-secondary mb-1.5">
              Personal Notes (Approach, Time/Space Complexity, Edge Cases)
            </label>
            <textarea
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write your intuition, optimal approach, or tricky edge cases..."
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
            />
          </div>

          {question.markedForRevision && (
            <div>
              <label className="block text-xs font-medium text-text-secondary mb-1.5">
                Revision Notes
              </label>
              <textarea
                rows={2}
                value={revNotes}
                onChange={(e) => setRevNotes(e.target.value)}
                placeholder="What to focus on during your next revision..."
                className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => onToggleRevision(question.id, !question.markedForRevision, revNotes)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                question.markedForRevision
                  ? 'border-status-warning/40 bg-status-warning/10 text-status-warning hover:bg-status-warning/20'
                  : 'border-border-subtle bg-bg-main text-text-secondary hover:text-text-primary'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {question.markedForRevision ? 'Marked for Revision' : 'Add to Revision'}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-border-subtle px-3 py-1.5 text-xs font-medium text-text-secondary hover:bg-bg-hover"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
