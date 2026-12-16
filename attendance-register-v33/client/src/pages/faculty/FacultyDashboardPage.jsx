import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { ArrowRight, BookOpen, CalendarCheck2, CheckCircle2, ClipboardCheck, History, QrCode, UsersRound } from 'lucide-react';
import { dashboardApi } from '../../api/misc.js';
import { attendanceApi } from '../../api/attendance.js';
import { useAuth } from '../../context/AuthContext.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import Agenda from '../../components/dashboard/Agenda.jsx';
import DashHero from '../../components/dashboard/DashHero.jsx';
import Section from '../../components/dashboard/Section.jsx';
import { DashError, DashSkeleton } from '../../components/dashboard/DashStates.jsx';
import { firstNameOf, greetingFor, periodPhase } from '../../utils/greeting.js';

const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

function ShortcutLink({ to, label, icon: Icon }) {
  return (
    <Link to={to} className="group flex items-center gap-3 py-3 first:pt-0 last:pb-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper-dim text-ink-light transition-colors group-hover:bg-accent-light group-hover:text-accent"><Icon size={16} aria-hidden="true" /></span>
      <span className="flex-1 text-sm font-semibold text-ink group-hover:text-accent">{label}</span>
      <ArrowRight size={14} aria-hidden="true" className="text-slate/60 transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
    </Link>
  );
}

