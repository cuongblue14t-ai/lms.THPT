import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import AuthSplitLayout from '../../components/AuthSplitLayout';
import { getDashboardPathByRole, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const REGISTER_HIGHLIGHTS = [
  {
    title: 'Tham gia lớp học nhanh chóng',
    description: 'Truy cập đầy đủ bài giảng, tài liệu và lịch bài tập theo lớp của bạn.',
  },
  {
    title: 'Theo dõi điểm số & tiến độ',
    description: 'Thống kê trực quan phần trăm hoàn thành khóa học và kết quả đánh giá.',
  },
  {
    title: 'Học tập thông minh với Trợ lý AI',
    description: 'Đặt câu hỏi mọi lúc để củng cố kiến thức trước các bài kiểm tra.',
  },
];

export default function RegisterPage() {
  const { isAuthenticated, user, register } = useAuth();
  const { showSuccess, showError } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    studentCode: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getDashboardPathByRole(user.role)} replace />;
  }

  function validateForm() {
    const nextErrors = {};
    if (form.fullName.trim().length < 2) {
      nextErrors.fullName = 'Họ và tên phải có ít nhất 2 ký tự.';
    }
    if (!form.email.trim() || !EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Địa chỉ email không hợp lệ.';
    }
    if (form.studentCode.trim() && form.studentCode.trim().length < 3) {
      nextErrors.studentCode = 'Mã học sinh phải có ít nhất 3 ký tự.';
    }
    if (form.password.length < 8) {
      nextErrors.password = 'Mật khẩu phải có ít nhất 8 ký tự.';
    }
    if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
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
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      };
      if (form.studentCode.trim()) {
        payload.studentCode = form.studentCode.trim();
      }
      const createdUser = await register(payload);
      showSuccess('Đăng ký tài khoản học sinh thành công!');
      navigate(getDashboardPathByRole(createdUser.role), { replace: true });
    } catch (err) {
      const msg = extractErrorMessage(err, 'Đăng ký thất bại, vui lòng thử lại.');
      setServerError(msg);
      showError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthSplitLayout
      pillText="Đăng ký học sinh THPT"
      heroTitle="Bắt đầu hành trình học tập số"
      heroDescription="Tạo tài khoản học sinh chỉ trong một phút để kết nối với thầy cô và lớp học của bạn."
      highlights={REGISTER_HIGHLIGHTS}
    >
      <h1 className="auth-title">Đăng ký tài khoản Học sinh</h1>
      <p className="text-muted" style={{ marginTop: 0, marginBottom: 18 }}>
        Tạo tài khoản học tập mới trên hệ thống LMS THPT
      </p>

      {serverError && (
        <div className="alert-error" role="alert">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="reg-fullName">Họ và tên</label>
          <input
            id="reg-fullName"
            name="fullName"
            value={form.fullName}
            onChange={handleChange}
            placeholder="Nguyễn Văn An"
            className={errors.fullName ? 'input-error' : ''}
          />
          {errors.fullName && <p className="field-error">{errors.fullName}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="reg-email">Email</label>
          <input
            id="reg-email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="hocsinh@lms.edu.vn"
            className={errors.email ? 'input-error' : ''}
          />
          {errors.email && <p className="field-error">{errors.email}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="reg-studentCode">Mã học sinh (tùy chọn)</label>
          <input
            id="reg-studentCode"
            name="studentCode"
            value={form.studentCode}
            onChange={handleChange}
            placeholder="Để trống để hệ thống tự cấp mã"
            className={errors.studentCode ? 'input-error' : ''}
          />
          {errors.studentCode && <p className="field-error">{errors.studentCode}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="reg-password">Mật khẩu</label>
          <input
            id="reg-password"
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            placeholder="Tối thiểu 8 ký tự"
            className={errors.password ? 'input-error' : ''}
          />
          {errors.password && <p className="field-error">{errors.password}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="reg-confirmPassword">Xác nhận mật khẩu</label>
          <input
            id="reg-confirmPassword"
            name="confirmPassword"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange}
            placeholder="Nhập lại mật khẩu"
            className={errors.confirmPassword ? 'input-error' : ''}
          />
          {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
        </div>

        <button type="submit" className="btn-primary btn-full" disabled={submitting}>
          {submitting ? 'Đang tạo tài khoản...' : 'Đăng ký'}
        </button>
      </form>

      <div className="auth-footer-links">
        <span>Đã có tài khoản? </span>
        <Link to="/login">Quay lại đăng nhập</Link>
      </div>
    </AuthSplitLayout>
  );
}
