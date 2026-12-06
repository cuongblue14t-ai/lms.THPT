import { useEffect, useState } from 'react';
import { axiosClient, getApiBaseUrl } from '../api/axiosClient';

export default function HealthCheckPage() {
  const [status, setStatus] = useState('loading');
  const [healthData, setHealthData] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  async function checkHealth() {
    setStatus('loading');
    setErrorMessage('');
    try {
      const response = await axiosClient.get('/api/health');
      setHealthData(response.data?.data || response.data);
      setStatus('success');
    } catch (err) {
      setErrorMessage(
        err?.response?.data?.error?.message ||
          'Không thể kết nối tới máy chủ Backend. Vui lòng kiểm tra server đang chạy.',
      );
      setStatus('error');
    }
  }

  useEffect(() => {
    checkHealth();
  }, []);

  return (
    <main className="app-container">
      <div className="card">
        <h1>Hệ thống Quản lý Học tập Trực tuyến (LMS THPT)</h1>
        <p style={{ color: 'var(--color-muted)' }}>
          Kiểm tra kết nối giữa Frontend và Backend ({getApiBaseUrl()}/api/health)
        </p>

        {status === 'loading' && (
          <p className="badge badge-warning">Đang kiểm tra kết nối tới máy chủ...</p>
        )}

        {status === 'error' && (
          <div>
            <p className="badge badge-danger">Mất kết nối</p>
            <p style={{ color: 'var(--color-danger)' }}>{errorMessage}</p>
            <button type="button" className="btn-primary" onClick={checkHealth}>
              Thử lại
            </button>
          </div>
        )}

        {status === 'success' && (
          <div>
            <p className="badge badge-success">Kết nối thành công</p>
            <ul>
              <li>Trạng thái API: {healthData?.status}</li>
              <li>Cơ sở dữ liệu: {healthData?.database}</li>
              <li>Thời điểm kiểm tra: {healthData?.timestamp}</li>
            </ul>
            <button type="button" className="btn-primary" onClick={checkHealth}>
              Kiểm tra lại
            </button>
          </div>
        )}
      </div>
    </main>
  );
}
