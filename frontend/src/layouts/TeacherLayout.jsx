import DashboardShell from '../components/DashboardShell';
import { IconBook, IconDashboard, IconProfile } from '../components/Icons';

const TEACHER_MENU = [
  { to: '/teacher', label: 'Tổng quan Giáo viên', end: true, icon: <IconDashboard /> },
  { to: '/teacher/courses', label: 'Khóa học của tôi', icon: <IconBook /> },
  { to: '/teacher/profile', label: 'Hồ sơ & Đổi mật khẩu', icon: <IconProfile /> },
];

export default function TeacherLayout() {
  return (
    <DashboardShell
      title="Phân hệ Giáo viên"
      menuItems={TEACHER_MENU}
      profilePath="/teacher/profile"
      roleNote="Xây dựng bài giảng, bài tập, kiểm tra trắc nghiệm và chấm điểm."
    />
  );
}
