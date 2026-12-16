import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { useReducedMotion } from 'framer-motion';
import { GRID, TICK, TOOLTIP_STYLE } from './chartTheme.js';
import { formatCalendarDate } from '../../utils/calendarDate.js';

export default function AttendanceTrendChart({ data }) {
  const reduce = useReducedMotion();
  const rows = Array.isArray(data) ? data : [];
  const formatted = rows.map((entry) => ({ ...entry, label: formatCalendarDate(entry.date, 'MMM d') }));

  if (formatted.length === 0) {
    return <div className="chart-frame flex h-[220px] w-full min-w-0 items-center justify-center border border-dashed border-line text-sm text-slate">No attendance trend data yet.</div>;
  }

  return (
    <div className="chart-frame h-[240px] w-full min-w-0" role="img" aria-label="Attendance trend chart">
      <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={0} debounce={80}>
        <LineChart data={formatted} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid {...GRID} vertical={false} />
          <ReferenceLine y={75} stroke="var(--color-gold)" strokeDasharray="4 4" strokeWidth={1.25} label={{ value: '75% requirement', position: 'insideTopRight', fill: 'var(--color-amber)', fontSize: 10, fontFamily: 'var(--font-sans)' }} />
          <XAxis
            dataKey="label"
            interval="preserveStartEnd"
            minTickGap={24}
            tick={TICK}
            axisLine={{ stroke: 'var(--color-line)', strokeOpacity: 0.1 }}
            tickLine={false}
          />
          <YAxis
            width={42}
            tick={TICK}
            axisLine={false}
            tickLine={false}
            domain={[0, 100]}
            tickFormatter={(value) => `${value}%`}
          />
          <Tooltip
            formatter={(value) => [`${value}%`, 'Attendance']}
            wrapperStyle={{ maxWidth: 'calc(100vw - 24px)' }}
            contentStyle={TOOLTIP_STYLE}
          />
          <Line
            type="monotone"
            dataKey="percentage"
            stroke="var(--color-accent)"
            strokeWidth={2.5}
            dot={{ r: 3, fill: 'var(--color-surface)', stroke: 'var(--color-accent)', strokeWidth: 2 }}
            activeDot={{ r: 5, fill: 'var(--color-accent)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
            isAnimationActive={!reduce}
            animationDuration={700}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
