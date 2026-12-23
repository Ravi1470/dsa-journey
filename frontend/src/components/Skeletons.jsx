import React from 'react';

export function CardSkeleton({ className = 'h-28' }) {
  return <div className={`animate-pulse rounded-xl border border-border-subtle bg-bg-card ${className}`} />;
}

export function TableSkeleton({ rows = 8 }) {
  return (
    <div className="rounded-xl border border-border-subtle bg-bg-card overflow-hidden">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 border-b border-border-subtle px-4 py-3.5 last:border-none">
          <div className="h-4 w-4 animate-pulse rounded bg-bg-hover" />
          <div className="h-4 w-10 animate-pulse rounded bg-bg-hover" />
          <div className="h-4 flex-1 animate-pulse rounded bg-bg-hover" />
          <div className="h-4 w-20 animate-pulse rounded bg-bg-hover" />
          <div className="h-4 w-20 animate-pulse rounded bg-bg-hover" />
        </div>
      ))}
    </div>
  );
}
