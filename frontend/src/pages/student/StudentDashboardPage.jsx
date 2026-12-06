import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import { getStudentDashboardApi } from '../../api/studentApi';
import { HeroBanner, KpiGrid } from '../../components/DashboardWidgets';
import {
  IconBook,
  IconChart,
  IconClipboard,
  IconSparkles,
} from '../../components/Icons';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useAuth } from '../../context/AuthContext';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getStudentDashboardApi();
      setDashboard(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải bảng điều khiển học sinh.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingState message="Đang tải bảng điều khiển học tập..." />;
  if (error) return <ErrorState message={error} onRetry={loadDashboard} />;

  const stats = dashboard?.stats || {};
  const courses = dashboard?.enrolledCourses || [];
  const pendingAssignments = dashboard?.pendingAssignments || [];
  const recentSubmissions = dashboard?.recentSubmissions || [];
  const recentQuizAttempts = dashboard?.recentQuizAttempts || [];

  const kpiCards = [
    { label: 'Khóa học đang học', value: stats.enrolledCourseCount ?? 0, tone: 'cyan', icon: <IconBook /> },
    {
      label: 'Bài tập cần làm',
      value: stats.pendingAssignmentsCount ?? 0,
      tone: 'warn',
      icon: <IconClipboard />,
    },
    {
      label: 'Bài tập đã chấm',
      value: stats.gradedAssignmentsCount ?? 0,
      tone: 'success',
      icon: <IconChart />,
    },
    {
      label: 'Kiểm tra đã hoàn thành',
      value: stats.completedQuizzesCount ?? 0,
      tone: 'pink',
      icon: <IconSparkles />,
    },
  ];

  return (
    <div className="page-stack">
      <HeroBanner
        variant="student"
        pillLabel="Không gian Học sinh"
        title={`Chúc học tốt, ${user?.fullName || 'Học sinh'}`}
        subtitle="Theo dõi hạn nộp bài tập, kết quả kiểm tra và ôn tập cùng Trợ lý AI học tập."
        actions={
          <>
            <Link to="/student/courses" className="btn-hero">
              <IconBook />
              <span>Khóa học của tôi</span>
            </Link>
            <Link to="/student/progress" className="btn-hero-ghost">
              <IconChart />
              <span>Theo dõi tiến độ</span>
            </Link>
            <Link to="/student/chat" className="btn-hero-ghost">
              <IconSparkles />
              <span>Hỏi Trợ lý AI</span>
            </Link>
          </>
        }
      />

      <KpiGrid items={kpiCards} />

      <section className="card">
        <div className="page-header" style={{ marginBottom: 14 }}>
          <h2>Bài tập sắp đến hạn cần làm</h2>
          <span className="badge badge-warning">{pendingAssignments.length} bài cần làm</span>
        </div>
        {pendingAssignments.length === 0 ? (
          <EmptyState message="Không có bài tập nào đang chờ nộp." />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Bài tập</th>
                  <th>Khóa học</th>
                  <th>Hạn nộp</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {pendingAssignments.map((item) => (
                  <tr key={item.id}>
                    <td>{item.title}</td>
                    <td>{item.course?.title}</td>
                    <td>{new Date(item.dueDate).toLocaleString('vi-VN')}</td>
                    <td>
                      <Link
                        to={`/student/courses/${item.course?.id}`}
                        className="btn-primary link-btn"
                      >
                        Làm bài ngay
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
          <h2>Kết quả gần đây</h2>
        </div>
        {recentSubmissions.length === 0 && recentQuizAttempts.length === 0 ? (
          <EmptyState message="Chưa có kết quả điểm nào được ghi nhận." />
        ) : (
          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Loại</th>
                  <th>Tiêu đề</th>
                  <th>Điểm số</th>
                </tr>
              </thead>
              <tbody>
                {recentSubmissions.map((sub) => (
                  <tr key={sub.id}>
                    <td><span className="badge badge-primary">Bài tập</span></td>
                    <td>{sub.assignment?.title}</td>
                    <td>
                      <span className="badge badge-success">
                        {sub.score} / {sub.assignment?.maxScore}
                      </span>
                    </td>
                  </tr>
                ))}
                {recentQuizAttempts.map((att) => (
                  <tr key={att.id}>
                    <td><span className="badge badge-warning">Trắc nghiệm</span></td>
                    <td>{att.quiz?.title}</td>
                    <td>
                      <span className="badge badge-success">
                        {att.score} / {att.quiz?.maxScore}
                      </span>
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
          <h2>Khóa học đang học</h2>
          <Link to="/student/courses" className="btn-outline link-btn">
            Xem tất cả
          </Link>
        </div>
        {courses.length === 0 ? (
          <EmptyState message="Bạn chưa được xếp vào lớp có khóa học mở." />
        ) : (
          <div className="course-grid">
            {courses.map((course) => (
              <div key={course.id} className="card card-interactive course-card">
                <div>
                  <span className="badge badge-primary">
                    Lớp {course.class?.name} · {course.subject?.name}
                  </span>
                  <h3>{course.title}</h3>
                  <p className="text-muted" style={{ margin: 0, fontSize: 13 }}>
                    Giáo viên: {course.teacher?.fullName}
                  </p>
                </div>
                <Link to={`/student/courses/${course.id}`} className="btn-primary link-btn">
                  Vào học ngay
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
