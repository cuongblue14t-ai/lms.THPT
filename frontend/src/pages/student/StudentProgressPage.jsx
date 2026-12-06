import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import { getStudentCoursesProgressApi } from '../../api/studentApi';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';

function clampPercent(value) {
  const num = Number(value) || 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export default function StudentProgressPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadProgress = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getStudentCoursesProgressApi({ page, limit: 10 });
      setItems(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải tiến độ học tập.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadProgress();
  }, [loadProgress]);

  return (
    <div className="page-stack">
      <div className="page-header">
        <h1>Tiến độ & Điểm số học tập</h1>
      </div>

      <section className="card">
        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={loadProgress} />}
        {!loading && !error && items.length === 0 && <EmptyState message="Chưa có dữ liệu" />}

        {!loading && !error && items.length > 0 && (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Khóa học</th>
                    <th>Lớp / Môn</th>
                    <th>Giáo viên</th>
                    <th>Hoàn thành</th>
                    <th>Bài tập đã nộp</th>
                    <th>ĐTB Bài tập</th>
                    <th>Trắc nghiệm</th>
                    <th>ĐTB Trắc nghiệm</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const percent = clampPercent(item.completionPercent);
                    return (
                      <tr key={item.courseId}>
                        <td>{item.title}</td>
                        <td>
                          {item.className} · {item.subjectName}
                        </td>
                        <td>{item.teacherName}</td>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div className="progress-track" aria-hidden="true">
                              <div
                                className="progress-fill"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            <span className="badge badge-primary">{percent}%</span>
                          </div>
                        </td>
                        <td>
                          {item.submittedAssignments} / {item.totalAssignments}
                        </td>
                        <td>{item.averageAssignmentScore ?? '—'}</td>
                        <td>
                          {item.completedQuizzes} / {item.totalQuizzes}
                        </td>
                        <td>{item.averageQuizScore ?? '—'}</td>
                        <td>
                          <Link
                            to={`/student/courses/${item.courseId}`}
                            className="btn-outline link-btn"
                          >
                            Vào học
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