export default function FacultyDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [pending, setPending] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const loadDashboard = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    const [dashboardResult, pendingResult] = await Promise.allSettled([dashboardApi.faculty(), attendanceApi.pending()]);
    if (dashboardResult.status === 'fulfilled') setData(dashboardResult.value.data?.data || {});
    if (pendingResult.status === 'fulfilled') setPending(pendingResult.value.data?.data?.pending || []);
    if (dashboardResult.status === 'rejected') setLoadError('Your teaching overview could not be loaded.');
    setIsLoading(false);
  }, []);

  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  const { assignedSubjectsCount = 0, subjects = [], todayMarkedCount = 0, recentAttendance = [], todaySchedule = [], recentCorrections = [], correctionsLastWeek = 0 } = data || {};

  const agendaItems = useMemo(() => todaySchedule.map((period) => {
    const phase = periodPhase(period.startTime, period.endTime);
    const state = period.attendanceTaken ? 'done' : phase === 'done' ? 'missed' : phase;
    return {
      key: `${period.subjectId}-${period.periodOrder}`,
      start: period.startTime,
      end: period.endTime,
      state,
      title: period.subjectName,
      meta: `${period.className} · ${period.periodName}`,
      trailing: period.attendanceTaken ? (
        <Badge variant="present">Taken</Badge>
      ) : (
        <>
          <Badge variant={state === 'missed' ? 'absent' : 'late'}>{state === 'missed' ? 'Missed' : 'Not taken'}</Badge>
          <Link to={`/faculty/take-attendance?subjectId=${period.subjectId}&periodOrder=${period.periodOrder}`}><Button size="sm" variant={state === 'now' ? 'primary' : 'outline'}>Take attendance</Button></Link>
        </>
      ),
    };
  }), [todaySchedule]);

  if (isLoading) return <DashSkeleton label="Loading teaching overview" />;
  if (loadError || !data) return <DashError message={loadError} onRetry={loadDashboard} />;

  const takenCount = todaySchedule.filter((period) => period.attendanceTaken).length;
  const outstanding = todaySchedule.length - takenCount;
  const lead = todaySchedule.length === 0
    ? (pending.length ? `${plural(pending.length, 'earlier session')} still need attendance.` : 'No classes are scheduled for you today.')
    : `${plural(todaySchedule.length, 'period')} today${outstanding > 0 ? `, ${outstanding} still awaiting attendance` : ', attendance is complete'}.`;

  return (
    <div className="space-y-6 lg:space-y-7">
      <DashHero
        eyebrow={format(new Date(), 'EEEE, d MMMM yyyy')}
        title={`${greetingFor()}, ${firstNameOf(user?.name)}`}
        lead={lead}
        actions={[
          { to: '/faculty/take-attendance', label: 'Take attendance', icon: ClipboardCheck, solid: true },
          { to: '/faculty/qr-attendance', label: 'Start QR session', icon: QrCode },
          { to: '/faculty/attendance-history', label: 'Attendance history', icon: History },
        ]}
        figures={[
          { label: 'Periods today', value: todaySchedule.length, hint: todaySchedule.length ? `${takenCount} taken` : undefined },
          { label: 'Records marked today', value: todayMarkedCount },
          { label: 'Assigned subjects', value: assignedSubjectsCount },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-7">
        <div className="min-w-0 space-y-6 lg:space-y-7">
          <Section title="Today's timetable" hint={todaySchedule.length ? `${takenCount} of ${todaySchedule.length} periods have attendance` : undefined} to="/faculty/attendance-history" linkLabel="Attendance history">
            {agendaItems.length === 0 ? (
              <EmptyState icon={CalendarCheck2} title="No classes scheduled today" message="Periods assigned to you in the class timetables appear here." />
            ) : <Agenda items={agendaItems} />}
          </Section>

          <Section title="Needs attendance" hint="Sessions that have run but have no saved attendance">
            {pending.length === 0 ? (
              <EmptyState icon={CheckCircle2} title="Nothing waiting" message="Every session returned by the server has attendance saved." />
            ) : (
              <div className="ledger">
                {pending.map((item) => (
                  <div key={`${item.subjectId}-${item.periodOrder}`} className="flex flex-col gap-3 py-3.5 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{item.subjectName}</p><p className="mt-0.5 truncate text-xs text-slate">{item.className} · {item.periodName}</p></div>
                    <Link to={`/faculty/take-attendance?subjectId=${item.subjectId}&periodOrder=${item.periodOrder}`}><Button size="sm">Mark now</Button></Link>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Latest attendance activity" hint="Records you saved most recently" to="/faculty/reports" linkLabel="Reports">
            {recentAttendance.length === 0 ? (
              <EmptyState icon={CalendarCheck2} title="No attendance saved yet" message="Records you mark will appear here." />
            ) : (
              <div className="ledger">
                {recentAttendance.slice(0, 6).map((record) => (
                  <div key={record._id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{record.student?.name || 'Student'}</p><p className="truncate text-xs text-slate">{record.subject?.name || 'Subject'} · {record.periodName || 'Session'}</p></div>
                    <Badge variant={record.status}>{record.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Section>
        </div>

        <aside className="min-w-0 space-y-6 lg:space-y-7" aria-label="Subjects, corrections and shortcuts">
          <Section title="My subjects" hint={subjects.length ? plural(subjects.length, 'assigned subject') : undefined} to="/faculty/subjects" linkLabel="Open">
            {subjects.length === 0 ? (
              <EmptyState icon={BookOpen} title="No subjects assigned" message="Subjects assigned by your HOD appear here." />
            ) : (
              <div className="ledger">
                {subjects.map((subject) => (
                  <div key={subject._id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{subject.name}</p><p className="mt-0.5 truncate font-mono text-[11.5px] text-slate">{subject.code} · {subject.class?.name || 'Class not set'}</p></div>
                    <Link to={`/faculty/take-attendance?subjectId=${subject._id}`} className="shrink-0 text-[13px] font-semibold text-accent underline-offset-4 hover:underline">Mark</Link>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Recent corrections" hint={correctionsLastWeek ? `${plural(correctionsLastWeek, 'correction')} in the last 7 days` : 'Changes you made to saved attendance'} to="/faculty/attendance-history" linkLabel="Correct attendance">
            {recentCorrections.length === 0 ? (
              <EmptyState icon={History} title="No corrections yet" message="When you fix a past status it is listed here." />
            ) : (
              <div className="ledger">
                {recentCorrections.map((row) => (
                  <div key={row._id} className="flex items-center justify-between gap-3 py-3 first:pt-0">
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-ink">{row.student?.name || 'Student'}</p><p className="truncate text-xs text-slate">{row.subject?.name || 'Subject'} · {format(new Date(row.date), 'd MMM')}</p></div>
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs">{row.previousStatus ? <Badge variant={row.previousStatus}>{row.previousStatus}</Badge> : <span className="text-slate">new</span>}<span aria-label="changed to" className="text-slate">→</span><Badge variant={row.newStatus}>{row.newStatus}</Badge></span>
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Shortcuts">
            <div className="ledger">
              <ShortcutLink to="/faculty/students" label="Assigned students" icon={UsersRound} />
              <ShortcutLink to="/faculty/reports" label="Attendance reports" icon={CalendarCheck2} />
              <ShortcutLink to="/faculty/messages" label="Messages" icon={BookOpen} />
            </div>
          </Section>
        </aside>
      </div>
    </div>
  );
}
