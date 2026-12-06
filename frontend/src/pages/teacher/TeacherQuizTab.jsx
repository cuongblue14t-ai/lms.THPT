import { useCallback, useEffect, useRef, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosClient';
import {
  addQuestionApi,
  createQuizApi,
  createQuizFromTxtApi,
  deleteQuestionApi,
  deleteQuizApi,
  getCourseQuizzesApi,
  getQuizAttemptsApi,
  getQuizDetailApi,
  importQuizQuestionsTxtApi,
  updateQuizApi,
} from '../../api/teacherApi';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';

const INITIAL_QUESTION = {
  content: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOption: 'A',
};

const SAMPLE_TXT_TEMPLATE = [
  'Câu 1: Thủ đô của nước Việt Nam là thành phố nào?',
  'A. TP. Hồ Chí Minh',
  'B. Hà Nội',
  'C. Đà Nẵng',
  'D. Hải Phòng',
  'Đáp án: B',
  '',
  'Câu 2: Kết quả của phép tính 2^3 + 2 bằng bao nhiêu?',
  'A) 8',
  'B) 9',
  '*C) 10',
  'D) 12',
  '',
  'Câu 3: Ngôn ngữ nào thường dùng để xây dựng cấu trúc trang web?',
  'A. HTML',
  'B. SQL',
  'C. Python',
  'D. C++',
  'Đáp án đúng: A',
].join('\n');

function downloadSampleTxt() {
  const blob = new Blob([`\uFEFF${SAMPLE_TXT_TEMPLATE}`], {
    type: 'text/plain;charset=utf-8',
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'mau-bo-cau-hoi-trac-nghiem.txt');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export default function TeacherQuizTab({ courseId }) {
  const { showSuccess, showError } = useToast();
  const createFileInputRef = useRef(null);
  const bulkFileInputRef = useRef(null);

  const [quizzes, setQuizzes] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [quizForm, setQuizForm] = useState({
    title: '',
    description: '',
    durationMinutes: '15',
    maxScore: '10',
    isPublished: false,
  });
  const [quizTxtFile, setQuizTxtFile] = useState(null);
  const [quizErr, setQuizErr] = useState({});
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  const [selectedQuiz, setSelectedQuiz] = useState(null);
  const [quizDetail, setQuizDetail] = useState(null);
  const [qForm, setQForm] = useState(INITIAL_QUESTION);
  const [qErr, setQErr] = useState({});

  const [bulkTxtFile, setBulkTxtFile] = useState(null);
  const [bulkRawText, setBulkRawText] = useState('');
  const [bulkError, setBulkError] = useState('');
  const [importingBulk, setImportingBulk] = useState(false);

  const [attempts, setAttempts] = useState([]);
  const [attMeta, setAttMeta] = useState(null);
  const [attPage, setAttPage] = useState(1);

  const loadQuizzes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getCourseQuizzesApi(courseId, { page, limit: 10 });
      setQuizzes(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Không thể tải danh sách bài kiểm tra.'));
    } finally {
      setLoading(false);
    }
  }, [courseId, page]);

  const loadQuizDetail = useCallback(async (quizId) => {
    try {
      const data = await getQuizDetailApi(quizId);
      setQuizDetail(data);
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể tải chi tiết bài kiểm tra.'));
    }
  }, [showError]);

  const loadAttempts = useCallback(async () => {
    if (!selectedQuiz) return;
    try {
      const res = await getQuizAttemptsApi(selectedQuiz.id, { page: attPage, limit: 10 });
      setAttempts(res.data || []);
      setAttMeta(res.meta);
    } catch {
      setAttempts([]);
    }
  }, [selectedQuiz, attPage]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  useEffect(() => {
    loadAttempts();
  }, [loadAttempts]);

  async function handleCreateQuiz(e) {
    e.preventDefault();
    const errs = {};
    if (quizForm.title.trim().length < 2) errs.title = 'Tiêu đề tối thiểu 2 ký tự.';
    if (Number(quizForm.durationMinutes) < 1) errs.durationMinutes = 'Thời lượng tối thiểu 1 phút.';
    if (quizTxtFile && !quizTxtFile.name.toLowerCase().endsWith('.txt')) {
      errs.txtFile = 'Chỉ hỗ trợ tệp định dạng .txt.';
    }
    setQuizErr(errs);
    if (Object.keys(errs).length > 0) return;

    setCreatingQuiz(true);
    try {
      if (quizTxtFile) {
        const formData = new FormData();
        formData.append('title', quizForm.title.trim());
        if (quizForm.description.trim()) formData.append('description', quizForm.description.trim());
        formData.append('durationMinutes', String(Number(quizForm.durationMinutes)));
        formData.append('maxScore', String(Number(quizForm.maxScore) || 10));
        formData.append('isPublished', String(Boolean(quizForm.isPublished)));
        formData.append('file', quizTxtFile);

        const created = await createQuizFromTxtApi(courseId, formData);
        showSuccess(`Đã tạo bài kiểm tra kèm ${created.importedCount} câu hỏi từ tệp .txt.`);
        setSelectedQuiz(created);
        setAttPage(1);
        loadQuizDetail(created.id);
      } else {
        await createQuizApi(courseId, {
          title: quizForm.title.trim(),
          description: quizForm.description.trim(),
          durationMinutes: Number(quizForm.durationMinutes),
          maxScore: Number(quizForm.maxScore) || 10,
        });
        showSuccess('Tạo bài kiểm tra thành công (chưa công bố).');
      }

      setQuizForm({
        title: '',
        description: '',
        durationMinutes: '15',
        maxScore: '10',
        isPublished: false,
      });
      setQuizTxtFile(null);
      if (createFileInputRef.current) createFileInputRef.current.value = '';
      loadQuizzes();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Không thể tạo bài kiểm tra.');
      setQuizErr((prev) => ({ ...prev, server: msg }));
      showError(msg);
    } finally {
      setCreatingQuiz(false);
    }
  }

  async function handleBulkImportQuestions(e) {
    e.preventDefault();
    setBulkError('');

    if (!bulkTxtFile && !bulkRawText.trim()) {
      setBulkError('Vui lòng chọn tệp .txt hoặc dán nội dung câu hỏi.');
      return;
    }
    if (bulkTxtFile && !bulkTxtFile.name.toLowerCase().endsWith('.txt')) {
      setBulkError('Chỉ hỗ trợ tệp định dạng .txt.');
      return;
    }

    setImportingBulk(true);
    try {
      let payload;
      if (bulkTxtFile) {
        const formData = new FormData();
        formData.append('file', bulkTxtFile);
        payload = formData;
      } else {
        payload = { rawText: bulkRawText };
      }

      const res = await importQuizQuestionsTxtApi(selectedQuiz.id, payload);
      showSuccess(`Đã nhập thành công ${res.importedCount} câu hỏi từ tệp .txt.`);
      setBulkTxtFile(null);
      setBulkRawText('');
      if (bulkFileInputRef.current) bulkFileInputRef.current.value = '';
      loadQuizDetail(selectedQuiz.id);
      loadQuizzes();
    } catch (err) {
      const msg = extractErrorMessage(err, 'Không thể nhập bộ câu hỏi.');
      setBulkError(msg);
      showError(msg);
    } finally {
      setImportingBulk(false);
    }
  }

  async function handleTogglePublish(quiz) {
    try {
      await updateQuizApi(quiz.id, { isPublished: !quiz.isPublished });
      showSuccess(quiz.isPublished ? 'Đã ẩn bài kiểm tra.' : 'Đã công bố bài kiểm tra.');
      loadQuizzes();
      if (selectedQuiz?.id === quiz.id) loadQuizDetail(quiz.id);
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể thay đổi trạng thái bài kiểm tra.'));
    }
  }

  async function handleDeleteQuiz(quiz) {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa bài kiểm tra "${quiz.title}"?\nToàn bộ câu hỏi và lượt làm bài thuộc bài kiểm tra này sẽ bị xóa.`,
      )
    ) {
      return;
    }
    try {
      await deleteQuizApi(quiz.id);
      if (selectedQuiz?.id === quiz.id) {
        setSelectedQuiz(null);
        setQuizDetail(null);
      }
      showSuccess('Đã xóa bài kiểm tra.');
      loadQuizzes();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa bài kiểm tra.'));
    }
  }

  async function handleAddQuestion(e) {
    e.preventDefault();
    const errs = {};
    if (!qForm.content.trim()) errs.content = 'Vui lòng nhập câu hỏi.';
    if (!qForm.optionA.trim()) errs.optionA = 'Nhập đáp án A.';
    if (!qForm.optionB.trim()) errs.optionB = 'Nhập đáp án B.';
    if (!qForm.optionC.trim()) errs.optionC = 'Nhập đáp án C.';
    if (!qForm.optionD.trim()) errs.optionD = 'Nhập đáp án D.';
    setQErr(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      await addQuestionApi(selectedQuiz.id, qForm);
      showSuccess('Đã thêm câu hỏi.');
      setQForm(INITIAL_QUESTION);
      loadQuizDetail(selectedQuiz.id);
      loadQuizzes();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể thêm câu hỏi.'));
    }
  }

  async function handleDeleteQuestion(qId) {
    try {
      await deleteQuestionApi(qId);
      showSuccess('Đã xóa câu hỏi.');
      loadQuizDetail(selectedQuiz.id);
      loadQuizzes();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa câu hỏi.'));
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <div className="page-header" style={{ marginBottom: 12 }}>
          <h2>Tạo bài kiểm tra trắc nghiệm</h2>
          <button type="button" className="btn-outline" onClick={downloadSampleTxt}>
            Tải file .txt mẫu
          </button>
        </div>

        {quizErr.server && (
          <div className="alert-error" role="alert">
            {quizErr.server}
          </div>
        )}

        <form onSubmit={handleCreateQuiz} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="qz-title">Tiêu đề</label>
              <input
                id="qz-title"
                value={quizForm.title}
                onChange={(e) => setQuizForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="Ví dụ: Kiểm tra 15 phút Chương 1"
                className={quizErr.title ? 'input-error' : ''}
              />
              {quizErr.title && <p className="field-error">{quizErr.title}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="qz-dur">Thời lượng (phút)</label>
              <input
                id="qz-dur"
                type="number"
                min="1"
                value={quizForm.durationMinutes}
                onChange={(e) => setQuizForm((p) => ({ ...p, durationMinutes: e.target.value }))}
                className={quizErr.durationMinutes ? 'input-error' : ''}
              />
              {quizErr.durationMinutes && <p className="field-error">{quizErr.durationMinutes}</p>}
            </div>
            <div className="form-group">
              <label htmlFor="qz-max">Điểm tối đa</label>
              <input
                id="qz-max"
                type="number"
                min="1"
                value={quizForm.maxScore}
                onChange={(e) => setQuizForm((p) => ({ ...p, maxScore: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label htmlFor="qz-desc">Mô tả</label>
              <input
                id="qz-desc"
                value={quizForm.description}
                onChange={(e) => setQuizForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
            <div className="form-group">
              <label htmlFor="qz-txt-file">Nhập nhanh bộ câu hỏi từ file .txt (tùy chọn)</label>
              <input
                ref={createFileInputRef}
                id="qz-txt-file"
                type="file"
                accept=".txt,text/plain"
                onChange={(e) => {
                  setQuizTxtFile(e.target.files?.[0] || null);
                  setQuizErr((prev) => ({ ...prev, txtFile: '', server: '' }));
                }}
              />
              {quizErr.txtFile && <p className="field-error">{quizErr.txtFile}</p>}
            </div>
            {quizTxtFile && (
              <div className="form-group">
                <label htmlFor="qz-publish-on-import">Trạng thái sau khi tạo</label>
                <select
                  id="qz-publish-on-import"
                  value={String(quizForm.isPublished)}
                  onChange={(e) =>
                    setQuizForm((p) => ({ ...p, isPublished: e.target.value === 'true' }))
                  }
                >
                  <option value="false">Lưu nháp để rà soát trước</option>
                  <option value="true">Công bố ngay cho học sinh</option>
                </select>
              </div>
            )}
          </div>
          <p className="text-muted" style={{ marginTop: 0, marginBottom: 12, fontSize: 13 }}>
            Định dạng gợi ý trong file .txt: mỗi câu gồm <code>Câu 1: ...</code>, các dòng{' '}
            <code>A.</code> / <code>B.</code> / <code>C.</code> / <code>D.</code> và dòng{' '}
            <code>Đáp án: B</code> (hoặc đánh dấu <code>*B.</code>).
          </p>
          <button type="submit" className="btn-primary" disabled={creatingQuiz}>
            {creatingQuiz
              ? 'Đang xử lý...'
              : quizTxtFile
                ? '+ Tạo đề & Sinh câu hỏi từ .txt'
                : '+ Tạo bài kiểm tra'}
          </button>
        </form>
      </section>

      <section className="card">
        {loading && <LoadingState />}
        {!loading && error && <ErrorState message={error} onRetry={loadQuizzes} />}
        {!loading && !error && quizzes.length === 0 && <EmptyState message="Chưa có dữ liệu" />}

        {!loading && !error && quizzes.length > 0 && (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Tiêu đề</th>
                    <th>Thời lượng</th>
                    <th>Số câu hỏi</th>
                    <th>Trạng thái</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {quizzes.map((qz) => (
                    <tr key={qz.id}>
                      <td>{qz.title}</td>
                      <td>{qz.durationMinutes} phút</td>
                      <td>{qz._count?.questions ?? 0}</td>
                      <td>
                        <span className={`badge ${qz.isPublished ? 'badge-success' : 'badge-warning'}`}>
                          {qz.isPublished ? 'Đã công bố' : 'Nháp'}
                        </span>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => {
                              setSelectedQuiz(qz);
                              setAttPage(1);
                              loadQuizDetail(qz.id);
                            }}
                          >
                            Câu hỏi & Kết quả
                          </button>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => handleTogglePublish(qz)}
                          >
                            {qz.isPublished ? 'Ẩn bài' : 'Công bố'}
                          </button>
                          <button
                            type="button"
                            className="btn-danger-outline"
                            onClick={() => handleDeleteQuiz(qz)}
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

      {selectedQuiz && quizDetail && (
        <section className="card">
          <div className="page-header">
            <h2>Ngân hàng câu hỏi – {quizDetail.title}</h2>
            <button type="button" className="btn-outline" onClick={() => setSelectedQuiz(null)}>
              Đóng
            </button>
          </div>

          <form
            onSubmit={handleBulkImportQuestions}
            style={{
              marginTop: '14px',
              padding: '16px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--color-primary-soft)',
              border: '1px solid #bfdbfe',
            }}
          >
            <div className="page-header" style={{ marginBottom: 10 }}>
              <h3 style={{ margin: 0, fontSize: 16 }}>Nhập hàng loạt câu hỏi từ tệp .txt</h3>
              <button type="button" className="btn-outline" onClick={downloadSampleTxt}>
                Tải file .txt mẫu
              </button>
            </div>

            {bulkError && (
              <div className="alert-error" role="alert">
                {bulkError}
              </div>
            )}

            <div className="form-group">
              <label htmlFor="qz-bulk-file">Chọn tệp .txt (hoặc dán nội dung ở khung dưới)</label>
              <input
                ref={bulkFileInputRef}
                id="qz-bulk-file"
                type="file"
                accept=".txt,text/plain"
                onChange={(e) => {
                  setBulkTxtFile(e.target.files?.[0] || null);
                  setBulkError('');
                }}
              />
            </div>

            <div className="form-group">
              <label htmlFor="qz-bulk-raw">Hoặc dán trực tiếp nội dung câu hỏi</label>
              <textarea
                id="qz-bulk-raw"
                rows={4}
                value={bulkRawText}
                onChange={(e) => {
                  setBulkRawText(e.target.value);
                  setBulkError('');
                }}
                placeholder={'Câu 1: ...\nA. ...\nB. ...\nC. ...\nD. ...\nĐáp án: A'}
              />
            </div>

            <button type="submit" className="btn-primary" disabled={importingBulk}>
              {importingBulk ? 'Đang nhập câu hỏi...' : '+ Nhập bộ câu hỏi từ .txt'}
            </button>
          </form>

          <form onSubmit={handleAddQuestion} style={{ marginTop: '16px' }} noValidate>
            <h3 style={{ margin: '0 0 10px', fontSize: 16 }}>Hoặc thêm từng câu hỏi thủ công</h3>
            <div className="form-group">
              <label htmlFor="q-content">Nội dung câu hỏi</label>
              <textarea
                id="q-content"
                rows={2}
                value={qForm.content}
                onChange={(e) => setQForm((p) => ({ ...p, content: e.target.value }))}
                className={qErr.content ? 'input-error' : ''}
              />
              {qErr.content && <p className="field-error">{qErr.content}</p>}
            </div>

            <div className="form-grid">
              {['A', 'B', 'C', 'D'].map((opt) => {
                const key = `option${opt}`;
                return (
                  <div className="form-group" key={opt}>
                    <label htmlFor={`q-${key}`}>Đáp án {opt}</label>
                    <input
                      id={`q-${key}`}
                      value={qForm[key]}
                      onChange={(e) => setQForm((p) => ({ ...p, [key]: e.target.value }))}
                      className={qErr[key] ? 'input-error' : ''}
                    />
                    {qErr[key] && <p className="field-error">{qErr[key]}</p>}
                  </div>
                );
              })}
              <div className="form-group">
                <label htmlFor="q-correct">Đáp án đúng</label>
                <select
                  id="q-correct"
                  value={qForm.correctOption}
                  onChange={(e) => setQForm((p) => ({ ...p, correctOption: e.target.value }))}
                >
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                  <option value="D">D</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn-primary">
              + Thêm câu hỏi
            </button>
          </form>

          <div className="page-stack" style={{ marginTop: '16px' }}>
            {(quizDetail.questions || []).map((q, idx) => (
              <div key={q.id} className="card" style={{ backgroundColor: 'var(--color-bg)' }}>
                <div className="page-header">
                  <strong>
                    Câu {idx + 1}: {q.content}
                  </strong>
                  <button
                    type="button"
                    className="btn-danger-outline"
                    onClick={() => handleDeleteQuestion(q.id)}
                  >
                    Xóa
                  </button>
                </div>
                <p style={{ margin: '8px 0 0' }}>
                  A. {q.optionA} | B. {q.optionB} | C. {q.optionC} | D. {q.optionD} —{' '}
                  <strong>Đáp án đúng: {q.correctOption}</strong>
                </p>
              </div>
            ))}
          </div>

          <h3 style={{ marginTop: '20px' }}>Kết quả làm bài của học sinh</h3>
          {attempts.length === 0 ? (
            <EmptyState message="Chưa có học sinh nào làm bài kiểm tra này." />
          ) : (
            <>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Học sinh</th>
                      <th>Trạng thái</th>
                      <th>Số câu đúng</th>
                      <th>Điểm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.map((a) => (
                      <tr key={a.id}>
                        <td>{a.student?.fullName}</td>
                        <td>{a.status === 'SUBMITTED' ? 'Đã nộp' : 'Đang làm'}</td>
                        <td>
                          {a.correctCount} / {a.totalQuestions}
                        </td>
                        <td>{a.score ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={attMeta} onPageChange={setAttPage} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
