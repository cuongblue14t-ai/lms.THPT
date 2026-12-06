import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createClassApi,
  deleteClassApi,
  enrollStudentApi,
  getClassesApi,
  getClassStudentsApi,
  getUsersApi,
  removeStudentApi,
  updateClassApi,
} from '../../api/adminApi';
import { extractErrorMessage, fetchAllPages } from '../../api/axiosClient';
import { HeroBanner } from '../../components/DashboardWidgets';
import { IconClass, IconPlus, IconUsers } from '../../components/Icons';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';
import { getGradeBadgeClass, getInitials } from '../../utils/display';

const INITIAL_CLASS_FORM = {
  name: '',
  grade: 10,
  academicYear: '2026-2027',
  description: '',
};

const GRADE_FILTER_CHIPS = [
  { value: '', label: 'Tất cả khối' },
  { value: '10', label: 'Khối 10' },
  { value: '11', label: 'Khối 11' },
  { value: '12', label: 'Khối 12' },
];

function sortStudentsByCode(students) {
  return [...students].sort((a, b) => {
    const codeA = a.studentProfile?.studentCode || a.fullName || '';
    const codeB = b.studentProfile?.studentCode || b.fullName || '';
    return codeA.localeCompare(codeB, 'vi', { numeric: true, sensitivity: 'base' });
  });
}

