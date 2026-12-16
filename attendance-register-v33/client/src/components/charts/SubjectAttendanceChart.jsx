import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Cell } from 'recharts';
import { useReducedMotion } from 'framer-motion';
import { GRID, MONO_TICK, TICK, TOOLTIP_STYLE } from './chartTheme.js';

function barColor(percentage) {
  if (percentage < 75) return 'var(--color-clay)';
  if (percentage < 85) return 'var(--color-amber)';
  return 'var(--color-sage)';
}

export default function SubjectAttendanceChart({ data }) {
  const reduce = useReducedMotion();
  const rows = Array.isArray(data) ? data : [];

  if (rows.length === 0) {
    return <div className="chart-frame flex h-[220px] w-full min-w-0 items-center justify-center border border-dashed border-line text-sm text-slate">No subject attendance data yet.</div>;
  }

  const chartHeight = Math.max(220, Math.min(560, rows.length * 42));

  return (
    <div className="chart-frame w-full min-w-0" style={{ height: `${chartHeight}px` }} role="img" aria-label="Attendance by subject chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={80}>
        <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 4 }}>
          <CartesianGrid {...GRID} horizontal={false} />
          <ReferenceLine x={75} stroke="var(--color-gold)" strokeDasharray="4 4" strokeWidth={1.25} />
          <XAxis
            type="number"
            domain={[0, 100]}
            tick={TICK}
            tickFormatter={(value) => `${value}%`}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="subjectCode"
            tick={MONO_TICK}
            axisLine={false}
            tickLine={false}
            width={58}
          />
          <Tooltip
            formatter={(value, _name, item) => [`${value}% (${item.payload.present}/${item.payload.total})`, item.payload.subjectName]}
            wrapperStyle={{ maxWidth: 'calc(100vw - 24px)' }}
            contentStyle={TOOLTIP_STYLE} cursor={{ fill: 'var(--color-ink)', fillOpacity: 0.05 }}
          />
          <Bar dataKey="percentage" radius={[0, 5, 5, 0]} maxBarSize={18} isAnimationActive={!reduce} animationDuration={600}>
            {rows.map((entry, index) => <Cell key={`${entry.subjectCode || 'subject'}-${index}`} fill={barColor(entry.percentage)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
