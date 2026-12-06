import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import {
  getMySubmissionApi,
  removeMySubmissionFileApi,
  submitAssignmentApi,
} from '../../api/studentApi';
import {
  downloadMaterialApi,
  downloadSubmissionApi,
  getCourseAssignmentsApi,
  getCourseDetailApi,
  getCourseLessonsApi,
  getCourseMaterialsApi,
  getCourseQuizzesApi,
} from '../../api/teacherApi';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';

const ALLOWED_EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.png', '.jpg', '.jpeg', '.zip',
];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function isSafeHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\/.+/i.test(url.trim());
}

export default function StudentCourseDetailPage() {
  const { courseId } = useParams();
  const { showSuccess, showError } = useToast();

  const [course, setCourse] = useState(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState('');
  const [activeTab, setActiveTab] = useState('lessons');

  const [lessons, setLessons] = useState([]);
  const [lessonMeta, setLessonMeta] = useState(null);
  const [lessonPage, setLessonPage] = useState(1);
  const [lessonLoading, setLessonLoading] = useState(true);
  const [lessonError, setLessonError] = useState('');

  const [materials, setMaterials] = useState([]);
  const [materialMeta, setMaterialMeta] = useState(null);
  const [materialPage, setMaterialPage] = useState(1);
  const [materialLoading, setMaterialLoading] = useState(true);
  const [materialError, setMaterialError] = useState('');

  const [assignments, setAssignments] = useState([]);
  const [assignMeta, setAssignMeta] = useState(null);
  const [assignPage, setAssignPage] = useState(1);
  const [assignLoading, setAssignLoading] = useState(true);
  const [assignError, setAssignError] = useState('');

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [mySubmission, setMySubmission] = useState(null);
  const [subContent, setSubContent] = useState('');
  const [subFile, setSubFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [removingFile, setRemovingFile] = useState(false);
  const fileInputRef = useRef(null);
  const submissionBoxRef = useRef(null);

  const [quizzes, setQuizzes] = useState([]);
  const [quizMeta, setQuizMeta] = useState(null);
  const [quizPage, setQuizPage] = useState(1);
  const [quizLoading, setQuizLoading] = useState(true);
  const [quizError, setQuizError] = useState('');

  const loadCourse = useCallback(async () => {
    setCourseLoading(true);
    setCourseError('');
    try {
      setCourse(await getCourseDetailApi(courseId));
    } catch (err) {
      setCourseError(extractErrorMessage(err, 'Không thể tải thông tin khóa học.'));
    } finally {
      setCourseLoading(false);
    }
  }, [courseId]);

  const loadLessons = useCallback(async () => {
    setLessonLoading(true);
    setLessonError('');
    try {
      const res = await getCourseLessonsApi(courseId, { page: lessonPage, limit: 10 });
      setLessons(res.data || []);
      setLessonMeta(res.meta);
    } catch (err) {
      setLessonError(extractErrorMessage(err, 'Không thể tải bài giảng.'));
    } finally {
      setLessonLoading(false);
    }
  }, [courseId, lessonPage]);

  const loadMaterials = useCallback(async () => {
    setMaterialLoading(true);
    setMaterialError('');
    try {
      const res = await getCourseMaterialsApi(courseId, { page: materialPage, limit: 10 });
      setMaterials(res.data || []);
      setMaterialMeta(res.meta);
    } catch (err) {
      setMaterialError(extractErrorMessage(err, 'Không thể tải tài liệu.'));
    } finally {
      setMaterialLoading(false);
    }
  }, [courseId, materialPage]);

  const loadAssignments = useCallback(async () => {
    setAssignLoading(true);
    setAssignError('');
    try {
      const res = await getCourseAssignmentsApi(courseId, { page: assignPage, limit: 10 });
      setAssignments(res.data || []);
      setAssignMeta(res.meta);
    } catch (err) {
      setAssignError(extractErrorMessage(err, 'Không thể tải bài tập.'));
    } finally {
      setAssignLoading(false);
    }
  }, [courseId, assignPage]);

  const loadQuizzes = useCallback(async () => {
    setQuizLoading(true);
    setQuizError('');
    try {
      const res = await getCourseQuizzesApi(courseId, { page: quizPage, limit: 10 });
      setQuizzes(res.data || []);
      setQuizMeta(res.meta);
    } catch (err) {
      setQuizError(extractErrorMessage(err, 'Không thể tải bài kiểm tra.'));
    } finally {
      setQuizLoading(false);
    }
  }, [courseId, quizPage]);

  useEffect(() => {
    loadCourse();
  }, [loadCourse]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  useEffect(() => {
    loadQuizzes();
  }, [loadQuizzes]);

  function handleClearSelectedFile() {
    setSubFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  function handleSelectFile(e) {
    const picked = e.target.files?.[0] || null;
    if (!picked) {
      setSubFile(null);
      return;
    }
    const lower = picked.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      showError('Định dạng tệp không hợp lệ. Chỉ chấp nhận PDF, Office, TXT, ảnh hoặc ZIP.');
      e.target.value = '';
      setSubFile(null);
      return;
    }
    if (picked.size > MAX_UPLOAD_BYTES) {
      showError('Dung lượng tệp tối đa là 10 MB.');
      e.target.value = '';
      setSubFile(null);
      return;
    }
    setSubFile(picked);
  }

  async function openSubmissionBox(assignment) {
    setSelectedAssignment(assignment);
    handleClearSelectedFile();
    requestAnimationFrame(() => {
      submissionBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    try {
      const existing = await getMySubmissionApi(assignment.id);
      setMySubmission(existing);
      setSubContent(existing?.content || '');
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể tải bài nộp của bạn.'));
    }
  }

  async function handleSubmitAssignment(e) {
    e.preventDefault();
    const hasExistingFile = Boolean(mySubmission?.storedFileName);
    if (!subContent.trim() && !subFile && !hasExistingFile) {
      showError('Vui lòng nhập nội dung bài làm hoặc chọn tệp đính kèm.');
      return;
    }
    if (subFile) {
      const lower = subFile.name.toLowerCase();
      if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
        showError('Định dạng tệp không hợp lệ.');
        return;
      }
      if (subFile.size > MAX_UPLOAD_BYTES) {
        showError('Dung lượng tệp tối đa là 10 MB.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('content', subContent.trim());
      if (subFile) fd.append('file', subFile);
      const saved = await submitAssignmentApi(selectedAssignment.id, fd);
      setMySubmission(saved);
      setSubContent(saved?.content || '');
      handleClearSelectedFile();
      showSuccess('Nộp bài tập thành công.');
      loadAssignments();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể nộp bài tập.'));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRemoveSubmittedFile() {
    if (!selectedAssignment || !mySubmission?.storedFileName) return;
    if (!window.confirm(`Bạn có chắc muốn gỡ tệp "${mySubmission.fileName}" khỏi bài nộp?`)) {
      return;
    }
    setRemovingFile(true);
    try {
      const updated = await removeMySubmissionFileApi(selectedAssignment.id);
      setMySubmission(updated);
      showSuccess('Đã gỡ tệp đính kèm khỏi bài nộp.');
      loadAssignments();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể gỡ tệp đính kèm.'));
    } finally {
      setRemovingFile(false);
    }
  }

  if (courseLoading) return <LoadingState message="Đang tải khóa học..." />;
  if (courseError) return <ErrorState message={courseError} onRetry={loadCourse} />;

  const isOverdue = selectedAssignment && Date.now() > new Date(selectedAssignment.dueDate).getTime();

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <Link to="/student/courses" className="text-muted" style={{ textDecoration: 'none' }}>
            ← Quay lại khóa học của tôi
          </Link>
          <h1 style={{ marginTop: '6px' }}>{course?.title}</h1>
          <p className="text-muted" style={{ margin: '4px 0 0' }}>
            Lớp {course?.class?.name} · Môn {course?.subject?.name} · GV: {course?.teacher?.fullName}
          </p>
        </div>

        <div className="tab-group">
          <button
            type="button"
            className={activeTab === 'lessons' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setActiveTab('lessons')}
          >
            Bài giảng
          </button>
          <button
            type="button"
            className={activeTab === 'materials' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setActiveTab('materials')}
          >
            Tài liệu
          </button>
          <button
            type="button"
            className={activeTab === 'assignments' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setActiveTab('assignments')}
          >
            Bài tập
          </button>
          <button
            type="button"
            className={activeTab === 'quizzes' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setActiveTab('quizzes')}
          >
            Kiểm tra
          </button>
        </div>
      </div>

      {activeTab === 'lessons' && (
        <section className="card">
          {lessonLoading && <LoadingState />}
          {!lessonLoading && lessonError && <ErrorState message={lessonError} onRetry={loadLessons} />}
          {!lessonLoading && !lessonError && lessons.length === 0 && (
            <EmptyState message="Chưa có dữ liệu" />
          )}
          {!lessonLoading && !lessonError && lessons.length > 0 && (
            <>
              <div className="page-stack">
                {lessons.map((item) => (
                  <article key={item.id} className="card" style={{ backgroundColor: 'var(--color-bg)' }}>
                    <h3 style={{ marginTop: 0 }}>
                      Bài {item.orderIndex}: {item.title}
                    </h3>
                    <p style={{ whiteSpace: 'pre-wrap' }}>{item.content}</p>
                    {isSafeHttpUrl(item.videoUrl) && (
                      <p>
                        Video bài giảng:{' '}
                        <a href={item.videoUrl} target="_blank" rel="noopener noreferrer">
                          Mở liên kết video
                        </a>
                      </p>
                    )}
                  </article>
                ))}
              </div>
              <Pagination meta={lessonMeta} onPageChange={setLessonPage} />
            </>
          )}
        </section>
      )}

      {activeTab === 'materials' && (
        <section className="card">
          {materialLoading && <LoadingState />}
          {!materialLoading && materialError && (
            <ErrorState message={materialError} onRetry={loadMaterials} />
          )}
          {!materialLoading && !materialError && materials.length === 0 && (
            <EmptyState message="Chưa có dữ liệu" />
          )}
          {!materialLoading && !materialError && materials.length > 0 && (
            <>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Tên tài liệu</th>
                      <th>Tệp đính kèm</th>
                      <th>Dung lượng</th>
                      <th>Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {materials.map((mat) => (
                      <tr key={mat.id}>
                        <td>{mat.title}</td>
                        <td>{mat.fileName}</td>
                        <td>{Math.max(1, Math.round(mat.fileSize / 1024))} KB</td>
                        <td>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() =>
                              downloadMaterialApi(mat.id, mat.fileName).catch((err) =>
                                showError(extractErrorMessage(err, 'Không thể tải xuống tài liệu.')),
                              )
                            }
                          >
                            Tải xuống
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={materialMeta} onPageChange={setMaterialPage} />
            </>
          )}
        </section>
      )}

      {activeTab === 'assignments' && (
        <>
          <section className="card">
            {assignLoading && <LoadingState />}
            {!assignLoading && assignError && (
              <ErrorState message={assignError} onRetry={loadAssignments} />
            )}
            {!assignLoading && !assignError && assignments.length === 0 && (
              <EmptyState message="Chưa có dữ liệu" />
            )}
            {!assignLoading && !assignError && assignments.length > 0 && (
              <>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Tiêu đề bài tập</th>
                        <th>Hạn nộp</th>
                        <th>Điểm tối đa</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((item) => (
                        <tr key={item.id}>
                          <td>{item.title}</td>
                          <td>{new Date(item.dueDate).toLocaleString('vi-VN')}</td>
                          <td>{item.maxScore}</td>
                          <td>
                            <button
                              type="button"
                              className="btn-primary"
                              onClick={() => openSubmissionBox(item)}
                            >
                              Chi tiết & Nộp bài
                            </button>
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

          {selectedAssignment && (
            <section ref={submissionBoxRef} className="card card-accent-blue">
              <div className="page-header">
                <h2>{selectedAssignment.title}</h2>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setSelectedAssignment(null)}
                >
                  Đóng
                </button>
              </div>
              <p style={{ whiteSpace: 'pre-wrap' }}>{selectedAssignment.description}</p>
              <p className="text-muted">
                Hạn nộp: {new Date(selectedAssignment.dueDate).toLocaleString('vi-VN')}
              </p>

              {mySubmission && (
                <div className="card" style={{ marginBottom: '16px', backgroundColor: 'var(--color-bg)' }}>
                  <h3 style={{ marginTop: 0 }}>Bài nộp của bạn</h3>
                  <p>
                    Trạng thái:{' '}
                    {mySubmission.score !== null && mySubmission.score !== undefined ? (
                      <span className="badge badge-success">
                        Đã chấm: {mySubmission.score} / {selectedAssignment.maxScore}
                      </span>
                    ) : (
                      <span className="badge badge-warning">Đã nộp, chờ chấm</span>
                    )}
                  </p>
                  {mySubmission.feedback && <p>Nhận xét của giáo viên: {mySubmission.feedback}</p>}
                  {mySubmission.storedFileName && (
                    <div className="file-selected-chip">
                      <div className="file-selected-meta">
                        <strong>Tệp đã nộp: {mySubmission.fileName}</strong>
                        {mySubmission.fileSize ? (
                          <span> · {Math.max(1, Math.round(mySubmission.fileSize / 1024))} KB</span>
                        ) : null}
                      </div>
                      <div className="table-actions">
                        <button
                          type="button"
                          className="btn-outline"
                          onClick={() =>
                            downloadSubmissionApi(mySubmission.id, mySubmission.fileName).catch((err) =>
                              showError(extractErrorMessage(err, 'Không thể tải tệp bài nộp.')),
                            )
                          }
                        >
                          Tải lại tệp
                        </button>
                        {!isOverdue &&
                          (mySubmission.score === null || mySubmission.score === undefined) && (
                            <button
                              type="button"
                              className="btn-danger-outline"
                              disabled={removingFile}
                              onClick={handleRemoveSubmittedFile}
                            >
                              {removingFile ? 'Đang gỡ...' : 'Gỡ tệp đã nộp'}
                            </button>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {isOverdue ? (
                <p className="alert-error">Bài tập này đã hết hạn nộp.</p>
              ) : (
                <form onSubmit={handleSubmitAssignment}>
                  <div className="form-group">
                    <label htmlFor="sub-content">Nội dung bài làm</label>
                    <textarea
                      id="sub-content"
                      rows={4}
                      value={subContent}
                      onChange={(e) => setSubContent(e.target.value)}
                      placeholder="Nhập câu trả lời hoặc ghi chú bài nộp..."
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="sub-file">Tệp đính kèm (tùy chọn, tối đa 10 MB)</label>
                    <input
                      ref={fileInputRef}
                      id="sub-file"
                      type="file"
                      accept={ALLOWED_EXTENSIONS.join(',')}
                      onChange={handleSelectFile}
                    />
                    {subFile && (
                      <div className="file-selected-chip" style={{ marginTop: 10 }}>
                        <div className="file-selected-meta">
                          <strong>{subFile.name}</strong>
                          <span> · {Math.max(1, Math.round(subFile.size / 1024))} KB</span>
                        </div>
                        <button
                          type="button"
                          className="btn-danger-outline"
                          onClick={handleClearSelectedFile}
                        >
                          Gỡ tệp
                        </button>
                      </div>
                    )}
                  </div>
                  <button type="submit" className="btn-primary" disabled={submitting}>
                    {submitting ? 'Đang nộp bài...' : mySubmission ? 'Cập nhật bài nộp' : 'Nộp bài'}
                  </button>
                </form>
              )}
            </section>
          )}
        </>
      )}

      {activeTab === 'quizzes' && (
        <section className="card">
          {quizLoading && <LoadingState />}
          {!quizLoading && quizError && <ErrorState message={quizError} onRetry={loadQuizzes} />}
          {!quizLoading && !quizError && quizzes.length === 0 && (
            <EmptyState message="Chưa có dữ liệu" />
          )}
          {!quizLoading && !quizError && quizzes.length > 0 && (
            <>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Bài kiểm tra</th>
                      <th>Thời lượng</th>
                      <th>Số câu hỏi</th>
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
                          <Link to={`/student/quizzes/${qz.id}`} className="btn-primary link-btn">
                            Làm bài kiểm tra
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={quizMeta} onPageChange={setQuizPage} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
