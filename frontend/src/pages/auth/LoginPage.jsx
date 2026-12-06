import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import AuthSplitLayout from '../../components/AuthSplitLayout';
import { getDashboardPathByRole, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { isAuthenticated, user, login } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  function validateForm() {
    const nextErrors = {};
    if (!form.email.trim()) {
      nextErrors.email = 'Vui lòng nhập email.';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Địa chỉ email không hợp lệ.';
    }

    if (!form.password) {
      nextErrors.password = 'Vui lòng nhập mật khẩu.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setServerError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!validateForm()) return;

    setSubmitting(true);
    setServerError('');
    try {
      const loggedInUser = await login({
        email: form.email.trim(),
        password: form.password,
      });
      showSuccess(`Chào mừng ${loggedInUser.fullName} đã đăng nhập!`);
      navigate(getDashboardPathByRole(loggedInUser.role), { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Đăng nhập thất bại. Vui lòng kiểm tra lại thông tin.');
      setServerError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout
      heroTitle="Chào mừng trở lại với LMS THPT"
      heroDescription="Không gian học tập và giảng dạy trực tuyến hiện đại dành cho giáo viên và học sinh trung học phổ thông."
    >
      <h1 className="auth-title">Đăng nhập hệ thống</h1>
      <p className="text-muted" style={{ marginTop: 0, marginBottom: 20 }}>
        Nhập email và mật khẩu tài khoản LMS của bạn
      </p>

      {serverError && (
        <div className="alert-error" role="alert">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="nhapemail@lms.edu.vn"
            className={errors.email ? 'input-error' : ''}
            autoComplete="email"
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="login-password">Mật khẩu</label>
          <input
            id="login-password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Nhập mật khẩu"
            className={errors.password ? 'input-error' : ''}
            autoComplete="current-password"
          />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>

        <button type="submit" className="btn-primary btn-full" disabled={submitting}>
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </button>
      </form>

      <div className="auth-footer-links">
        <span>Chưa có tài khoản học sinh? </span>
        <Link to="/register">Đăng ký tại đây</Link>
      </div>
    </AuthSplitLayout>
  );
}
