import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import LoadingScreen from './components/common/LoadingScreen.jsx';
import AppToaster from './components/common/AppToaster.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import AppErrorBoundary from './components/common/AppErrorBoundary.jsx';
import ErrorPage from './components/common/ErrorPage.jsx';
import { getHomePath } from './components/layout/navigation.js';

// Auth (eager - first thing visitors see)
import LoginPage from './pages/auth/LoginPage.jsx';
import VerifyEmailPage from './pages/auth/VerifyEmailPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import RequestRegistrationPage from './pages/auth/RequestRegistrationPage.jsx';

// Public QR scan page
import ScanQrPage from './pages/student/ScanQrPage.jsx';

// HOD pages (lazy)
const HodDashboardPage         = lazy(() => import('./pages/hod/HodDashboardPage.jsx'));
const AcademicManagementPage   = lazy(() => import('./pages/hod/AcademicManagementPage.jsx'));
const HodStudentsPage          = lazy(() => import('./pages/hod/StudentsPage.jsx'));
const HodFacultyPage           = lazy(() => import('./pages/hod/FacultyPage.jsx'));
const HodTutorsPage            = lazy(() => import('./pages/hod/TutorsPage.jsx'));
const PeriodsPage              = lazy(() => import('./pages/hod/PeriodsPage.jsx'));
const CheckRequestStatusPage  = lazy(() => import('./pages/auth/CheckRequestStatusPage.jsx'));
const PendingRegistrationsPage = lazy(() => import('./pages/hod/PendingRegistrationsPage.jsx'));
const HodReportsPage           = lazy(() => import('./pages/hod/HodReportsPage.jsx'));
const LeaveReviewPage          = lazy(() => import('./pages/shared/LeaveReviewPage.jsx'));
const AssignmentRequestsPage   = lazy(() => import('./pages/shared/AssignmentRequestsPage.jsx'));
const MessagesPage              = lazy(() => import('./pages/shared/MessagesPage.jsx'));

// Faculty pages (lazy)
const FacultyDashboardPage     = lazy(() => import('./pages/faculty/FacultyDashboardPage.jsx'));
const TakeAttendancePage       = lazy(() => import('./pages/faculty/TakeAttendancePage.jsx'));
const AttendanceCorrectionsPage = lazy(() => import('./pages/shared/AttendanceCorrectionsPage.jsx'));
const QrAttendancePage         = lazy(() => import('./pages/faculty/QrAttendancePage.jsx'));
const FacultySubjectsPage      = lazy(() => import('./pages/faculty/FacultySubjectsPage.jsx'));
const FacultyStudentsPage      = lazy(() => import('./pages/faculty/FacultyStudentsPage.jsx'));
const FacultyReportsPage       = lazy(() => import('./pages/faculty/FacultyReportsPage.jsx'));

// Student pages (lazy)
const StudentDashboardPage     = lazy(() => import('./pages/student/StudentDashboardPage.jsx'));
const StudentAttendancePage    = lazy(() => import('./pages/student/StudentAttendancePage.jsx'));
const StudentTimetablePage     = lazy(() => import('./pages/student/StudentTimetablePage.jsx'));
const StudentNotificationsPage = lazy(() => import('./pages/student/StudentNotificationsPage.jsx'));
const StudentLeaveRequestsPage = lazy(() => import('./pages/student/StudentLeaveRequestsPage.jsx'));

// Shared pages (lazy)
const ProfilePage              = lazy(() => import('./pages/shared/ProfilePage.jsx'));
const ChangePasswordPage       = lazy(() => import('./pages/shared/ChangePasswordPage.jsx'));

function RootRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getHomePath(user.role)} replace />;
}

function RouteFallback() {
  return <LoadingScreen />;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <AuthProvider>
      <AppToaster />
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<RootRedirect />} />

          {/* Public auth */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<Navigate to="/request-registration?role=student" replace />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/request-registration" element={<RequestRegistrationPage />} />
          <Route path="/check-request-status" element={<CheckRequestStatusPage />} />
          <Route path="/scan-qr" element={<ScanQrPage />} />

          {/* HOD institution workspace */}
          <Route path="/hod" element={<ProtectedRoute allowedRoles={['super_admin']} basePath="/hod"><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<HodDashboardPage />} />
            <Route path="academics" element={<AcademicManagementPage />} />
            <Route path="students" element={<HodStudentsPage />} />
            <Route path="faculty" element={<HodFacultyPage />} />
            <Route path="tutors" element={<HodTutorsPage />} />
            <Route path="people" element={<Navigate to="/hod/students" replace />} />
            <Route path="periods" element={<PeriodsPage />} />
            <Route path="registrations" element={<PendingRegistrationsPage />} />
            <Route path="reports" element={<HodReportsPage />} />
            <Route path="attendance-corrections" element={<AttendanceCorrectionsPage />} />
            <Route path="notifications" element={<StudentNotificationsPage />} />
            <Route path="leave-requests" element={<LeaveReviewPage mode="hod" />} />
            <Route path="assignment-requests" element={<AssignmentRequestsPage mode="hod" />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="change-password" element={<ChangePasswordPage />} />
          </Route>

          {/* Faculty */}
          <Route path="/faculty" element={<ProtectedRoute allowedRoles={['admin']} basePath="/faculty"><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<FacultyDashboardPage />} />
            <Route path="take-attendance" element={<TakeAttendancePage />} />
            <Route path="attendance-history" element={<AttendanceCorrectionsPage />} />
            <Route path="qr-attendance" element={<QrAttendancePage />} />
            <Route path="subjects" element={<FacultySubjectsPage />} />
            <Route path="students" element={<FacultyStudentsPage />} />
            <Route path="reports" element={<FacultyReportsPage />} />
            <Route path="notifications" element={<StudentNotificationsPage />} />
            <Route path="leave-requests" element={<LeaveReviewPage mode="faculty" />} />
            <Route path="assignment-requests" element={<AssignmentRequestsPage mode="faculty" />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="change-password" element={<ChangePasswordPage />} />
          </Route>

          {/* Student */}
          <Route path="/student" element={<ProtectedRoute allowedRoles={['user']} basePath="/student"><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<StudentDashboardPage />} />
            <Route path="attendance" element={<StudentAttendancePage />} />
            <Route path="timetable" element={<StudentTimetablePage />} />
            <Route path="scan-qr" element={<ScanQrPage />} />
            <Route path="notifications" element={<StudentNotificationsPage />} />
            <Route path="leave-requests" element={<StudentLeaveRequestsPage />} />
            <Route path="messages" element={<MessagesPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="change-password" element={<ChangePasswordPage />} />
          </Route>

          <Route path="*" element={<ErrorPage kind="not-found" title="Page not found" message="The page you requested does not exist or may have moved." />} />
        </Routes>
        </Suspense>
        </AuthProvider>
      </ThemeProvider>
      </MotionConfig>
    </AppErrorBoundary>
  );
}
