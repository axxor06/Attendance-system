import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { AlertTriangle, ArrowRight, Bell, CalendarDays, CheckCircle2, ClipboardList, QrCode, TrendingUp } from 'lucide-react';
import { dashboardApi } from '../../api/misc.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useBadges } from '../../context/BadgeContext.jsx';
import Badge from '../../components/common/Badge.jsx';
import CountBadge from '../../components/common/CountBadge.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import MonthlyAttendanceChart from '../../components/charts/MonthlyAttendanceChart.jsx';
import Agenda from '../../components/dashboard/Agenda.jsx';
import DashHero from '../../components/dashboard/DashHero.jsx';
import RingGauge from '../../components/dashboard/RingGauge.jsx';
import Section from '../../components/dashboard/Section.jsx';
import { DashError, DashSkeleton } from '../../components/dashboard/DashStates.jsx';
import { attendanceTone, firstNameOf, greetingFor, periodPhase } from '../../utils/greeting.js';
import { formatCalendarDate } from '../../utils/calendarDate.js';
import { getFriendlyError } from '../../utils/errorMessages.js';

const TONE_BG = { sage: 'var(--color-sage)', amber: 'var(--color-amber)', clay: 'var(--color-clay)', slate: 'var(--color-slate)' };
const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** What the student should do next, from the server's own prediction numbers. */
function buildLead(overall, prediction) {
  if (!overall?.total) return 'Your attendance will appear here once your faculty starts recording it.';
  const base = `You have attended ${overall.present} of ${overall.total} sessions.`;
  if (prediction?.needed75 > 0) return `${base} Attend ${plural(prediction.needed75, 'more consecutive class', 'more consecutive classes')} to reach 75%.`;
  if (prediction?.canMiss75 > 0) return `${base} You are on track and can miss up to ${plural(prediction.canMiss75, 'class', 'classes')} and stay above 75%.`;
  return `${base} You are on track. Keep attending your upcoming classes.`;
}

