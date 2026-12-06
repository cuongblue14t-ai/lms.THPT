import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { extractErrorMessage, fetchAllPages } from '../../api/axiosClient';
import {
  createCourseApi,
  deleteCourseApi,
  getCoursesApi,
  getMyTeachingAssignmentsApi,
  updateCourseApi,
} from '../../api/teacherApi';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';

const INITIAL_FORM = {
  title: '',
  description: '',
  assignmentKey: '',
  isPublished: true,
};

export default function TeacherCoursesPage() {
  const { showSuccess, showError } = useToast();

  const [courses, setCourses] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [myAssignments, setMyAssignments] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editingCourse, setEditingCourse] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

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

  useEffect(() => {
    fetchAllPages(getMyTeachingAssignmentsApi)
      .then((items) => setMyAssignments(items))
      .catch(() => setMyAssignments([]));
  }, []);

  function openCreateForm() {
    setEditingCourse(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setShowForm(true);
  }

  function openEditForm(course) {
    setEditingCourse(course);
    setForm({
      title: course.title,
      description: course.description || '',
      assignmentKey: `${course.classId}:${course.subjectId}`,
      isPublished: course.isPublished,
    });
    setFormErrors({});
    setShowForm(true);
  }

  function validateForm() {
    const next = {};
    if (form.title.trim().length < 3) {
      next.title = 'Tên khóa học tối thiểu 3 ký tự.';
    }
    if (!editingCourse && !form.assignmentKey) {
      next.assignmentKey = 'Vui lòng chọn lớp và môn được phân công.';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      if (editingCourse) {
        await updateCourseApi(editingCourse.id, {
          title: form.title.trim(),
          description: form.description.trim(),
          isPublished: form.isPublished,
        });
        showSuccess('Cập nhật khóa học thành công.');
      } else {
        const [classId, subjectId] = form.assignmentKey.split(':');
        await createCourseApi({
          title: form.title.trim(),
          description: form.description.trim(),
          classId,
          subjectId,
          isPublished: form.isPublished,
        });
        showSuccess('Tạo khóa học mới thành công.');
      }
      setShowForm(false);
      loadCourses();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể lưu khóa học.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteCourse(course) {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa khóa học "${course.title}"?\nMọi bài giảng, tài liệu, bài tập và bài kiểm tra trong khóa học này sẽ bị xóa.`,
      )
    ) {
      return;
    }
    try {
      await deleteCourseApi(course.id);
      if (editingCourse?.id === course.id) {
        setShowForm(false);
        setEditingCourse(null);
      }
      showSuccess('Đã xóa khóa học.');
      loadCourses();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa khóa học.'));
    }
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <h1>Khóa học của tôi</h1>
        <button type="button" className="btn-primary" onClick={openCreateForm}>
          + Tạo khóa học mới
        </button>
      </div>

      {showForm && (
        <section className="card">
          <h2>{editingCourse ? 'Cập nhật khóa học' : 'Tạo khóa học mới'}</h2>
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="c-title">Tên khóa học</label>
                <input
                  id="c-title"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="Ví dụ: Toán 10 - Đại số"
                  className={formErrors.title ? 'input-error' : ''}
                />
                {formErrors.title && <p className="field-error">{formErrors.title}</p>}
              </div>

              {!editingCourse && (
                <div className="form-group">
                  <label htmlFor="c-assign">Lớp & Môn được phân công</label>
                  <select
                    id="c-assign"
                    value={form.assignmentKey}
                    onChange={(e) => setForm((p) => ({ ...p, assignmentKey: e.target.value }))}
                    className={formErrors.assignmentKey ? 'input-error' : ''}
                  >
                    <option value="">-- Chọn phân công --</option>
                    {myAssignments.map((a) => (
                      <option key={a.id} value={`${a.classId}:${a.subjectId}`}>
                        {a.class?.name} - {a.subject?.name} ({a.academicYear})
                      </option>
                    ))}
                  </select>
                  {formErrors.assignmentKey && (
                    <p className="field-error">{formErrors.assignmentKey}</p>
                  )}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="c-status">Hiển thị cho học sinh</label>
                <select
                  id="c-status"
                  value={String(form.isPublished)}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isPublished: e.target.value === 'true' }))
                  }
                >
                  <option value="true">Công khai cho lớp</option>
                  <option value="false">Tạm ẩn</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="c-desc">Mô tả khóa học</label>
              <textarea
                id="c-desc"
                rows={3}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Đang lưu...' : editingCourse ? 'Lưu thay đổi' : 'Tạo khóa học'}
              </button>
              <button type="button" className="btn-outline" onClick={() => setShowForm(false)}>
                Hủy
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="card">
        <div className="filter-bar">
          <input
            type="search"
            placeholder="Tìm theo tên khóa học..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={loadCourses} />}
        {!loading && !error && courses.length === 0 && (
          <EmptyState
            message="Chưa có dữ liệu"
            actionLabel="Tạo khóa học đầu tiên"
            onAction={openCreateForm}
          />
        )}

        {!loading && !error && courses.length > 0 && (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tên khóa học</th>
                    <th>Lớp</th>
                    <th>Môn học</th>
                    <th>Bài giảng / Tài liệu / Bài tập</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((course) => (
                    <tr key={course.id}>
                      <td>{course.title}</td>
                      <td>{course.class?.name}</td>
                      <td>{course.subject?.name}</td>
                      <td>
                        {course._count?.lessons ?? 0} / {course._count?.materials ?? 0} /{' '}
                        {course._count?.assignments ?? 0}
                      </td>
                      <td>
                        <span
                          className={`badge ${course.isPublished ? 'badge-success' : 'badge-warning'}`}
                        >
                          {course.isPublished ? 'Đang mở' : 'Đang ẩn'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <Link
                            to={`/teacher/courses/${course.id}`}
                            className="btn-primary link-btn"
                          >
                            Nội dung & Bài tập
                          </Link>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => openEditForm(course)}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-danger-outline"
                            onClick={() => handleDeleteCourse(course)}
                          >
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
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
