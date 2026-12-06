import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminStatsApi } from '../../api/adminApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { HeroBanner, KpiGrid } from '../../components/DashboardWidgets';
import {
  IconBook,
  IconClass,
  IconClipboard,
  IconDashboard,
  IconUsers,
} from '../../components/Icons';
import { ErrorState, LoadingState } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminStatsApi();
      setStats(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải thống kê hệ thống.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading) return <LoadingState message="Đang tải thống kê quản trị..." />;
  if (error) return <ErrorState message={error} onRetry={loadStats} />;

  const kpiCards = [
    { label: 'Tổng người dùng', value: stats?.totalUsers ?? 0, icon: <IconUsers /> },
    { label: 'Giáo viên', value: stats?.teacherCount ?? 0, tone: 'violet', icon: <IconUsers /> },
    { label: 'Học sinh', value: stats?.studentCount ?? 0, tone: 'success', icon: <IconUsers /> },
    { label: 'Lớp học', value: stats?.classCount ?? 0, tone: 'cyan', icon: <IconClass /> },
    { label: 'Môn học', value: stats?.subjectCount ?? 0, tone: 'pink', icon: <IconBook /> },
    { label: 'Khóa học', value: stats?.courseCount ?? 0, tone: 'success', icon: <IconDashboard /> },
    {
      label: 'Phân công giảng dạy',
      value: stats?.teachingAssignmentCount ?? 0,
      tone: 'warn',
      icon: <IconClipboard />,
    },
  ];

  return (
    <div className="page-stack">
      <HeroBanner
        variant="admin"
        pillLabel="Quản trị hệ thống LMS THPT"
        title={`Xin chào, ${user?.fullName || 'Quản trị viên'}`}
        subtitle="Theo dõi số liệu người dùng, lớp học, môn học và phân công giảng dạy toàn trường."
        actions={
          <>
            <Link to="/admin/users" className="btn-hero">
              <IconUsers />
              <span>Quản lý người dùng</span>
            </Link>
            <Link to="/admin/subjects" className="btn-hero-ghost">
              <IconBook />
              <span>Môn học & Phân công</span>
            </Link>
          </>
        }
      />

      <KpiGrid items={kpiCards} />

      <section className="card">
        <div className="page-header" style={{ marginBottom: 12 }}>
          <h2>Thao tác nhanh</h2>
        </div>
        <div className="quick-links">
          <Link to="/admin/users" className="btn-primary link-btn">
            <IconUsers />
            <span>Quản lý người dùng</span>
          </Link>
          <Link to="/admin/classes" className="btn-outline link-btn">
            <IconClass />
            <span>Quản lý lớp học & học sinh</span>
          </Link>
          <Link to="/admin/subjects" className="btn-outline link-btn">
            <IconBook />
            <span>Môn học & Phân công giáo viên</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
