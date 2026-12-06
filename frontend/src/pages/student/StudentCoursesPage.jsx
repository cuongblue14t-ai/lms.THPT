import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import { getCoursesApi } from '../../api/teacherApi';
import { HeroBanner } from '../../components/DashboardWidgets';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';

export default function StudentCoursesPage() {
  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      const res = await getCoursesApi(params);
      setCourses(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải danh sách khóa học.'));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  return (
    <div className="page-stack">
      <HeroBanner
        variant="student"
        pillLabel="Danh mục học tập"
        title="Khóa học của tôi"
        subtitle="Truy cập bài giảng, học liệu, bài tập và bài kiểm tra theo các môn học trong lớp của bạn."
      />

      <section className="card">
        <div className="filter-bar">
          <input
            type="search"
            placeholder="Tìm khóa học..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={loadCourses} />}
        {!loading && !error && courses.length === 0 && <EmptyState message="Chưa có dữ liệu" />}

        {!loading && !error && courses.length > 0 && (
          <>
            <div className="course-grid">
              {courses.map((course) => (
                <article key={course.id} className="card card-interactive course-card">
                  <div>
                    <span className="badge badge-primary">
                      Lớp {course.class?.name} · {course.subject?.name}
                    </span>
                    <h3>{course.title}</h3>
                    <p className="text-muted" style={{ margin: '0 0 10px', fontSize: 13 }}>
                      Giáo viên: {course.teacher?.fullName}
                    </p>
                    <div className="quick-links">
                      <span className="badge badge-violet">
                        {course._count?.lessons ?? 0} bài giảng
                      </span>
                      <span className="badge badge-success">
                        {course._count?.materials ?? 0} tài liệu
                      </span>
                      <span className="badge badge-warning">
                        {course._count?.assignments ?? 0} bài tập
                      </span>
                      <span className="badge badge-pink">
                        {course._count?.quizzes ?? 0} kiểm tra
                      </span>
                    </div>
                  </div>
                  <Link to={`/student/courses/${course.id}`} className="btn-primary link-btn">
                    Vào học ngay
                  </Link>
                </article>
              ))}
            </div>
            <Pagination meta={meta} onPageChange={setPage} />
          </>
        )}
      </section>
    </div>
  );
}
