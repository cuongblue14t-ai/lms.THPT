import { Link, Outlet } from 'react-router-dom';
import { getDashboardPathByRole, useAuth } from '../context/AuthContext';

export default function RoleRoute({ allowedRoles }) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    const homePath = getDashboardPathByRole(user?.role);
    return (
      <main className="auth-page">
        <div className="card auth-card">
          <h2>403 – Không có quyền truy cập</h2>
          <p className="text-muted">
            Tài khoản hiện tại không được phép truy cập khu vực này.
          </p>
          <Link to={homePath} className="btn-primary" style={{ display: 'inline-block', textDecoration: 'none' }}>
            Quay về trang chủ của bạn
          </Link>
        </div>
      </main>
    );
  }

  return <Outlet />;
}
