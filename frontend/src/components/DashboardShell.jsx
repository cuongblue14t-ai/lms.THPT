import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { getRoleDisplayName, useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import AmbientBackground from './AmbientBackground';
import { IconLogout, IconMenu } from './Icons';

function getInitials(fullName) {
  if (!fullName) return 'LM';
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function DashboardShell({ title, menuItems, profilePath, roleNote }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const { showSuccess } = useToast();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    showSuccess('Đã đăng xuất khỏi hệ thống.');
    navigate('/login', { replace: true });
  }

  return (
    <div className="shell-wrapper">
      <AmbientBackground variant="app" />

      <header className="shell-header">
        <div className="shell-header-left">
          <button
            type="button"
            className="hamburger-btn"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Mở hoặc đóng thanh điều hướng"
          >
            <IconMenu />
          </button>
          <span className="shell-brand">
            <span className="shell-brand-badge">LMS</span>
            <span>LMS THPT · {title}</span>
          </span>
        </div>

        <div className="shell-header-right">
          <Link to={profilePath} className="header-user-link">
            <span className="user-avatar-circle">{getInitials(user?.fullName)}</span>
            <span className="header-user-name">{user?.fullName}</span>
            <span className="badge badge-primary">{getRoleDisplayName(user?.role)}</span>
          </Link>
          <button type="button" className="btn-outline" onClick={handleLogout}>
            <IconLogout />
            <span>Đăng xuất</span>
          </button>
        </div>
      </header>

      <div className="shell-body">
        <aside className={`shell-sidebar ${sidebarOpen ? 'is-open' : ''}`}>
          <div>
            <div className="sidebar-section-label">Điều hướng</div>
            <nav className="sidebar-nav" aria-label="Điều hướng chính">
              {menuItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}
                  onClick={() => setSidebarOpen(false)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="sidebar-note-card">
            <strong>{title}</strong>
            <span>{roleNote || 'Hệ thống Quản lý Học tập Trực tuyến THPT'}</span>
          </div>
        </aside>

        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        <main className="shell-main">
          <Outlet />
        </main>
      </div>

      <footer className="shell-footer">
        Hệ thống Quản lý Học tập Trực tuyến (LMS THPT) — Đồ án tốt nghiệp CNTT K22L
      </footer>
    </div>
  );
}
