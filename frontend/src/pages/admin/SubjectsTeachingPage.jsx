import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createSubjectApi,
  createTeachingAssignmentApi,
  deleteSubjectApi,
  deleteTeachingAssignmentApi,
  getClassesApi,
  getSubjectsApi,
  getTeachingAssignmentsApi,
  getUsersApi,
  updateSubjectApi,
  updateTeachingAssignmentApi,
} from '../../api/adminApi';
import { extractErrorMessage, fetchAllPages } from '../../api/axiosClient';
import { HeroBanner } from '../../components/DashboardWidgets';
import { IconBook, IconClipboard } from '../../components/Icons';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';
import { getInitials } from '../../utils/display';

export default function SubjectsTeachingPage() {
  const { showSuccess, showError } = useToast();
  const [activeTab, setActiveTab] = useState('subjects');

  const [subjects, setSubjects] = useState([]);
  const [subMeta, setSubMeta] = useState(null);
  const [subPage, setSubPage] = useState(1);
  const [subSearch, setSubSearch] = useState('');
  const [subLoading, setSubLoading] = useState(true);
  const [subError, setSubError] = useState('');
  const [editingSubject, setEditingSubject] = useState(null);
  const [subForm, setSubForm] = useState({ code: '', name: '', description: '' });
  const [subFormErrors, setSubFormErrors] = useState({});

  const [assignments, setAssignments] = useState([]);
  const [assignMeta, setAssignMeta] = useState(null);
  const [assignPage, setAssignPage] = useState(1);
  const [assignLoading, setAssignLoading] = useState(true);
  const [assignError, setAssignError] = useState('');
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [allSubjects, setAllSubjects] = useState([]);
  const [editingAssignment, setEditingAssignment] = useState(null);
  const [assignForm, setAssignForm] = useState({
    teacherId: '',
    classId: '',
    subjectId: '',
    academicYear: '2026-2027',
  });
  const subjectFormRef = useRef(null);
  const assignmentFormRef = useRef(null);

  const loadSubjects = useCallback(async () => {
    setSubLoading(true);
    setSubError('');
    try {
      const params = { page: subPage, limit: 10 };
      if (subSearch.trim()) params.search = subSearch.trim();
      const res = await getSubjectsApi(params);
      setSubjects(res.data || []);
      setSubMeta(res.meta);
    } catch (err) {
      setSubError(extractErrorMessage(err, 'Không thể tải danh sách môn học.'));
    } finally {
      setSubLoading(false);
    }
  }, [subPage, subSearch]);

  const loadAssignments = useCallback(async () => {
    setAssignLoading(true);
    setAssignError('');
    try {
      const res = await getTeachingAssignmentsApi({ page: assignPage, limit: 10 });
      setAssignments(res.data || []);
      setAssignMeta(res.meta);
    } catch (err) {
      setAssignError(extractErrorMessage(err, 'Không thể tải danh sách phân công giảng dạy.'));
    } finally {
      setAssignLoading(false);
    }
  }, [assignPage]);

  const loadDropdownOptions = useCallback(async () => {
    try {
      const [allTeachers, allClasses, subjectList] = await Promise.all([
        fetchAllPages(getUsersApi, { role: 'TEACHER', isActive: 'true' }),
        fetchAllPages(getClassesApi),
        fetchAllPages(getSubjectsApi),
      ]);
      setTeachers(allTeachers);
      setClasses(allClasses);
      setAllSubjects(subjectList);
    } catch {
      // Bỏ qua lỗi phụ khi tải tùy chọn dropdown
    }
  }, []);

  useEffect(() => {
    loadSubjects();
  }, [loadSubjects]);

  useEffect(() => {
    loadAssignments();
    loadDropdownOptions();
  }, [loadAssignments, loadDropdownOptions]);

  function startEditSubject(item) {
    setEditingSubject(item);
    setSubForm({ code: item.code, name: item.name, description: item.description || '' });
    setSubFormErrors({});
    requestAnimationFrame(() => {
      subjectFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  function resetSubjectForm() {
    setEditingSubject(null);
    setSubForm({ code: '', name: '', description: '' });
    setSubFormErrors({});
  }

  async function handleSaveSubject(e) {
    e.preventDefault();
    const errs = {};
    if (subForm.code.trim().length < 2) errs.code = 'Mã môn tối thiểu 2 ký tự.';
    if (subForm.name.trim().length < 2) errs.name = 'Tên môn tối thiểu 2 ký tự.';
    setSubFormErrors(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      const payload = {
        code: subForm.code.trim().toUpperCase(),
        name: subForm.name.trim(),
        description: subForm.description.trim(),
      };
      if (editingSubject) {
        await updateSubjectApi(editingSubject.id, payload);
        showSuccess('Cập nhật môn học thành công.');
      } else {
        await createSubjectApi(payload);
        showSuccess('Thêm môn học thành công.');
      }
      resetSubjectForm();
      loadSubjects();
      loadDropdownOptions();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể lưu môn học.'));
    }
  }

  function startEditAssignment(item) {
    setEditingAssignment(item);
    setAssignForm({
      teacherId: item.teacherId || item.teacher?.id || '',
      classId: item.classId || item.class?.id || '',
      subjectId: item.subjectId || item.subject?.id || '',
      academicYear: item.academicYear || '2026-2027',
    });
    requestAnimationFrame(() => {
      assignmentFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  function resetAssignmentForm() {
    setEditingAssignment(null);
    setAssignForm({
      teacherId: '',
      classId: '',
      subjectId: '',
      academicYear: '2026-2027',
    });
  }

  async function handleSaveAssignment(e) {
    e.preventDefault();
    if (!assignForm.teacherId || !assignForm.classId || !assignForm.subjectId) {
      showError('Vui lòng chọn đủ Giáo viên, Lớp học và Môn học.');
      return;
    }
    const academicYear = assignForm.academicYear.trim();
    if (academicYear.length < 4) {
      showError('Năm học không hợp lệ (tối thiểu 4 ký tự).');
      return;
    }

    try {
      const payload = {
        teacherId: assignForm.teacherId,
        classId: assignForm.classId,
        subjectId: assignForm.subjectId,
        academicYear,
      };
      if (editingAssignment) {
        await updateTeachingAssignmentApi(editingAssignment.id, payload);
        showSuccess('Cập nhật phân công giảng dạy thành công.');
      } else {
        await createTeachingAssignmentApi(payload);
        showSuccess('Phân công giảng dạy thành công.');
      }
      resetAssignmentForm();
      loadAssignments();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể lưu phân công giảng dạy.'));
    }
  }

  async function handleDeleteSubject(sub) {
    if (!window.confirm(`Bạn có chắc muốn xóa môn học "${sub.name}" (${sub.code})?`)) {
      return;
    }
    try {
      await deleteSubjectApi(sub.id);
      if (editingSubject?.id === sub.id) {
        resetSubjectForm();
      }
      showSuccess('Đã xóa môn học.');
      loadSubjects();
      loadDropdownOptions();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa môn học.'));
    }
  }

  async function handleDeleteAssignment(id) {
    if (!window.confirm('Bạn có chắc muốn xóa phân công giảng dạy này?')) {
      return;
    }
    try {
      await deleteTeachingAssignmentApi(id);
      if (editingAssignment?.id === id) {
        resetAssignmentForm();
      }
      showSuccess('Đã xóa phân công giảng dạy.');
      loadAssignments();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa phân công.'));
    }
  }

  return (
    <div className="page-stack">
      <HeroBanner
        variant="subjects"
        pillLabel="Chương trình đào tạo THPT"
        title="Môn học & Phân công giảng dạy"
        subtitle="Thiết lập danh mục môn học toàn trường và điều phối giáo viên phụ trách từng lớp học."
        actions={
          <>
            <button
              type="button"
              className={activeTab === 'subjects' ? 'btn-hero' : 'btn-hero-ghost'}
              onClick={() => setActiveTab('subjects')}
            >
              <IconBook />
              <span>Môn học</span>
            </button>
            <button
              type="button"
              className={activeTab === 'teaching' ? 'btn-hero' : 'btn-hero-ghost'}
              onClick={() => setActiveTab('teaching')}
            >
              <IconClipboard />
              <span>Phân công giảng dạy</span>
            </button>
          </>
        }
      />

      {activeTab === 'subjects' && (
        <>
          <section
            ref={subjectFormRef}
            className={`card card-accent-violet ${editingSubject ? 'card-editing' : ''}`}
          >
            <div className="section-heading">
              <span className="section-icon section-icon-violet">
                <IconBook />
              </span>
              <div>
                <h2>{editingSubject ? 'Cập nhật môn học' : 'Thêm môn học mới'}</h2>
                <p>Nhập mã môn chuẩn hóa, tên môn học và ghi chú ngắn gọn.</p>
              </div>
            </div>
            <form onSubmit={handleSaveSubject} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="s-code">Mã môn học</label>
                  <input
                    id="s-code"
                    value={subForm.code}
                    onChange={(e) => setSubForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="Ví dụ: SINH"
                    className={subFormErrors.code ? 'input-error' : ''}
                  />
                  {subFormErrors.code && <p className="field-error">{subFormErrors.code}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="s-name">Tên môn học</label>
                  <input
                    id="s-name"
                    value={subForm.name}
                    onChange={(e) => setSubForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Ví dụ: Sinh học"
                    className={subFormErrors.name ? 'input-error' : ''}
                  />
                  {subFormErrors.name && <p className="field-error">{subFormErrors.name}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="s-desc">Mô tả</label>
                  <input
                    id="s-desc"
                    value={subForm.description}
                    onChange={(e) => setSubForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingSubject ? 'Lưu thay đổi' : 'Thêm môn học'}
                </button>
                {editingSubject && (
                  <button type="button" className="btn-outline" onClick={resetSubjectForm}>
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="card card-accent-blue">
            <div className="toolbar-between">
              <div className="filter-bar" style={{ marginBottom: 0 }}>
                <input
                  type="search"
                  placeholder="Tìm theo mã hoặc tên môn..."
                  value={subSearch}
                  onChange={(e) => {
                    setSubSearch(e.target.value);
                    setSubPage(1);
                  }}
                />
              </div>
              {subMeta && <span className="badge badge-violet">Tổng {subMeta.total} môn học</span>}
            </div>

            {subLoading && <LoadingState />}
            {!subLoading && subError && <ErrorState message={subError} onRetry={loadSubjects} />}
            {!subLoading && !subError && subjects.length === 0 && <EmptyState message="Chưa có dữ liệu" />}

            {!subLoading && !subError && subjects.length > 0 && (
              <>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Mã môn</th>
                        <th>Tên môn học</th>
                        <th>Mô tả</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjects.map((sub) => (
                        <tr key={sub.id}>
                          <td>
                            <span className="badge-code">{sub.code}</span>
                          </td>
                          <td>
                            <strong>{sub.name}</strong>
                          </td>
                          <td>{sub.description || '—'}</td>
                          <td>
                            <div className="table-actions">
                              <button type="button" className="btn-outline" onClick={() => startEditSubject(sub)}>
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="btn-danger-outline"
                                onClick={() => handleDeleteSubject(sub)}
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
                <Pagination meta={subMeta} onPageChange={setSubPage} />
              </>
            )}
          </section>
        </>
      )}

      {activeTab === 'teaching' && (
        <>
          <section
            ref={assignmentFormRef}
            className={`card card-accent-pink ${editingAssignment ? 'card-editing' : ''}`}
          >
            <div className="section-heading">
              <span className="section-icon section-icon-pink">
                <IconClipboard />
              </span>
              <div>
                <h2>{editingAssignment ? 'Cập nhật phân công giảng dạy' : 'Phân công giáo viên giảng dạy'}</h2>
                <p>Chọn giáo viên bộ môn, lớp phụ trách và năm học áp dụng.</p>
              </div>
            </div>
            <form onSubmit={handleSaveAssignment}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="ta-teacher">Giáo viên</label>
                  <select
                    id="ta-teacher"
                    value={assignForm.teacherId}
                    onChange={(e) => setAssignForm((p) => ({ ...p, teacherId: e.target.value }))}
                  >
                    <option value="">-- Chọn giáo viên --</option>
                    {editingAssignment?.teacher &&
                      !teachers.some((t) => t.id === editingAssignment.teacher.id) && (
                        <option value={editingAssignment.teacher.id}>
                          {editingAssignment.teacher.fullName} (Không hoạt động)
                        </option>
                    )}
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.teacherProfile?.teacherCode || t.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="ta-class">Lớp học</label>
                  <select
                    id="ta-class"
                    value={assignForm.classId}
                    onChange={(e) => setAssignForm((p) => ({ ...p, classId: e.target.value }))}
                  >
                    <option value="">-- Chọn lớp --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.academicYear})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="ta-subject">Môn học</label>
                  <select
                    id="ta-subject"
                    value={assignForm.subjectId}
                    onChange={(e) => setAssignForm((p) => ({ ...p, subjectId: e.target.value }))}
                  >
                    <option value="">-- Chọn môn học --</option>
                    {allSubjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.code})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="ta-year">Năm học</label>
                  <input
                    id="ta-year"
                    value={assignForm.academicYear}
                    onChange={(e) => setAssignForm((p) => ({ ...p, academicYear: e.target.value }))}
                  />
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingAssignment ? 'Lưu thay đổi' : '+ Phân công giáo viên'}
                </button>
                {editingAssignment && (
                  <button type="button" className="btn-outline" onClick={resetAssignmentForm}>
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </section>

          <section className="card card-accent-teal">
            <div className="toolbar-between">
              <h2 style={{ margin: 0, fontSize: 18 }}>Bảng phân công giảng dạy</h2>
              {assignMeta && (
                <span className="badge badge-success">Tổng {assignMeta.total} phân công</span>
              )}
            </div>
            {assignLoading && <LoadingState />}
            {!assignLoading && assignError && <ErrorState message={assignError} onRetry={loadAssignments} />}
            {!assignLoading && !assignError && assignments.length === 0 && (
              <EmptyState message="Chưa có dữ liệu" />
            )}

            {!assignLoading && !assignError && assignments.length > 0 && (
              <>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Giáo viên</th>
                        <th>Lớp học</th>
                        <th>Môn học</th>
                        <th>Năm học</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((item) => (
                        <tr key={item.id}>
                          <td>
                            <div className="table-user-cell">
                              <span className="avatar-chip avatar-chip-violet">
                                {getInitials(item.teacher?.fullName)}
                              </span>
                              <div>
                                <strong>{item.teacher?.fullName}</strong>
                                {item.teacher?.teacherProfile?.teacherCode && (
                                  <span className="table-user-meta">
                                    {item.teacher.teacherProfile.teacherCode}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="badge badge-cyan">{item.class?.name}</span>
                          </td>
                          <td>
                            <span className="badge badge-violet">
                              {item.subject?.code ? `${item.subject.code} · ` : ''}
                              {item.subject?.name}
                            </span>
                          </td>
                          <td>
                            <span className="badge-code">{item.academicYear}</span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn-outline"
                                onClick={() => startEditAssignment(item)}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="btn-danger-outline"
                                onClick={() => handleDeleteAssignment(item.id)}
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
                <Pagination meta={assignMeta} onPageChange={setAssignPage} />
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
