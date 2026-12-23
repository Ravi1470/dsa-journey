import React, { useMemo } from 'react';

export default function ActivityHeatmap({ heatmap = [] }) {
  const activityMap = useMemo(() => {
    const map = {};
    for (const pt of heatmap) {
      map[pt.date] = (pt.questionsSolved || 0) + (pt.questionsRevised || 0);
    }
    return map;
  }, [heatmap]);

  const weeks = useMemo(() => {
    const today = new Date();
    const totalDays = 182; // 26 weeks
    const start = new Date(today);
    start.setDate(today.getDate() - totalDays + 1);
    // Align to Sunday
    const dayOfWeek = start.getDay();
    start.setDate(start.getDate() - dayOfWeek);

    const cols = [];
    let current = new Date(start);
    while (current <= today) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        const iso = current.toISOString().slice(0, 10);
        const isFuture = current > today;
        week.push({
          date: iso,
          count: isFuture ? -1 : activityMap[iso] || 0
        });
        current.setDate(current.getDate() + 1);
      }
      cols.push(week);
    }
    return cols;
  }, [activityMap]);

  const getCellColor = (count) => {
    if (count < 0) return 'bg-transparent';
    if (count === 0) return 'bg-bg-main border border-border-subtle';
    if (count === 1) return 'bg-emerald-900/70 border border-emerald-700/40';
    if (count <= 3) return 'bg-emerald-600/80 border border-emerald-500/40';
    return 'bg-status-success border border-emerald-400/50';
  };

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-flex gap-1">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day, di) => (
              <div
                key={di}
                title={day.count >= 0 ? `${day.date}: ${day.count} solved/revised` : ''}
                className={`h-3 w-3 rounded-[2px] ${getCellColor(day.count)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2.5 flex items-center justify-end gap-1.5 text-[11px] text-text-secondary">
        <span>Less</span>
        <span className="h-2.5 w-2.5 rounded-[2px] bg-bg-main border border-border-subtle" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-900/70" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600/80" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-status-success" />
        <span>More</span>
      </div>
    </div>
  );
}