export default function ClassesPage() {
  const { showSuccess, showError } = useToast();

  const [classes, setClasses] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [gradeFilter, setGradeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingClass, setEditingClass] = useState(null);
  const [form, setForm] = useState(INITIAL_CLASS_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [selectedClass, setSelectedClass] = useState(null);
  const [roster, setRoster] = useState([]);
  const [rosterMeta, setRosterMeta] = useState(null);
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterLoading, setRosterLoading] = useState(false);
  const [rosterError, setRosterError] = useState('');
  const [availableStudents, setAvailableStudents] = useState([]);
  const [enrolledStudentIds, setEnrolledStudentIds] = useState(() => new Set());
  const [studentFilter, setStudentFilter] = useState('');
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const rosterRequestRef = useRef(0);

  const loadClasses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      if (gradeFilter) params.grade = Number(gradeFilter);
      const res = await getClassesApi(params);
      setClasses(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải danh sách lớp học.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, gradeFilter]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const loadRoster = useCallback(async () => {
    if (!selectedClass) return;
    setRosterLoading(true);
    setRosterError('');
    try {
      const res = await getClassStudentsApi(selectedClass.id, { page: rosterPage, limit: 10 });
      setRoster(res.data || []);
      setRosterMeta(res.meta);
    } catch (err) {
      setRosterError(extractErrorMessage(err, 'Không thể tải danh sách học sinh của lớp.'));
    } finally {
      setRosterLoading(false);
    }
  }, [selectedClass, rosterPage]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  async function openRoster(cls) {
    const requestId = ++rosterRequestRef.current;
    setSelectedClass(cls);
    setRosterPage(1);
    setSelectedStudentId('');
    setStudentFilter('');
    setStudentsLoading(true);
    try {
      const [allStudents, enrolledEntries] = await Promise.all([
        fetchAllPages(getUsersApi, { role: 'STUDENT', isActive: 'true' }),
        fetchAllPages((params) => getClassStudentsApi(cls.id, params)),
      ]);
      if (requestId !== rosterRequestRef.current) return;
      setAvailableStudents(sortStudentsByCode(allStudents));
      setEnrolledStudentIds(new Set(enrolledEntries.map((entry) => entry.studentId)));
    } catch (err) {
      if (requestId !== rosterRequestRef.current) return;
      setAvailableStudents([]);
      setEnrolledStudentIds(new Set());
      showError(extractErrorMessage(err, 'Không thể tải danh sách học sinh.'));
    } finally {
      if (requestId === rosterRequestRef.current) {
        setStudentsLoading(false);
      }
    }
  }

  const eligibleStudents = useMemo(
    () => availableStudents.filter((stu) => !enrolledStudentIds.has(stu.id)),
    [availableStudents, enrolledStudentIds],
  );

  const filteredStudents = useMemo(() => {
    const keyword = studentFilter.trim().toLowerCase();
    if (!keyword) return eligibleStudents;
    return eligibleStudents.filter((stu) => {
      const name = (stu.fullName || '').toLowerCase();
      const code = (stu.studentProfile?.studentCode || '').toLowerCase();
      const email = (stu.email || '').toLowerCase();
      return name.includes(keyword) || code.includes(keyword) || email.includes(keyword);
    });
  }, [eligibleStudents, studentFilter]);

  const effectiveSelectedStudentId = useMemo(
    () => (filteredStudents.some((s) => s.id === selectedStudentId) ? selectedStudentId : ''),
    [filteredStudents, selectedStudentId],
  );

  function openCreateForm() {
    setEditingClass(null);
    setForm(INITIAL_CLASS_FORM);
    setFormErrors({});
    setShowForm(true);
  }

  function openEditForm(cls) {
    setEditingClass(cls);
    setForm({
      name: cls.name,
      grade: cls.grade,
      academicYear: cls.academicYear,
      description: cls.description || '',
    });
    setFormErrors({});
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingClass(null);
    setFormErrors({});
  }

  function validateForm() {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Tên lớp tối thiểu 2 ký tự.';
    if (form.academicYear.trim().length < 4) next.academicYear = 'Năm học không hợp lệ.';
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        grade: Number(form.grade),
        academicYear: form.academicYear.trim(),
        description: form.description.trim(),
      };
      if (editingClass) {
        const updated = await updateClassApi(editingClass.id, payload);
        if (selectedClass?.id === editingClass.id && updated) {
          setSelectedClass(updated);
        }
        showSuccess('Cập nhật lớp học thành công.');
      } else {
        await createClassApi(payload);
        showSuccess('Tạo lớp học mới thành công.');
      }
      closeForm();
      loadClasses();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể lưu lớp học.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEnrollStudent(e) {
    e.preventDefault();
    if (!effectiveSelectedStudentId) {
      showError('Vui lòng chọn học sinh để thêm vào lớp.');
      return;
    }
    const addedStudentId = effectiveSelectedStudentId;
    try {
      await enrollStudentApi(selectedClass.id, addedStudentId);
      showSuccess('Đã thêm học sinh vào lớp.');
      setSelectedStudentId('');
      setEnrolledStudentIds((prev) => {
        const next = new Set(prev);
        next.add(addedStudentId);
        return next;
      });
      loadRoster();
      loadClasses();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể thêm học sinh vào lớp.'));
    }
  }

  async function handleRemoveStudent(studentId) {
    try {
      await removeStudentApi(selectedClass.id, studentId);
      showSuccess('Đã gỡ học sinh khỏi lớp.');
      setEnrolledStudentIds((prev) => {
        const next = new Set(prev);
        next.delete(studentId);
        return next;
      });
      loadRoster();
      loadClasses();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể gỡ học sinh.'));
    }
  }

  async function handleDeleteClass(cls) {
    if (!window.confirm(`Bạn có chắc muốn xóa lớp học "${cls.name}" (${cls.academicYear})?`)) {
      return;
    }
    try {
      await deleteClassApi(cls.id);
      if (selectedClass?.id === cls.id) {
        setSelectedClass(null);
      }
      if (editingClass?.id === cls.id) {
        closeForm();
      }
      showSuccess('Đã xóa lớp học.');
      loadClasses();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa lớp học.'));
    }
  }

  return (
    <div className="page-stack">
      <HeroBanner
        variant="classes"
        pillLabel="Tổ chức lớp học THPT"
        title="Quản lý lớp học & Ghi danh"
        subtitle="Tạo lớp theo khối, theo dõi sĩ số từng năm học và xếp danh sách học sinh vào lớp."
        actions={
          <button type="button" className="btn-hero" onClick={openCreateForm}>
            <IconPlus />
            <span>Tạo lớp học</span>
          </button>
        }
      />

      {showForm && (
        <Modal
          title={editingClass ? 'Cập nhật lớp học' : 'Tạo lớp học mới'}
          onClose={closeForm}
        >
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="c-name">Tên lớp</label>
                <input
                  id="c-name"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ví dụ: 10A1"
                  className={formErrors.name ? 'input-error' : ''}
                />
                {formErrors.name && <p className="field-error">{formErrors.name}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="c-grade">Khối lớp</label>
                <select
                  id="c-grade"
                  value={form.grade}
                  onChange={(e) => setForm((p) => ({ ...p, grade: Number(e.target.value) }))}
                >
                  <option value={10}>Khối 10</option>
                  <option value={11}>Khối 11</option>
                  <option value={12}>Khối 12</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="c-year">Năm học</label>
                <input
                  id="c-year"
                  value={form.academicYear}
                  onChange={(e) => setForm((p) => ({ ...p, academicYear: e.target.value }))}
                  className={formErrors.academicYear ? 'input-error' : ''}
                />
                {formErrors.academicYear && <p className="field-error">{formErrors.academicYear}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="c-desc">Mô tả</label>
                <input
                  id="c-desc"
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                />
              </div>
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Đang lưu...' : editingClass ? 'Lưu thay đổi' : 'Tạo lớp'}
              </button>
              <button type="button" className="btn-outline" onClick={closeForm}>
                Hủy
              </button>
            </div>
          </form>
        </Modal>
      )}

      <section className="card card-accent-teal">
        <div className="toolbar-between">
          <div className="chip-group" role="group" aria-label="Lọc theo khối lớp">
            {GRADE_FILTER_CHIPS.map((chip) => (
              <button
                key={chip.value || 'ALL'}
                type="button"
                className={`filter-chip ${gradeFilter === chip.value ? 'is-active' : ''}`}
                onClick={() => {
                  setGradeFilter(chip.value);
                  setPage(1);
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>
          {meta && <span className="badge badge-cyan">Tổng {meta.total} lớp học</span>}
        </div>

        <div className="filter-bar">
          <input
            type="search"
            placeholder="Tìm theo tên lớp..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={loadClasses} />}
        {!loading && !error && classes.length === 0 && (
          <EmptyState message="Chưa có dữ liệu" actionLabel="Tạo lớp học" onAction={openCreateForm} />
        )}

        {!loading && !error && classes.length > 0 && (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Lớp học</th>
                    <th>Khối</th>
                    <th>Năm học</th>
                    <th>Sĩ số</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {classes.map((cls) => (
                    <tr key={cls.id}>
                      <td>
                        <div className="table-user-cell">
                          <span className="avatar-chip avatar-chip-teal">
                            <IconClass />
                          </span>
                          <div>
                            <strong>{cls.name}</strong>
                            {cls.description && (
                              <span className="table-user-meta">{cls.description}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge ${getGradeBadgeClass(cls.grade)}`}>
                          Khối {cls.grade}
                        </span>
                      </td>
                      <td>
                        <span className="badge-code">{cls.academicYear}</span>
                      </td>
                      <td>
                        <span className="badge badge-success">
                          {cls._count?.students ?? 0} học sinh
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button type="button" className="btn-outline" onClick={() => openEditForm(cls)}>
                            Sửa
                          </button>
                          <button type="button" className="btn-primary" onClick={() => openRoster(cls)}>
                            Học sinh
                          </button>
                          <button
                            type="button"
                            className="btn-danger-outline"
                            onClick={() => handleDeleteClass(cls)}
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

      {selectedClass && (
        <section className="card card-accent-violet">
          <div className="page-header" style={{ marginBottom: 14 }}>
            <div className="section-heading" style={{ marginBottom: 0 }}>
              <span className="section-icon section-icon-violet">
                <IconUsers />
              </span>
              <div>
                <h2>Danh sách học sinh – Lớp {selectedClass.name}</h2>
                <p>
                  Khối {selectedClass.grade} · Năm học {selectedClass.academicYear}
                </p>
              </div>
            </div>
            <button type="button" className="btn-outline" onClick={() => setSelectedClass(null)}>
              Đóng
            </button>
          </div>

          <form onSubmit={handleEnrollStudent} className="filter-bar" style={{ marginBottom: '16px' }}>
            <input
              type="search"
              placeholder="Lọc nhanh theo tên, mã HS..."
              value={studentFilter}
              onChange={(e) => setStudentFilter(e.target.value)}
            />
            <select
              value={effectiveSelectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              disabled={studentsLoading}
            >
              <option value="">
                {studentsLoading
                  ? 'Đang tải toàn bộ học sinh...'
                  : eligibleStudents.length === 0
                    ? `Tất cả ${availableStudents.length} học sinh đều đã có trong lớp`
                    : `-- Chọn học sinh (${filteredStudents.length}/${eligibleStudents.length} chưa vào lớp · Tổng ${availableStudents.length} HS) --`}
              </option>
              {filteredStudents.map((stu) => (
                <option key={stu.id} value={stu.id}>
                  {stu.studentProfile?.studentCode ? `${stu.studentProfile.studentCode} - ` : ''}
                  {stu.fullName} ({stu.email})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="btn-primary"
              disabled={studentsLoading || eligibleStudents.length === 0}
            >
              + Thêm vào lớp
            </button>
          </form>

          {rosterLoading && <LoadingState />}
          {!rosterLoading && rosterError && <ErrorState message={rosterError} onRetry={loadRoster} />}
          {!rosterLoading && !rosterError && roster.length === 0 && (
            <EmptyState message="Lớp học chưa có học sinh nào" />
          )}

          {!rosterLoading && !rosterError && roster.length > 0 && (
            <>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã HS</th>
                      <th>Họ và tên</th>
                      <th>Email</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {roster.map((entry) => (
                      <tr key={entry.id}>
                        <td>
                          {entry.student?.studentProfile?.studentCode ? (
                            <span className="badge-code">{entry.student.studentProfile.studentCode}</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td>
                          <div className="table-user-cell">
                            <span className="avatar-chip avatar-chip-blue">
                              {getInitials(entry.student?.fullName)}
                            </span>
                            <strong>{entry.student?.fullName}</strong>
                          </div>
                        </td>
                        <td>{entry.student?.email}</td>
                        <td>
                          <button
                            type="button"
                            className="btn-danger-outline"
                            onClick={() => handleRemoveStudent(entry.studentId)}
                          >
                            Gỡ khỏi lớp
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={rosterMeta} onPageChange={setRosterPage} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
