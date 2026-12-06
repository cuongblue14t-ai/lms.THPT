import DashboardShell from '../components/DashboardShell';
import {
  IconBook,
  IconClass,
  IconDashboard,
  IconProfile,
  IconUsers,
} from '../components/Icons';

const ADMIN_MENU = [
  { to: '/admin', label: 'Tổng quan Admin', end: true, icon: <IconDashboard /> },
  { to: '/admin/users', label: 'Quản lý người dùng', icon: <IconUsers /> },
  { to: '/admin/classes', label: 'Quản lý lớp học', icon: <IconClass /> },
  { to: '/admin/subjects', label: 'Môn học & Phân công', icon: <IconBook /> },
  { to: '/admin/profile', label: 'Hồ sơ & Đổi mật khẩu', icon: <IconProfile /> },
];

export default function AdminLayout() {
  return (
    <DashboardShell
      title="Phân hệ Quản trị"
      menuItems={ADMIN_MENU}
      profilePath="/admin/profile"
      roleNote="Quản trị tài khoản, lớp học, môn học và phân công giảng dạy."
    />
  );
}