function SubjectBar({ subject }) {
  const pct = Number(subject.percentage) || 0;
  const tone = attendanceTone(pct);
  return (
    <li className="py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate text-sm font-semibold text-ink">{subject.subjectName}<span className="ml-2 font-mono text-[11px] font-normal text-slate">{subject.subjectCode}</span></p>
        <p className="shrink-0 text-sm font-semibold tabular-nums text-ink">{pct}%<span className="ml-1.5 text-[11px] font-normal text-slate">{subject.present}/{subject.total}</span></p>
      </div>
      <div className="relative mt-2">
        <div className="meter" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${subject.subjectName} attendance`}>
          <span style={{ width: `${Math.min(100, pct)}%`, background: TONE_BG[tone] }} />
        </div>
        <span className="pointer-events-none absolute -top-0.5 bottom-[-2px] left-[75%] w-px bg-gold" aria-hidden="true" title="75% requirement" />
      </div>
    </li>
  );
}

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { unreadNotifications } = useBadges();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const { data: response } = await dashboardApi.student();
      setData(response.data);
    } catch (err) {
      setLoadError(getFriendlyError(err, 'Could not load your attendance overview.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const timetable = data?.timetable;
  const agendaItems = useMemo(() => (timetable || []).map((period) => {
    const isBreak = period.kind === 'break';
    const status = period.attendanceStatus;
    const phase = periodPhase(period.startTime, period.endTime);
    const state = isBreak ? 'break' : status ? (status === 'present' || status === 'late' ? 'done' : 'missed') : phase === 'done' ? 'upcoming' : phase;
    return {
      key: period.order,
      start: period.startTime,
      end: period.endTime,
      state,
      title: isBreak ? period.name : (period.subject?.name || period.name),
      meta: isBreak ? null : [period.name, period.faculty?.name].filter(Boolean).join(' · '),
      trailing: status ? <Badge variant={status}>{status}</Badge> : null,
    };
  }), [timetable]);

  if (isLoading) return <DashSkeleton label="Loading your attendance" />;
  if (loadError || !data) return <DashError message={loadError} onRetry={loadDashboard} />;

  const { overall = {}, subjectWise = [], monthly = [], recentHistory = [], todayAttendance = [], prediction, lowAttendanceWarning, studentClass } = data;
  const hasData = (overall.total || 0) > 0;
  const absent = Math.max(0, (overall.total || 0) - (overall.present || 0));
  const profileRows = [
    ['Register number', user?.registerNumber],
    ['Class', studentClass || user?.class?.name],
    ['Department', user?.department?.name],
    ['Email', user?.email],
  ].filter(([, value]) => value);

  return (
    <div className="space-y-6 lg:space-y-7">
      <DashHero
        eyebrow={[studentClass, format(new Date(), 'EEEE, d MMMM')].filter(Boolean).join(' · ')}
        title={`${greetingFor()}, ${firstNameOf(user?.name)}`}
        lead={buildLead(overall, prediction)}
        actions={[
          { to: '/student/scan-qr', label: 'Mark attendance', icon: QrCode, solid: true },
          { to: '/student/attendance', label: 'My attendance', icon: ClipboardList },
          { to: '/student/timetable', label: 'Timetable', icon: CalendarDays },
        ]}
        gauge={{
          children: (
            <>
              <RingGauge onDark size={156} stroke={10} percentage={overall.percentage} caption="overall" empty={!hasData} />
              {hasData && (
                <dl className="grid grid-cols-3 gap-x-5 text-center lg:gap-x-4">
                  {[['Total', overall.total || 0], ['Present', overall.present || 0], ['Absent', absent]].map(([label, value]) => (
                    <div key={label}><dd className="font-display text-xl font-semibold tabular-nums text-[#f7f2e6]">{value}</dd><dt className="hero-muted text-[11px]">{label}</dt></div>
                  ))}
                </dl>
              )}
            </>
          ),
        }}
      />

      {lowAttendanceWarning && (
        <div className="notice-caution" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <div className="flex-1"><p className="font-semibold">Your attendance is below the 75% requirement</p><p className="mt-0.5 text-sm">Speak to your class tutor if you need support to recover it.</p></div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-7">
        <div className="min-w-0 space-y-6 lg:space-y-7">
          <Section title="Subject-wise attendance" hint="The gold marker is the 75% requirement" to="/student/attendance" linkLabel="Details">
            {subjectWise.length === 0 ? (
              <EmptyState icon={TrendingUp} title="No subject data yet" message="Subject percentages appear after attendance is recorded." />
            ) : <ul>{subjectWise.map((subject) => <SubjectBar key={subject.subjectCode || subject.subjectName} subject={subject} />)}</ul>}
          </Section>

          <Section title="Month by month" hint="Percentage of sessions attended">
            {monthly.length ? <MonthlyAttendanceChart data={monthly} /> : <EmptyState icon={TrendingUp} title="No monthly data yet" message="Trends appear after a few weeks of attendance." />}
          </Section>

          <Section title="Recent attendance" hint="Your latest recorded sessions" to="/student/attendance" linkLabel="Full history">
            {recentHistory.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="No attendance recorded yet" message="Your attendance will be listed here as it is recorded." />
            ) : (
              <ol className="ledger">
                {recentHistory.slice(0, 7).map((record) => (
                  <li key={record._id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{record.subject?.name || 'Subject'}</p><p className="mt-0.5 text-xs text-slate">{formatCalendarDate(record.date, 'EEE, d MMM')} · {record.periodName || 'Session'}</p></div>
                    <Badge variant={record.status}>{record.status}</Badge>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>

        <aside className="min-w-0 space-y-6 lg:space-y-7" aria-label="Today, profile and shortcuts">
          <Section title="Today" hint={todayAttendance.length ? `${todayAttendance.length} recorded so far` : format(new Date(), 'EEEE')} to="/student/timetable" linkLabel="Timetable">
            {agendaItems.length === 0 ? (
              <EmptyState icon={CalendarDays} title="No periods today" message="Your HOD has not configured periods for today." />
            ) : <Agenda items={agendaItems} />}
          </Section>

          <Section title="Your profile">
            <div className="flex items-center gap-3 border-b border-line pb-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent font-display text-base font-bold text-white" aria-hidden="true">{(user?.name || 'S').split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}</span>
              <div className="min-w-0"><p className="truncate font-display text-lg font-semibold text-ink">{user?.name}</p><p className="text-xs text-slate">Student</p></div>
            </div>
            {profileRows.length > 0 && (
              <dl className="ledger">
                {profileRows.map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 py-2.5 text-sm"><dt className="shrink-0 text-slate">{label}</dt><dd className="min-w-0 truncate text-right font-medium text-ink">{value}</dd></div>
                ))}
              </dl>
            )}
          </Section>

          <Section title="Shortcuts">
            <div className="ledger">
              <Link to="/student/notifications" className="group flex items-center gap-3 py-3 first:pt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper-dim text-ink-light transition-colors group-hover:bg-accent-light group-hover:text-accent"><Bell size={16} aria-hidden="true" /></span>
                <span className="flex-1 text-sm font-semibold text-ink group-hover:text-accent">Notifications</span>
                <CountBadge count={unreadNotifications} label="unread notifications" />
                <ArrowRight size={14} aria-hidden="true" className="text-slate/60" />
              </Link>
              <Link to="/student/leave-requests" className="group flex items-center gap-3 py-3 last:pb-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper-dim text-ink-light transition-colors group-hover:bg-accent-light group-hover:text-accent"><ClipboardList size={16} aria-hidden="true" /></span>
                <span className="flex-1 text-sm font-semibold text-ink group-hover:text-accent">Leave requests</span>
                <ArrowRight size={14} aria-hidden="true" className="text-slate/60" />
              </Link>
            </div>
          </Section>
        </aside>
      </div>
    </div>
  );
}
