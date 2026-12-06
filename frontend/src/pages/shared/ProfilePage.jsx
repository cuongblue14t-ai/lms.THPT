import { useState } from 'react';
import { changePasswordApi } from '../../api/authApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { HeroBanner } from '../../components/DashboardWidgets';
import { IconProfile, IconShield } from '../../components/Icons';
import { getRoleDisplayName, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getInitials } from '../../utils/display';

export default function ProfilePage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useToast();

  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  function validateForm() {
    const nextErrors = {};
    if (!form.currentPassword) {
      nextErrors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
    }
    if (form.newPassword.length < 8) {
      nextErrors.newPassword = 'Mật khẩu mới phải có ít nhất 8 ký tự.';
    } else if (form.newPassword === form.currentPassword) {
      nextErrors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    }
    if (form.confirmNewPassword !== form.newPassword) {
      nextErrors.confirmNewPassword = 'Mật khẩu xác nhận không khớp.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
  }

  function toggleVisibility(fieldKey) {
    setShowPasswords((prev) => ({ ...prev, [fieldKey]: !prev[fieldKey] }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    try {
      await changePasswordApi({
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      showSuccess('Đổi mật khẩu thành công.');
      setForm({ currentPassword: '', newPassword: '', confirmNewPassword: '' });
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể đổi mật khẩu.'));
    } finally {
      setSubmitting(false);
    }
  }

  const profileCode =
    user?.studentProfile?.studentCode || user?.teacherProfile?.teacherCode || '';

  return (
    <div className="page-stack">
      <HeroBanner
        variant="profile"
        pillLabel={`Tài khoản ${getRoleDisplayName(user?.role)}`}
        title={user?.fullName || 'Hồ sơ cá nhân'}
        subtitle={
          profileCode
            ? `${user?.email} · Mã hồ sơ: ${profileCode}`
            : user?.email || 'Quản lý thông tin tài khoản và bảo mật mật khẩu đăng nhập.'
        }
        actions={
          <div className="profile-hero-badge-row">
            <div className="profile-hero-avatar">{getInitials(user?.fullName)}</div>
            <span className="btn-hero" style={{ cursor: 'default' }}>
              {getRoleDisplayName(user?.role)}
            </span>
          </div>
        }
      />

      <div className="profile-grid">
        <section className="card card-accent-blue">
          <div className="section-heading">
            <span className="section-icon">
              <IconProfile />
            </span>
            <div>
              <h2>Thông tin tài khoản</h2>
              <p>Hồ sơ định danh được đồng bộ từ hệ thống nhà trường.</p>
            </div>
          </div>

          <div className="info-tile-grid">
            <div className="info-tile">
              <span className="info-tile-label">Họ và tên</span>
              <span className="info-tile-value">{user?.fullName || '—'}</span>
            </div>
            <div className="info-tile info-tile-violet">
              <span className="info-tile-label">Email đăng nhập</span>
              <span className="info-tile-value">{user?.email || '—'}</span>
            </div>
            <div className="info-tile info-tile-teal">
              <span className="info-tile-label">Vai trò hệ thống</span>
              <span className="info-tile-value">{getRoleDisplayName(user?.role)}</span>
            </div>
            <div className="info-tile info-tile-pink">
              <span className="info-tile-label">Trạng thái</span>
              <span className="info-tile-value">
                {user?.isActive === false ? 'Đã khóa' : 'Đang hoạt động'}
              </span>
            </div>

            {user?.studentProfile && (
              <>
                <div className="info-tile info-tile-amber">
                  <span className="info-tile-label">Mã học sinh</span>
                  <span className="info-tile-value">{user.studentProfile.studentCode}</span>
                </div>
                {user.studentProfile.gender && (
                  <div className="info-tile">
                    <span className="info-tile-label">Giới tính</span>
                    <span className="info-tile-value">{user.studentProfile.gender}</span>
                  </div>
                )}
                {user.studentProfile.phone && (
                  <div className="info-tile info-tile-teal">
                    <span className="info-tile-label">Số điện thoại</span>
                    <span className="info-tile-value">{user.studentProfile.phone}</span>
                  </div>
                )}
              </>
            )}

            {user?.teacherProfile && (
              <>
                <div className="info-tile info-tile-amber">
                  <span className="info-tile-label">Mã giáo viên</span>
                  <span className="info-tile-value">{user.teacherProfile.teacherCode}</span>
                </div>
                {user.teacherProfile.specialization && (
                  <div className="info-tile info-tile-violet">
                    <span className="info-tile-label">Chuyên môn</span>
                    <span className="info-tile-value">{user.teacherProfile.specialization}</span>
                  </div>
                )}
                {user.teacherProfile.degree && (
                  <div className="info-tile info-tile-teal">
                    <span className="info-tile-label">Trình độ</span>
                    <span className="info-tile-value">{user.teacherProfile.degree}</span>
                  </div>
                )}
                {user.teacherProfile.phone && (
                  <div className="info-tile">
                    <span className="info-tile-label">Số điện thoại</span>
                    <span className="info-tile-value">{user.teacherProfile.phone}</span>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        <section className="card card-accent-pink">
          <div className="section-heading">
            <span className="section-icon section-icon-pink">
              <IconShield />
            </span>
            <div>
              <h2>Bảo mật & Đổi mật khẩu</h2>
              <p>Cập nhật mật khẩu định kỳ để bảo vệ tài khoản học tập.</p>
            </div>
          </div>

          <div className="security-tip-box">
            Mật khẩu mới cần tối thiểu <strong>8 ký tự</strong> và khác với mật khẩu đang sử dụng.
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="currentPassword">Mật khẩu hiện tại</label>
              <div className="password-field-wrap">
                <input
                  id="currentPassword"
                  name="currentPassword"
                  type={showPasswords.current ? 'text' : 'password'}
                  value={form.currentPassword}
                  onChange={handleChange}
                  className={errors.currentPassword ? 'input-error' : ''}
                />
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => toggleVisibility('current')}
                >
                  {showPasswords.current ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
              {errors.currentPassword && <p className="field-error">{errors.currentPassword}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">Mật khẩu mới</label>
              <div className="password-field-wrap">
                <input
                  id="newPassword"
                  name="newPassword"
                  type={showPasswords.next ? 'text' : 'password'}
                  value={form.newPassword}
                  onChange={handleChange}
                  className={errors.newPassword ? 'input-error' : ''}
                />
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => toggleVisibility('next')}
                >
                  {showPasswords.next ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
              {errors.newPassword && <p className="field-error">{errors.newPassword}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="confirmNewPassword">Xác nhận mật khẩu mới</label>
              <div className="password-field-wrap">
                <input
                  id="confirmNewPassword"
                  name="confirmNewPassword"
                  type={showPasswords.confirm ? 'text' : 'password'}
                  value={form.confirmNewPassword}
                  onChange={handleChange}
                  className={errors.confirmNewPassword ? 'input-error' : ''}
                />
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => toggleVisibility('confirm')}
                >
                  {showPasswords.confirm ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
              {errors.confirmNewPassword && (
                <p className="field-error">{errors.confirmNewPassword}</p>
              )}
            </div>

            <button type="submit" className="btn-primary btn-full" disabled={submitting}>
              {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
