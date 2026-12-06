import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import { startQuizAttemptApi, submitQuizAttemptApi } from '../../api/studentApi';
import { getQuizDetailApi } from '../../api/teacherApi';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';

function formatCountdown(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export default function StudentQuizPage() {
  const { quizId } = useParams();
  const { showSuccess, showError } = useToast();

  const [quizInfo, setQuizInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeAttempt, setActiveAttempt] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const autoSubmittedRef = useRef(false);

  const loadQuizInfo = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getQuizDetailApi(quizId);
      setQuizInfo(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải thông tin bài kiểm tra.'));
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    loadQuizInfo();
  }, [loadQuizInfo]);

  const handleSubmit = useCallback(
    async (isAuto = false) => {
      if (!activeAttempt || submitting) return;
      setSubmitting(true);
      try {
        const res = await submitQuizAttemptApi(activeAttempt.id, answers);
        setResult(res);
        setActiveAttempt(null);
        showSuccess(
          isAuto
            ? 'Hết thời gian làm bài, hệ thống đã tự động nộp bài!'
            : 'Nộp bài kiểm tra thành công!',
        );
        loadQuizInfo();
      } catch (err) {
        showError(extractErrorMessage(err, 'Không thể nộp bài kiểm tra.'));
      } finally {
        setSubmitting(false);
      }
    },
    [activeAttempt, answers, submitting, showSuccess, showError, loadQuizInfo],
  );

  useEffect(() => {
    if (!activeAttempt || !quizInfo) return undefined;
    const deadlineMs =
      new Date(activeAttempt.startedAt).getTime() + quizInfo.durationMinutes * 60 * 1000;

    const tick = () => {
      const left = Math.max(0, Math.ceil((deadlineMs - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        handleSubmit(true);
      }
    };

    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [activeAttempt, quizInfo, handleSubmit]);

  async function handleStartQuiz() {
    autoSubmittedRef.current = false;
    setResult(null);
    setAnswers({});
    try {
      const data = await startQuizAttemptApi(quizId);
      setActiveAttempt(data.attempt);
      setQuestions(data.questions || []);
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể bắt đầu bài kiểm tra.'));
    }
  }

  if (loading) return <LoadingState message="Đang tải bài kiểm tra..." />;
  if (error) return <ErrorState message={error} onRetry={loadQuizInfo} />;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <Link
            to={`/student/courses/${quizInfo?.courseId}`}
            className="text-muted"
            style={{ textDecoration: 'none' }}
          >
            ← Quay lại khóa học
          </Link>
          <h1 style={{ marginTop: '6px' }}>{quizInfo?.title}</h1>
          <p className="text-muted">
            Thời lượng: {quizInfo?.durationMinutes} phút · Số câu hỏi:{' '}
            {quizInfo?._count?.questions ?? 0} · Thang điểm: {quizInfo?.maxScore}
          </p>
        </div>
        {activeAttempt && (
          <div
            className={`badge ${remainingSeconds <= 60 ? 'badge-danger' : 'badge-warning'}`}
            style={{ fontSize: '18px', padding: '10px 16px' }}
          >
            Còn lại: {formatCountdown(remainingSeconds)}
          </div>
        )}
      </div>

      {result && (
        <section className="card">
          <h2>Kết quả bài làm</h2>
          <p>
            Số câu đúng:{' '}
            <strong>
              {result.correctCount} / {result.totalQuestions}
            </strong>
          </p>
          <p>
            Điểm số đạt được:{' '}
            <span className="badge badge-success" style={{ fontSize: '16px' }}>
              {result.score} / {quizInfo?.maxScore}
            </span>
          </p>
          <Link to="/student/progress" className="btn-primary link-btn">
            Xem tiến độ học tập
          </Link>
        </section>
      )}

      {!activeAttempt ? (
        <>
          <section className="card">
            <p>{quizInfo?.description || 'Nhấn Bắt đầu làm bài để tính giờ.'}</p>
            <button type="button" className="btn-primary" onClick={handleStartQuiz}>
              Bắt đầu làm bài
            </button>
          </section>

          <section className="card">
            <h2>Lịch sử làm bài của bạn</h2>
            {(quizInfo?.myAttempts || []).length === 0 ? (
              <EmptyState message="Bạn chưa có lượt làm bài nào." />
            ) : (
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Thời điểm bắt đầu</th>
                      <th>Trạng thái</th>
                      <th>Số câu đúng</th>
                      <th>Điểm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quizInfo.myAttempts.map((att) => (
                      <tr key={att.id}>
                        <td>{new Date(att.startedAt).toLocaleString('vi-VN')}</td>
                        <td>{att.status === 'SUBMITTED' ? 'Đã nộp' : 'Đang làm'}</td>
                        <td>
                          {att.correctCount} / {att.totalQuestions}
                        </td>
                        <td>{att.score ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="card">
          <div className="page-stack">
            {questions.map((q, idx) => (
              <article key={q.id} className="card" style={{ backgroundColor: 'var(--color-bg)' }}>
                <p style={{ marginTop: 0, fontWeight: 600 }}>
                  Câu {idx + 1}: {q.content}
                </p>
                <div className="page-stack" style={{ gap: '8px' }}>
                  {['A', 'B', 'C', 'D'].map((opt) => (
                    <label key={opt} style={{ display: 'flex', gap: '8px', cursor: 'pointer' }}>
                      <input
                        type="radio"
                        name={`q-${q.id}`}
                        value={opt}
                        checked={answers[q.id] === opt}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                      />
                      <span>
                        <strong>{opt}.</strong> {q[`option${opt}`]}
                      </span>
                    </label>
                  ))}
                </div>
              </article>
            ))}
          </div>

          <div style={{ marginTop: '16px' }}>
            <button
              type="button"
              className="btn-primary"
              disabled={submitting}
              onClick={() => handleSubmit(false)}
            >
              {submitting ? 'Đang chấm điểm...' : 'Nộp bài kiểm tra'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
