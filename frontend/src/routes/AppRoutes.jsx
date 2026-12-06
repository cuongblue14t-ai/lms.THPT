import { Navigate, Route, Routes } from 'react-router-dom';
import { getDashboardPathByRole, useAuth } from '../context/AuthContext';
import AdminLayout from '../layouts/AdminLayout';
import TeacherLayout from '../layouts/TeacherLayout';
import StudentLayout from '../layouts/StudentLayout';
import HealthCheckPage from '../pages/HealthCheckPage';
import LoginPage from '../pages/auth/LoginPage';
import RegisterPage from '../pages/auth/RegisterPage';
import ProfilePage from '../pages/shared/ProfilePage';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage';
import UsersPage from '../pages/admin/UsersPage';
import ClassesPage from '../pages/admin/ClassesPage';
import SubjectsTeachingPage from '../pages/admin/SubjectsTeachingPage';
import TeacherDashboardPage from '../pages/teacher/TeacherDashboardPage';
import TeacherCoursesPage from '../pages/teacher/TeacherCoursesPage';
import TeacherCourseDetailPage from '../pages/teacher/TeacherCourseDetailPage';
import StudentDashboardPage from '../pages/student/StudentDashboardPage';
import StudentCoursesPage from '../pages/student/StudentCoursesPage';
import StudentCourseDetailPage from '../pages/student/StudentCourseDetailPage';
import StudentQuizPage from '../pages/student/StudentQuizPage';
import StudentProgressPage from '../pages/student/StudentProgressPage';
import StudentChatPage from '../pages/student/StudentChatPage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

function HomeRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) {
    return (
      <main className="auth-page">
        <div className="card">
          <p className="badge badge-warning">Đang tải...</p>
        </div>
      </main>
    );
  }
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getDashboardPathByRole(user.role)} replace />;
}

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/health" element={<HealthCheckPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<RoleRoute allowedRoles={['ADMIN']} />}>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="users" element={<UsersPage />} />
            <Route path="classes" element={<ClassesPage />} />
            <Route path="subjects" element={<SubjectsTeachingPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={['TEACHER']} />}>
          <Route path="/teacher" element={<TeacherLayout />}>
            <Route index element={<TeacherDashboardPage />} />
            <Route path="courses" element={<TeacherCoursesPage />} />
            <Route path="courses/:courseId" element={<TeacherCourseDetailPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>

        <Route element={<RoleRoute allowedRoles={['STUDENT']} />}>
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<StudentDashboardPage />} />
            <Route path="courses" element={<StudentCoursesPage />} />
            <Route path="courses/:courseId" element={<StudentCourseDetailPage />} />
            <Route path="quizzes/:quizId" element={<StudentQuizPage />} />
            <Route path="progress" element={<StudentProgressPage />} />
            <Route path="chat" element={<StudentChatPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
