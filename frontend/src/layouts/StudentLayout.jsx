import DashboardShell from '../components/DashboardShell';
import {
  IconBook,
  IconChart,
  IconDashboard,
  IconProfile,
  IconSparkles,
} from '../components/Icons';

const STUDENT_MENU = [
  { to: '/student', label: 'Tổng quan Học sinh', end: true, icon: <IconDashboard /> },
  { to: '/student/courses', label: 'Khóa học của tôi', icon: <IconBook /> },
  { to: '/student/progress', label: 'Tiến độ & Điểm số', icon: <IconChart /> },
  { to: '/student/chat', label: 'Trợ lý AI học tập', icon: <IconSparkles /> },
  { to: '/student/profile', label: 'Hồ sơ & Đổi mật khẩu', icon: <IconProfile /> },
];

export default function StudentLayout() {
  return (
    <DashboardShell
      title="Phân hệ Học sinh"
      menuItems={STUDENT_MENU}
      profilePath="/student/profile"
      roleNote="Học bài trực tuyến, làm bài tập, kiểm tra và hỏi đáp cùng Trợ lý AI."
    />
  );
}
