import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import { getTeacherDashboardApi } from '../../api/teacherApi';
import { HeroBanner, KpiGrid } from '../../components/DashboardWidgets';
import { IconBook, IconClipboard, IconDashboard } from '../../components/Icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';

export default function TeacherDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getTeacherDashboardApi();
      setDashboard(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải thống kê giảng dạy.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState message="Đang tải bảng điều khiển giáo viên..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const stats = dashboard?.stats || {};
  const pendingSubmissions = dashboard?.pendingSubmissions || [];
  const recentCourses = dashboard?.recentCourses || [];

  const kpiCards = [
    { label: 'Khóa học đang dạy', value: stats.courseCount ?? 0, tone: 'cyan', icon: <IconBook /> },
    {
      label: 'Tổng số bài giảng',
      value: stats.lessonCount ?? 0,
      tone: 'violet',
      icon: <IconDashboard />,
    },
    {
      label: 'Tổng số bài tập',
      value: stats.assignmentCount ?? 0,
      tone: 'success',
      icon: <IconClipboard />,
    },
    {
      label: 'Bài nộp chờ chấm',
      value: stats.pendingGradingCount ?? 0,
      tone: 'pink',
      icon: <IconClipboard />,
    },
  ];

  return (
    <div className="page-stack">
      <HeroBanner
        variant="teacher"
        pillLabel="Không gian Giáo viên"
        title={`Xin chào, ${user?.fullName || 'Giáo viên'}`}
        subtitle="Quản lý bài giảng, bài tập, đề kiểm tra trắc nghiệm và chấm bài nộp học sinh."
        actions={
          <Link to="/teacher/courses" className="btn-hero">
            <IconBook />
            <span>Quản lý khóa học</span>
          </Link>
        }
      />

      <KpiGrid items={kpiCards} />

      <section className="card">
        <div className="page-header" style={{ marginBottom: 14 }}>
          <h2>Bài nộp cần chấm gần đây</h2>
          <span className="badge badge-warning">{pendingSubmissions.length} bài chờ chấm</span>
        </div>
        {pendingSubmissions.length === 0 ? (
          <EmptyState message="Không có bài nộp nào đang chờ chấm." />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Học sinh</th>
                  <th>Bài tập</th>
                  <th>Khóa học</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {pendingSubmissions.map((sub) => (
                  <tr key={sub.id}>
                    <td>{sub.student?.fullName}</td>
                    <td>{sub.assignment?.title}</td>
                    <td>{sub.assignment?.course?.title}</td>
                    <td>
                      <Link
                        to={`/teacher/courses/${sub.assignment?.course?.id}`}
                        className="btn-outline link-btn"
                      >
                        Mở khóa học
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <div className="page-header" style={{ marginBottom: 14 }}>
          <h2>Khóa học gần đây</h2>
          <Link to="/teacher/courses" className="btn-outline link-btn">
            Xem tất cả
          </Link>
        </div>
        {recentCourses.length === 0 ? (
          <EmptyState message="Bạn chưa có khóa học nào." />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên khóa học</th>
                  <th>Lớp</th>
                  <th>Môn</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {recentCourses.map((course) => (
                  <tr key={course.id}>
                    <td>{course.title}</td>
                    <td>
                      <span className="badge badge-primary">{course.class?.name}</span>
                    </td>
                    <td>{course.subject?.name}</td>
                    <td>
                      <Link to={`/teacher/courses/${course.id}`} className="btn-primary link-btn">
                        Quản lý nội dung
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
