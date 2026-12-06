import { useCallback, useEffect, useState } from 'react';
import {
  createUserApi,
  deleteUserApi,
  getAdminStatsApi,
  getUsersApi,
  toggleUserStatusApi,
  updateUserApi,
} from '../../api/adminApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { HeroBanner, KpiGrid } from '../../components/DashboardWidgets';
import { IconPlus, IconShield, IconUsers } from '../../components/Icons';
import Modal from '../../components/Modal';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { getRoleDisplayName, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getInitials, getRoleVisual } from '../../utils/display';

const ROLE_FILTER_CHIPS = [
  { value: '', label: 'Tất cả vai trò' },
  { value: 'STUDENT', label: 'Học sinh' },
  { value: 'TEACHER', label: 'Giáo viên' },
  { value: 'ADMIN', label: 'Quản trị viên' },
];

const INITIAL_FORM = {
  email: '',
  password: '',
  fullName: '',
  role: 'STUDENT',
  studentCode: '',
  gender: '',
  phone: '',
  teacherCode: '',
  specialization: '',
  degree: '',
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { showSuccess, showError } = useToast();

  const [users, setUsers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stats, setStats] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 10 };
      if (search.trim()) params.search = search.trim();
      if (roleFilter) params.role = roleFilter;
      const res = await getUsersApi(params);
      setUsers(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải danh sách người dùng.'));
    } finally {
      setLoading(false);
    }
  }, [page, search, roleFilter]);

  const loadStats = useCallback(async () => {
    try {
      const data = await getAdminStatsApi();
      setStats(data);
    } catch {
      // Bỏ qua nếu không tải được thống kê phụ
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  function openCreateForm() {
    setEditingUser(null);
    setForm(INITIAL_FORM);
    setFormErrors({});
    setShowForm(true);
  }

  function openEditForm(item) {
    setEditingUser(item);
    setForm({
      ...INITIAL_FORM,
      email: item.email,
      fullName: item.fullName,
      role: item.role,
      studentCode: item.studentProfile?.studentCode || '',
      gender: item.studentProfile?.gender || '',
      phone: item.studentProfile?.phone || item.teacherProfile?.phone || '',
      teacherCode: item.teacherProfile?.teacherCode || '',
      specialization: item.teacherProfile?.specialization || '',
      degree: item.teacherProfile?.degree || '',
    });
    setFormErrors({});
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingUser(null);
    setFormErrors({});
  }

  function validateForm() {
    const next = {};
    if (!editingUser) {
      if (!EMAIL_REGEX.test(form.email.trim())) next.email = 'Địa chỉ email không hợp lệ.';
      if (form.password.length < 8) next.password = 'Mật khẩu tối thiểu 8 ký tự.';
    }
    if (form.fullName.trim().length < 2) next.fullName = 'Họ và tên tối thiểu 2 ký tự.';
    if (form.role === 'STUDENT' && form.studentCode.trim() && form.studentCode.trim().length < 3) {
      next.studentCode = 'Mã học sinh tối thiểu 3 ký tự.';
    }
    if (form.role === 'TEACHER' && form.teacherCode.trim() && form.teacherCode.trim().length < 3) {
      next.teacherCode = 'Mã giáo viên tối thiểu 3 ký tự.';
    }
    setFormErrors(next);
    return Object.keys(next).length === 0;
  }

  function buildPayload() {
    const payload = { fullName: form.fullName.trim() };
    const isEditing = Boolean(editingUser);
    if (!isEditing) {
      payload.email = form.email.trim();
      payload.password = form.password;
      payload.role = form.role;
    }
    if (form.role === 'STUDENT') {
      payload.studentProfile = {
        ...(form.studentCode.trim() ? { studentCode: form.studentCode.trim() } : {}),
        ...(isEditing || form.gender.trim() ? { gender: form.gender.trim() } : {}),
        ...(isEditing || form.phone.trim() ? { phone: form.phone.trim() } : {}),
      };
    } else if (form.role === 'TEACHER') {
      payload.teacherProfile = {
        ...(form.teacherCode.trim() ? { teacherCode: form.teacherCode.trim() } : {}),
        ...(isEditing || form.specialization.trim() ? { specialization: form.specialization.trim() } : {}),
        ...(isEditing || form.degree.trim() ? { degree: form.degree.trim() } : {}),
        ...(isEditing || form.phone.trim() ? { phone: form.phone.trim() } : {}),
      };
    }
    return payload;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      const payload = buildPayload();
      if (editingUser) {
        await updateUserApi(editingUser.id, payload);
        showSuccess('Cập nhật người dùng thành công.');
      } else {
        await createUserApi(payload);
        showSuccess('Tạo tài khoản và hồ sơ thành công.');
      }
      closeForm();
      loadUsers();
      loadStats();
    } catch (err) {
      showError(extractErrorMessage(err, 'Thao tác thất bại.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(item) {
    try {
      await toggleUserStatusApi(item.id, !item.isActive);
      showSuccess(item.isActive ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
      loadUsers();
      loadStats();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể thay đổi trạng thái tài khoản.'));
    }
  }

  async function handleDeleteUser(item) {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa tài khoản "${item.fullName}" (${item.email})?\nTài khoản đã có dữ liệu học tập/giảng dạy sẽ không thể xóa cứng mà cần dùng Khóa tài khoản.`,
      )
    ) {
      return;
    }
    try {
      await deleteUserApi(item.id);
      if (editingUser?.id === item.id) {
        setShowForm(false);
        setEditingUser(null);
      }
      showSuccess('Đã xóa tài khoản người dùng.');
      loadUsers();
      loadStats();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa tài khoản người dùng.'));
    }
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
  }

  const userSummaryCards = [
    { label: 'Tổng tài khoản', value: stats?.totalUsers ?? meta?.total ?? users.length, icon: <IconUsers /> },
    { label: 'Học sinh', value: stats?.studentCount ?? '—', tone: 'success', icon: <IconUsers /> },
    { label: 'Giáo viên', value: stats?.teacherCount ?? '—', tone: 'violet', icon: <IconUsers /> },
    { label: 'Quản trị viên', value: stats?.adminCount ?? '—', tone: 'pink', icon: <IconShield /> },
  ];

  return (
    <div className="page-stack">
      <HeroBanner
        variant="users"
        pillLabel="Quản trị tài khoản LMS"
        title="Quản lý người dùng"
        subtitle="Tạo mới, chỉnh sửa hồ sơ học sinh/giáo viên và kiểm soát trạng thái truy cập toàn trường."
        actions={
          <button type="button" className="btn-hero" onClick={openCreateForm}>
            <IconPlus />
            <span>Thêm người dùng</span>
          </button>
        }
      />

      <KpiGrid items={userSummaryCards} />

      {showForm && (
        <Modal
          title={editingUser ? 'Cập nhật thông tin người dùng' : 'Thêm người dùng mới'}
          onClose={closeForm}
        >
          <form onSubmit={handleSubmit} noValidate>
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="u-email">Email</label>
                <input
                  id="u-email"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  disabled={Boolean(editingUser)}
                  className={formErrors.email ? 'input-error' : ''}
                />
                {formErrors.email && <p className="field-error">{formErrors.email}</p>}
              </div>

              {!editingUser && (
                <div className="form-group">
                  <label htmlFor="u-password">Mật khẩu</label>
                  <input
                    id="u-password"
                    name="password"
                    type="password"
                    value={form.password}
                    onChange={handleChange}
                    placeholder="Tối thiểu 8 ký tự"
                    className={formErrors.password ? 'input-error' : ''}
                  />
                  {formErrors.password && <p className="field-error">{formErrors.password}</p>}
                </div>
              )}

              <div className="form-group">
                <label htmlFor="u-fullName">Họ và tên</label>
                <input
                  id="u-fullName"
                  name="fullName"
                  value={form.fullName}
                  onChange={handleChange}
                  className={formErrors.fullName ? 'input-error' : ''}
                />
                {formErrors.fullName && <p className="field-error">{formErrors.fullName}</p>}
              </div>

              <div className="form-group">
                <label htmlFor="u-role">Vai trò</label>
                <select
                  id="u-role"
                  name="role"
                  value={form.role}
                  onChange={handleChange}
                  disabled={Boolean(editingUser)}
                >
                  <option value="STUDENT">Học sinh</option>
                  <option value="TEACHER">Giáo viên</option>
                  <option value="ADMIN">Quản trị viên</option>
                </select>
              </div>

              {form.role === 'STUDENT' && (
                <>
                  <div className="form-group">
                    <label htmlFor="u-studentCode">Mã học sinh (tùy chọn)</label>
                    <input
                      id="u-studentCode"
                      name="studentCode"
                      value={form.studentCode}
                      onChange={handleChange}
                      placeholder={editingUser ? 'Giữ nguyên nếu để trống' : 'Tự sinh nếu để trống'}
                      className={formErrors.studentCode ? 'input-error' : ''}
                    />
                    {formErrors.studentCode && <p className="field-error">{formErrors.studentCode}</p>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="u-gender">Giới tính</label>
                    <select id="u-gender" name="gender" value={form.gender} onChange={handleChange}>
                      <option value="">-- Chọn --</option>
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                    </select>
                  </div>
                </>
              )}

              {form.role === 'TEACHER' && (
                <>
                  <div className="form-group">
                    <label htmlFor="u-teacherCode">Mã giáo viên (tùy chọn)</label>
                    <input
                      id="u-teacherCode"
                      name="teacherCode"
                      value={form.teacherCode}
                      onChange={handleChange}
                      placeholder={editingUser ? 'Giữ nguyên nếu để trống' : 'Tự sinh nếu để trống'}
                      className={formErrors.teacherCode ? 'input-error' : ''}
                    />
                    {formErrors.teacherCode && <p className="field-error">{formErrors.teacherCode}</p>}
                  </div>
                  <div className="form-group">
                    <label htmlFor="u-specialization">Chuyên môn</label>
                    <input
                      id="u-specialization"
                      name="specialization"
                      value={form.specialization}
                      onChange={handleChange}
                      placeholder="Ví dụ: Toán học"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="u-degree">Trình độ</label>
                    <input
                      id="u-degree"
                      name="degree"
                      value={form.degree}
                      onChange={handleChange}
                      placeholder="Ví dụ: Cử nhân, Thạc sĩ"
                    />
                  </div>
                </>
              )}

              {form.role !== 'ADMIN' && (
                <div className="form-group">
                  <label htmlFor="u-phone">Số điện thoại</label>
                  <input id="u-phone" name="phone" value={form.phone} onChange={handleChange} />
                </div>
              )}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-primary" disabled={submitting}>
                {submitting ? 'Đang lưu...' : editingUser ? 'Lưu thay đổi' : 'Tạo người dùng'}
              </button>
              <button type="button" className="btn-outline" onClick={closeForm}>
                Hủy
              </button>
            </div>
          </form>
        </Modal>
      )}

      <section className="card card-accent-blue">
        <div className="toolbar-between">
          <div className="chip-group" role="group" aria-label="Lọc theo vai trò">
            {ROLE_FILTER_CHIPS.map((chip) => (
              <button
                key={chip.value || 'ALL'}
                type="button"
                className={`filter-chip ${roleFilter === chip.value ? 'is-active' : ''}`}
                onClick={() => {
                  setRoleFilter(chip.value);
                  setPage(1);
                }}
              >
                {chip.label}
              </button>
            ))}
          </div>
          {meta && <span className="badge badge-primary">Tổng {meta.total} tài khoản</span>}
        </div>

        <div className="filter-bar">
          <input
            type="search"
            placeholder="Tìm theo họ tên hoặc email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>

        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={loadUsers} />}
        {!loading && !error && users.length === 0 && (
          <EmptyState message="Chưa có dữ liệu" actionLabel="Thêm người dùng" onAction={openCreateForm} />
        )}

        {!loading && !error && users.length > 0 && (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Người dùng</th>
                    <th>Email</th>
                    <th>Vai trò</th>
                    <th>Mã hồ sơ</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((item) => {
                    const roleVisual = getRoleVisual(item.role);
                    const code = item.studentProfile?.studentCode || item.teacherProfile?.teacherCode;
                    const extraInfo =
                      item.teacherProfile?.specialization ||
                      item.studentProfile?.gender ||
                      '';
                    return (
                      <tr key={item.id}>
                        <td>
                          <div className="table-user-cell">
                            <span className={`avatar-chip ${roleVisual.avatarClass}`}>
                              {getInitials(item.fullName)}
                            </span>
                            <div>
                              <strong>{item.fullName}</strong>
                              {extraInfo && <span className="table-user-meta">{extraInfo}</span>}
                            </div>
                          </div>
                        </td>
                        <td>{item.email}</td>
                        <td>
                          <span className={`badge ${roleVisual.badgeClass}`}>
                            {getRoleDisplayName(item.role)}
                          </span>
                        </td>
                        <td>{code ? <span className="badge-code">{code}</span> : '—'}</td>
                        <td>
                          <span className={`badge ${item.isActive ? 'badge-success' : 'badge-danger'}`}>
                            {item.isActive ? 'Hoạt động' : 'Đã khóa'}
                          </span>
                        </td>
                        <td>
                          <div className="table-actions">
                            <button type="button" className="btn-outline" onClick={() => openEditForm(item)}>
                              Sửa
                            </button>
                            <button
                              type="button"
                              className="btn-outline"
                              disabled={item.id === currentUser?.id}
                              onClick={() => handleToggleStatus(item)}
                            >
                              {item.isActive ? 'Khóa' : 'Mở khóa'}
                            </button>
                            <button
                              type="button"
                              className="btn-danger-outline"
                              disabled={item.id === currentUser?.id}
                              onClick={() => handleDeleteUser(item)}
                            >
                              Xóa
                            </button>
                          </div>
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
