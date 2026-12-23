import React from 'react';
import { Check, Clock, AlertTriangle, ExternalLink, ShieldCheck, AlertCircle } from 'lucide-react';

export function DifficultyBadge({ difficulty }) {
  const styles = {
    EASY: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    MEDIUM: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    HARD: 'bg-red-500/10 text-red-400 border-red-500/20'
  };
  const labels = { EASY: 'Easy', MEDIUM: 'Medium', HARD: 'Hard' };
  return (
    <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${styles[difficulty] || styles.MEDIUM}`}>
      {labels[difficulty] || difficulty}
    </span>
  );
}

export function PlatformBadge({ platform, verificationStatus }) {
  const labels = {
    LEETCODE: 'LeetCode',
    GFG: 'GFG',
    TUF: 'TakeUForward',
    CODING_NINJAS: 'CodingNinjas',
    INTERVIEWBIT: 'InterviewBit',
    OTHER: 'Other',
    UNAVAILABLE: 'Unavailable'
  };
  const colors = {
    LEETCODE: 'bg-amber-500/10 text-amber-300 border-amber-500/20',
    GFG: 'bg-green-500/10 text-green-400 border-green-500/20',
    TUF: 'bg-violet-500/10 text-violet-300 border-violet-500/20',
    UNAVAILABLE: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20'
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${colors[platform] || 'bg-bg-hover text-text-secondary border-border-subtle'}`}>
      {verificationStatus === 'VERIFIED' ? (
        <ShieldCheck className="h-3 w-3 text-status-success" title="Verified link" />
      ) : (
        <AlertCircle className="h-3 w-3 text-status-warning" title={verificationStatus} />
      )}
      {labels[platform] || platform}
    </span>
  );
}

export function ProblemLink({ url, label = 'Open', className = '' }) {
  if (!url) {
    return <span className="text-xs text-text-muted">Link unavailable</span>;
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover transition-colors ${className}`}
    >
      <span>{label}</span>
      <ExternalLink className="h-3 w-3 shrink-0" />
    </a>
  );
}

export function QuestionCheckbox({ status, onToggle, disabled }) {
  const isSolved = status === 'SOLVED';
  const isInProgress = status === 'IN_PROGRESS';
  const isRevision = status === 'NEED_REVISION';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-label={isSolved ? 'Mark as not started' : 'Mark as solved'}
      title={
        isSolved
          ? 'Solved (click to uncheck)'
          : isInProgress
          ? 'In Progress (click to mark solved)'
          : isRevision
          ? 'Need Revision (click to mark solved)'
          : 'Not Started (click to mark solved)'
      }
      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors ${
        isSolved
          ? 'bg-status-success border-status-success text-black'
          : isInProgress
          ? 'bg-accent/20 border-accent text-accent'
          : isRevision
          ? 'bg-status-warning/20 border-status-warning text-status-warning'
          : 'bg-bg-main border-border-strong hover:border-accent'
      } ${disabled ? 'opacity-50 cursor-wait' : 'cursor-pointer'}`}
    >
      {isSolved && <Check className="h-3.5 w-3.5 stroke-[3]" />}
      {isInProgress && <Clock className="h-3 w-3" />}
      {isRevision && <AlertTriangle className="h-3 w-3" />}
    </button>
  );
}

export function StatusSelect({ status, onChange, disabled }) {
  return (
    <select
      value={status}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-md border border-border-subtle bg-bg-main px-2 py-1 text-xs text-text-primary focus:border-accent focus:outline-none"
    >
      <option value="NOT_STARTED">Not Started</option>
      <option value="IN_PROGRESS">In Progress</option>
      <option value="SOLVED">Solved</option>
      <option value="NEED_REVISION">Need Revision</option>
    </select>
  );
}
