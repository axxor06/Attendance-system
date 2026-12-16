import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { format, formatDistanceToNow } from 'date-fns';
import { ArrowRight, ArrowUpRight, BarChart3, Building2, CalendarCheck2, CalendarClock, ClipboardCheck, FileClock, GraduationCap, MessagesSquare, ShieldCheck, UserPlus, UsersRound } from 'lucide-react';
import { dashboardApi } from '../../api/misc.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useBadges } from '../../context/BadgeContext.jsx';
import Badge from '../../components/common/Badge.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import AttendanceTrendChart from '../../components/charts/AttendanceTrendChart.jsx';
import DashHero from '../../components/dashboard/DashHero.jsx';
import Section from '../../components/dashboard/Section.jsx';
import RingGauge from '../../components/dashboard/RingGauge.jsx';
import { DashError, DashSkeleton } from '../../components/dashboard/DashStates.jsx';
import { attendanceTone, firstNameOf, greetingFor } from '../../utils/greeting.js';
import { getFriendlyError } from '../../utils/errorMessages.js';

const TONE_BG = { sage: 'var(--color-sage)', amber: 'var(--color-amber)', clay: 'var(--color-clay)', slate: 'var(--color-slate)' };

function plural(count, one, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

/** One sentence summarising what needs the HOD's attention, built only from real counts. */
function buildLead({ pending, lowCount, today }) {
  const parts = [];
  if (pending > 0) parts.push(`${plural(pending, 'registration request')} awaiting review`);
  if (lowCount > 0) parts.push(`${plural(lowCount, 'student')} below 75% attendance`);
  if (parts.length) return `${parts.join(' and ')}.`;
  return today.total > 0 ? 'No pending requests and no attendance alerts. Everything is in order.' : 'No pending requests and no attendance alerts.';
}

/** Activity descriptions sometimes already begin with the actor's name; avoid printing it twice. */
function activityText(activity) {
  const actor = activity.actor?.name;
  const text = activity.description || '';
  if (!actor || text.toLowerCase().startsWith(actor.toLowerCase())) return <>{text}</>;
  return <><strong className="font-semibold">{actor}</strong> {text}</>;
}

function Folio({ label, value, to }) {
  const content = (
    <>
      <p className="folio text-[2.15rem]">{value}</p>
      <p className="folio-label mt-1.5 flex items-center gap-1">{label}{to && <ArrowUpRight size={12} aria-hidden="true" className="opacity-0 transition-opacity group-hover:opacity-70" />}</p>
    </>
  );
  const base = 'group block px-5 py-4 sm:px-6 sm:py-5';
  return to
    ? <Link to={to} className={`${base} transition-colors hover:bg-paper-dim focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent`}>{content}</Link>
    : <div className={base}>{content}</div>;
}

function AttentionRow({ to, icon: Icon, label, hint, count, tone }) {
  const active = count > 0;
  return (
    <Link to={to} className="group flex items-center gap-3 py-3.5 transition-colors first:pt-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${active ? (tone === 'clay' ? 'bg-clay-light text-clay' : 'bg-amber-light text-amber') : 'bg-paper-dim text-slate'}`}><Icon size={16} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink group-hover:text-accent">{label}</span>
        <span className="block truncate text-xs text-slate">{hint}</span>
      </span>
      <span className={`font-display text-xl font-semibold tabular-nums ${active ? 'text-ink' : 'text-slate'}`}>{count}</span>
    </Link>
  );
}

const SHORTCUTS = [
  { to: '/hod/students', label: 'Students', icon: GraduationCap },
  { to: '/hod/faculty', label: 'Faculty', icon: UsersRound },
  { to: '/hod/tutors', label: 'Tutors', icon: ShieldCheck },
  { to: '/hod/academics', label: 'Academic structure', icon: Building2 },
  { to: '/hod/periods', label: 'Period timetable', icon: CalendarClock },
  { to: '/hod/leave-requests', label: 'Leave requests', icon: ClipboardCheck },
  { to: '/hod/messages', label: 'Messages', icon: MessagesSquare },
];

function DepartmentRow({ department }) {
  const pct = department.monthPercentage;
  const tone = pct === null ? 'slate' : attendanceTone(pct);
  return (
    <tr className="align-middle">
      <td className="py-3.5 pr-4"><p className="font-semibold text-ink">{department.name}</p><p className="font-mono text-[11px] text-slate">{department.code}</p></td>
      <td className="py-3.5 pr-4 text-right tabular-nums text-ink-light">{department.students}</td>
      <td className="py-3.5 pr-4 text-right tabular-nums text-ink-light">{department.faculty}</td>
      <td className="hidden py-3.5 pr-4 text-right tabular-nums text-ink-light sm:table-cell">{department.classes}</td>
      <td className="w-[38%] min-w-[9rem] py-3.5">
        {pct === null ? <span className="text-xs text-slate">No records this month</span> : (
          <div className="flex items-center gap-3">
            <div className="meter flex-1"><span style={{ width: `${Math.min(100, pct)}%`, background: TONE_BG[tone] }} /></div>
            <span className="w-12 text-right text-[13px] font-semibold tabular-nums text-ink">{pct}%</span>
          </div>
        )}
      </td>
    </tr>
  );
}

export default function HodDashboardPage() {
  const { user } = useAuth();
  const { registrations, loaded } = useBadges();
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const { data: response } = await dashboardApi.hod();
      setData(response.data);
    } catch (err) {
      setLoadError(getFriendlyError(err, 'Could not load the institution overview.'));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  if (isLoading) return <DashSkeleton label="Loading institution overview" />;
  if (loadError || !data) return <DashError message={loadError} onRetry={loadDashboard} />;

  const { totals = {}, todayAttendance = {}, monthlyAttendance = {}, lowAttendanceStudents = [], lowAttendanceCount = 0, recentActivity = [], attendanceTrend = [], departments = [], correctionsLastWeek = 0 } = data;
  const requests = (loaded && registrations) || data.registrationRequests || { pending: 0, students: 0, faculty: 0 };
  const pending = requests.pending || 0;
  const hasToday = (todayAttendance.total || 0) > 0;

  return (
    <div className="space-y-6 lg:space-y-7">
      <DashHero
        eyebrow={format(new Date(), 'EEEE, d MMMM yyyy')}
        title={`${greetingFor()}, ${firstNameOf(user?.name)}`}
        lead={buildLead({ pending, lowCount: lowAttendanceCount, today: todayAttendance })}
        actions={[
          { to: '/hod/registrations', label: pending > 0 ? `Review ${plural(pending, 'request')}` : 'Registration requests', icon: UserPlus, solid: pending > 0 },
          { to: '/hod/reports', label: 'Attendance reports', icon: BarChart3 },
          { to: '/hod/attendance-corrections', label: 'Corrections', icon: FileClock },
        ]}
        gauge={{
          children: (
            <>
              <RingGauge onDark size={148} stroke={9} percentage={todayAttendance.percentage} caption="today" empty={!hasToday} />
              <p className="hero-muted max-w-[11rem] text-center text-[12px] leading-4 lg:max-w-none">
                {hasToday ? `${todayAttendance.present} of ${todayAttendance.total} records marked present` : 'No attendance recorded yet today'}
              </p>
            </>
          ),
        }}
      />

      <dl className="panel grid grid-cols-2 divide-x divide-y divide-line overflow-hidden sm:grid-cols-4 sm:divide-y-0" aria-label="Institution at a glance">
        <Folio label="Enrolled students" value={totals.totalStudents || 0} to="/hod/students" />
        <Folio label="Teaching faculty" value={totals.totalFaculty || 0} to="/hod/faculty" />
        <Folio label="Departments" value={totals.totalDepartments || 0} to="/hod/academics" />
        <Folio label="Active classes" value={totals.totalClasses || 0} to="/hod/academics" />
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:gap-7">
        <div className="min-w-0 space-y-6 lg:space-y-7">
          <Section title="Attendance, last 14 days" hint={monthlyAttendance.total ? `${monthlyAttendance.percentage}% this month across ${monthlyAttendance.total.toLocaleString()} records` : 'Percentage of records marked present or late'} to="/hod/reports" linkLabel="Reports">
            {attendanceTrend.length ? <AttendanceTrendChart data={attendanceTrend} /> : <EmptyState icon={CalendarCheck2} title="No trend yet" message="The chart appears once attendance has been recorded." />}
          </Section>

          <Section title="Departments" hint="People, classes and attendance for the current month" to="/hod/academics" linkLabel="Manage">
            {departments.length === 0 ? <EmptyState title="No departments yet" message="Create departments from Academic structure." /> : (
              <div className="-mx-1 overflow-x-auto px-1">
                <table className="w-full min-w-[420px] text-sm">
                  <caption className="sr-only">Department overview</caption>
                  <thead>
                    <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                      <th scope="col" className="pb-2 pr-4 font-semibold">Department</th>
                      <th scope="col" className="pb-2 pr-4 text-right font-semibold">Students</th>
                      <th scope="col" className="pb-2 pr-4 text-right font-semibold">Faculty</th>
                      <th scope="col" className="hidden pb-2 pr-4 text-right font-semibold sm:table-cell">Classes</th>
                      <th scope="col" className="pb-2 font-semibold">This month</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">{departments.map((department) => <DepartmentRow key={department.id} department={department} />)}</tbody>
                </table>
              </div>
            )}
          </Section>

          <Section title="Students below 75%" hint={lowAttendanceCount ? `Showing the ${lowAttendanceStudents.length} lowest of ${lowAttendanceCount}` : 'Cumulative attendance below the requirement'} to="/hod/reports" linkLabel="Full report">
            {lowAttendanceStudents.length === 0 ? (
              <EmptyState icon={CalendarCheck2} title="No students are below 75%" message="Students who fall below the requirement are listed here." />
            ) : (
              <div className="-mx-1 overflow-x-auto px-1">
                <table className="w-full min-w-[460px] text-sm">
                  <caption className="sr-only">Students below 75 percent attendance</caption>
                  <thead>
                    <tr className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-[0.08em] text-slate">
                      <th scope="col" className="pb-2 pr-4 font-semibold">Student</th>
                      <th scope="col" className="hidden pb-2 pr-4 font-semibold sm:table-cell">Class</th>
                      <th scope="col" className="pb-2 pr-4 text-right font-semibold">Attendance</th>
                      <th scope="col" className="pb-2 text-right font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {lowAttendanceStudents.map((student) => (
                      <tr key={student.studentId}>
                        <td className="py-3 pr-4"><p className="font-semibold text-ink">{student.name}</p><p className="font-mono text-[11px] text-slate">{student.registerNumber || '—'}</p></td>
                        <td className="hidden py-3 pr-4 text-slate sm:table-cell">{student.className || '—'}</td>
                        <td className="py-3 pr-4 text-right font-semibold tabular-nums text-ink">{student.percentage}%<span className="block text-[11px] font-normal text-slate">{student.present}/{student.total}</span></td>
                        <td className="py-3 text-right"><Badge variant={student.percentage < 60 ? 'absent' : 'late'}>{student.percentage < 60 ? 'Critical' : 'Review'}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </div>

        <aside className="min-w-0 space-y-6 lg:space-y-7" aria-label="Pending actions and recent activity">
          <Section title="Needs your attention" hint="Live counts, updated as work is completed">
            <div className="ledger">
              <AttentionRow to="/hod/registrations" icon={UserPlus} label="Registration requests" hint={pending ? `${requests.students || 0} students · ${requests.faculty || 0} faculty` : 'Nothing waiting'} count={pending} tone="clay" />
              <AttentionRow to="/hod/reports" icon={BarChart3} label="Students below 75%" hint={lowAttendanceCount ? 'Review and intervene' : 'All students on track'} count={lowAttendanceCount} tone="clay" />
              <AttentionRow to="/hod/attendance-corrections" icon={FileClock} label="Corrections this week" hint="Changes to saved attendance" count={correctionsLastWeek} tone="amber" />
            </div>
          </Section>

          <Section title="Shortcuts" hint="Jump straight to a workspace">
            <nav aria-label="Workspace shortcuts" className="-mx-1 grid grid-cols-1 gap-x-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {SHORTCUTS.map(({ to, label, icon: Icon }) => (
                <Link key={to} to={to} className="group flex min-h-11 items-center gap-2.5 rounded-lg px-2 text-[13.5px] font-medium text-ink transition-colors hover:bg-paper-dim hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  <Icon size={16} aria-hidden="true" className="shrink-0 text-slate transition-colors group-hover:text-accent" />
                  <span className="min-w-0 flex-1 truncate">{label}</span>
                  <ArrowRight size={13} aria-hidden="true" className="shrink-0 text-slate/50 opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              ))}
            </nav>
          </Section>

          <Section title="Recent activity" hint="Latest recorded actions across the institution" to="/hod/notifications" linkLabel="Notifications">
            {recentActivity.length === 0 ? <EmptyState title="No activity yet" message="Administrative actions will be listed here." /> : (
              <ol className="ledger">
                {recentActivity.map((activity) => (
                  <li key={activity._id} className="flex items-start gap-3 py-3 first:pt-0">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper-dim font-display text-[11px] font-semibold text-ink-light" aria-hidden="true">{activity.actor?.name?.[0]?.toUpperCase() || 'S'}</span>
                    <div className="min-w-0">
                      <p className="text-[13px] leading-5 text-ink">{activityText(activity)}</p>
                      <p className="mt-0.5 text-[11.5px] text-slate">{formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </aside>
      </div>
    </div>
  );
}
