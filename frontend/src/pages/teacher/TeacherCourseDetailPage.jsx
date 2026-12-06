import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { extractErrorMessage } from '../../api/axiosClient';
import {
  createAssignmentApi,
  createLessonApi,
  deleteAssignmentApi,
  deleteLessonApi,
  deleteMaterialApi,
  downloadMaterialApi,
  downloadSubmissionApi,
  getAssignmentSubmissionsApi,
  getCourseAssignmentsApi,
  getCourseDetailApi,
  getCourseLessonsApi,
  getCourseMaterialsApi,
  getCourseStudentsProgressApi,
  gradeSubmissionApi,
  updateAssignmentApi,
  updateLessonApi,
  uploadMaterialApi,
} from '../../api/teacherApi';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';
import TeacherQuizTab from './TeacherQuizTab';

const ALLOWED_EXTENSIONS = [
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.png', '.jpg', '.jpeg', '.zip',
];
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

function isSafeHttpUrl(url) {
  return typeof url === 'string' && /^https?:\/\/.+/i.test(url.trim());
}

function toDatetimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
}

export default function TeacherCourseDetailPage() {
  const { courseId } = useParams();
  const { showSuccess, showError } = useToast();

  const [course, setCourse] = useState(null);
  const [courseLoading, setCourseLoading] = useState(true);
  const [courseError, setCourseError] = useState('');
  const [activeTab, setActiveTab] = useState('lessons');

  // Lessons state
  const [lessons, setLessons] = useState([]);
  const [lessonMeta, setLessonMeta] = useState(null);
  const [lessonPage, setLessonPage] = useState(1);
  const [lessonLoading, setLessonLoading] = useState(true);
  const [lessonError, setLessonError] = useState('');
  const [editingLesson, setEditingLesson] = useState(null);
  const [lessonForm, setLessonForm] = useState({ title: '', content: '', videoUrl: '', orderIndex: '' });
  const [lessonFormErr, setLessonFormErr] = useState({});

  // Materials state
  const [materials, setMaterials] = useState([]);
  const [materialMeta, setMaterialMeta] = useState(null);
  const [materialPage, setMaterialPage] = useState(1);
  const [materialLoading, setMaterialLoading] = useState(true);
  const [materialError, setMaterialError] = useState('');
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialFile, setMaterialFile] = useState(null);
  const [materialUploading, setMaterialUploading] = useState(false);

  // Assignments & Submissions state
  const [assignments, setAssignments] = useState([]);
  const [assignMeta, setAssignMeta] = useState(null);
  const [assignPage, setAssignPage] = useState(1);
  const [assignLoading, setAssignLoading] = useState(true);
  const [assignError, setAssignError] = useState('');
  const [editingAssign, setEditingAssign] = useState(null);
  const [assignForm, setAssignForm] = useState({
    title: '',
    description: '',
    dueDate: '',
    maxScore: '10',
  });
  const [assignFormErr, setAssignFormErr] = useState({});

  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [subMeta, setSubMeta] = useState(null);
  const [subPage, setSubPage] = useState(1);
  const [subLoading, setSubLoading] = useState(false);
  const [subError, setSubError] = useState('');
  const [gradingSub, setGradingSub] = useState(null);
  const [gradeForm, setGradeForm] = useState({ score: '', feedback: '' });

  // Class progress state
  const [progressList, setProgressList] = useState([]);
  const [progressMeta, setProgressMeta] = useState(null);
  const [progressPage, setProgressPage] = useState(1);
  const [progressLoading, setProgressLoading] = useState(false);

  const loadCourse = useCallback(async () => {
    setCourseLoading(true);
    setCourseError('');
    try {
      const data = await getCourseDetailApi(courseId);
      setCourse(data);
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
      setLessonError(extractErrorMessage(err, 'Không thể tải danh sách bài giảng.'));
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
      setMaterialError(extractErrorMessage(err, 'Không thể tải danh sách tài liệu.'));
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
      setAssignError(extractErrorMessage(err, 'Không thể tải danh sách bài tập.'));
    } finally {
      setAssignLoading(false);
    }
  }, [courseId, assignPage]);

  const loadSubmissions = useCallback(async () => {
    if (!selectedAssignment) return;
    setSubLoading(true);
    setSubError('');
    try {
      const res = await getAssignmentSubmissionsApi(selectedAssignment.id, { page: subPage, limit: 10 });
      setSubmissions(res.data || []);
      setSubMeta(res.meta);
    } catch (err) {
      setSubError(extractErrorMessage(err, 'Không thể tải danh sách bài nộp.'));
    } finally {
      setSubLoading(false);
    }
  }, [selectedAssignment, subPage]);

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
    loadSubmissions();
  }, [loadSubmissions]);

  useEffect(() => {
    if (activeTab !== 'progress') return;
    setProgressLoading(true);
    getCourseStudentsProgressApi(courseId, { page: progressPage, limit: 10 })
      .then((res) => {
        setProgressList(res.data || []);
        setProgressMeta(res.meta);
      })
      .catch(() => setProgressList([]))
      .finally(() => setProgressLoading(false));
  }, [activeTab, courseId, progressPage]);

  function resetLessonForm() {
    setEditingLesson(null);
    setLessonForm({ title: '', content: '', videoUrl: '', orderIndex: '' });
    setLessonFormErr({});
  }

  async function handleSaveLesson(e) {
    e.preventDefault();
    const errs = {};
    if (lessonForm.title.trim().length < 2) errs.title = 'Tiêu đề bài giảng tối thiểu 2 ký tự.';
    if (!lessonForm.content.trim()) errs.content = 'Vui lòng nhập nội dung bài giảng.';
    if (lessonForm.videoUrl.trim() && !isSafeHttpUrl(lessonForm.videoUrl)) {
      errs.videoUrl = 'Liên kết video phải bắt đầu bằng http:// hoặc https://.';
    }
    setLessonFormErr(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      const payload = {
        title: lessonForm.title.trim(),
        content: lessonForm.content.trim(),
        videoUrl: lessonForm.videoUrl.trim(),
        ...(lessonForm.orderIndex ? { orderIndex: Number(lessonForm.orderIndex) } : {}),
      };
      if (editingLesson) {
        await updateLessonApi(editingLesson.id, payload);
        showSuccess('Cập nhật bài giảng thành công.');
      } else {
        await createLessonApi(courseId, payload);
        showSuccess('Thêm bài giảng thành công.');
      }
      resetLessonForm();
      loadLessons();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể lưu bài giảng.'));
    }
  }

  async function handleDeleteLesson(id) {
    try {
      await deleteLessonApi(id);
      showSuccess('Đã xóa bài giảng.');
      loadLessons();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa bài giảng.'));
    }
  }

  async function handleUploadMaterial(e) {
    e.preventDefault();
    if (materialTitle.trim().length < 2) {
      showError('Tên tài liệu tối thiểu 2 ký tự.');
      return;
    }
    if (!materialFile) {
      showError('Vui lòng chọn tệp để tải lên.');
      return;
    }
    const lowerName = materialFile.name.toLowerCase();
    const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasValidExt) {
      showError('Định dạng tệp không hợp lệ. Chỉ hỗ trợ PDF, Office, TXT, ảnh hoặc ZIP.');
      return;
    }
    if (materialFile.size > MAX_UPLOAD_BYTES) {
      showError('Dung lượng tệp tối đa là 10 MB.');
      return;
    }

    setMaterialUploading(true);
    try {
      const formData = new FormData();
      formData.append('title', materialTitle.trim());
      formData.append('file', materialFile);
      await uploadMaterialApi(courseId, formData);
      showSuccess('Tải lên tài liệu thành công.');
      setMaterialTitle('');
      setMaterialFile(null);
      e.target.reset();
      loadMaterials();
    } catch (err) {
      showError(extractErrorMessage(err, 'Tải lên tài liệu thất bại.'));
    } finally {
      setMaterialUploading(false);
    }
  }

  async function handleDeleteMaterial(id) {
    try {
      await deleteMaterialApi(id);
      showSuccess('Đã xóa tài liệu.');
      loadMaterials();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa tài liệu.'));
    }
  }

  function resetAssignForm() {
    setEditingAssign(null);
    setAssignForm({ title: '', description: '', dueDate: '', maxScore: '10' });
    setAssignFormErr({});
  }

  async function handleSaveAssignment(e) {
    e.preventDefault();
    const errs = {};
    if (assignForm.title.trim().length < 2) errs.title = 'Tiêu đề bài tập tối thiểu 2 ký tự.';
    if (!assignForm.description.trim()) errs.description = 'Vui lòng nhập yêu cầu bài tập.';
    if (!assignForm.dueDate) errs.dueDate = 'Vui lòng chọn hạn nộp.';
    setAssignFormErr(errs);
    if (Object.keys(errs).length > 0) return;

    try {
      const payload = {
        title: assignForm.title.trim(),
        description: assignForm.description.trim(),
        dueDate: new Date(assignForm.dueDate).toISOString(),
        maxScore: Number(assignForm.maxScore) || 10,
      };
      if (editingAssign) {
        await updateAssignmentApi(editingAssign.id, payload);
        showSuccess('Cập nhật bài tập thành công.');
      } else {
        await createAssignmentApi(courseId, payload);
        showSuccess('Giao bài tập mới thành công.');
      }
      resetAssignForm();
      loadAssignments();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể lưu bài tập.'));
    }
  }

  async function handleDeleteAssignment(id) {
    try {
      await deleteAssignmentApi(id);
      showSuccess('Đã xóa bài tập.');
      if (selectedAssignment?.id === id) setSelectedAssignment(null);
      loadAssignments();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa bài tập.'));
    }
  }

  async function handleGradeSubmission(e) {
    e.preventDefault();
    const score = Number(gradeForm.score);
    const maxScore = Number(selectedAssignment?.maxScore || 10);
    if (Number.isNaN(score) || score < 0 || score > maxScore) {
      showError(`Điểm phải nằm trong khoảng 0 đến ${maxScore}.`);
      return;
    }

    try {
      await gradeSubmissionApi(gradingSub.id, {
        score,
        feedback: gradeForm.feedback.trim(),
      });
      showSuccess('Đã chấm điểm bài nộp thành công.');
      setGradingSub(null);
      loadSubmissions();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể lưu điểm bài nộp.'));
    }
  }

  if (courseLoading) return <LoadingState message="Đang tải khóa học..." />;
  if (courseError) return <ErrorState message={courseError} onRetry={loadCourse} />;

  return (
    <div className="page-stack">
      <div className="page-header">
        <div>
          <Link to="/teacher/courses" className="text-muted" style={{ textDecoration: 'none' }}>
            ← Quay lại danh sách khóa học
          </Link>
          <h1 style={{ marginTop: '6px' }}>{course?.title}</h1>
          <p className="text-muted" style={{ margin: '4px 0 0' }}>
            Lớp {course?.class?.name} · Môn {course?.subject?.name}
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
            Bài tập & Chấm điểm
          </button>
          <button
            type="button"
            className={activeTab === 'quizzes' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setActiveTab('quizzes')}
          >
            Kiểm tra trắc nghiệm
          </button>
          <button
            type="button"
            className={activeTab === 'progress' ? 'btn-primary' : 'btn-outline'}
            onClick={() => setActiveTab('progress')}
          >
            Tiến độ lớp
          </button>
        </div>
      </div>

      {activeTab === 'lessons' && (
        <>
          <section className="card">
            <h2>{editingLesson ? 'Cập nhật bài giảng' : 'Thêm bài giảng mới'}</h2>
            <form onSubmit={handleSaveLesson} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="l-title">Tiêu đề bài giảng</label>
                  <input
                    id="l-title"
                    value={lessonForm.title}
                    onChange={(e) => setLessonForm((p) => ({ ...p, title: e.target.value }))}
                    className={lessonFormErr.title ? 'input-error' : ''}
                  />
                  {lessonFormErr.title && <p className="field-error">{lessonFormErr.title}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="l-video">Liên kết video (tùy chọn)</label>
                  <input
                    id="l-video"
                    value={lessonForm.videoUrl}
                    onChange={(e) => setLessonForm((p) => ({ ...p, videoUrl: e.target.value }))}
                    placeholder="https://..."
                    className={lessonFormErr.videoUrl ? 'input-error' : ''}
                  />
                  {lessonFormErr.videoUrl && <p className="field-error">{lessonFormErr.videoUrl}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="l-order">Thứ tự</label>
                  <input
                    id="l-order"
                    type="number"
                    min="1"
                    value={lessonForm.orderIndex}
                    onChange={(e) => setLessonForm((p) => ({ ...p, orderIndex: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="l-content">Nội dung bài giảng</label>
                <textarea
                  id="l-content"
                  rows={4}
                  value={lessonForm.content}
                  onChange={(e) => setLessonForm((p) => ({ ...p, content: e.target.value }))}
                  className={lessonFormErr.content ? 'input-error' : ''}
                />
                {lessonFormErr.content && <p className="field-error">{lessonFormErr.content}</p>}
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingLesson ? 'Lưu bài giảng' : '+ Thêm bài giảng'}
                </button>
                {editingLesson && (
                  <button type="button" className="btn-outline" onClick={resetLessonForm}>
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </section>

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
                      <div className="page-header">
                        <h3>
                          Bài {item.orderIndex}: {item.title}
                        </h3>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => {
                              setEditingLesson(item);
                              setLessonForm({
                                title: item.title,
                                content: item.content,
                                videoUrl: item.videoUrl || '',
                                orderIndex: String(item.orderIndex),
                              });
                            }}
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            className="btn-outline"
                            onClick={() => handleDeleteLesson(item.id)}
                          >
                            Xóa
                          </button>
                        </div>
                      </div>
                      <p style={{ whiteSpace: 'pre-wrap' }}>{item.content}</p>
                      {isSafeHttpUrl(item.videoUrl) && (
                        <p>
                          Video:{' '}
                          <a href={item.videoUrl} target="_blank" rel="noopener noreferrer">
                            {item.videoUrl}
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
        </>
      )}

      {activeTab === 'materials' && (
        <>
          <section className="card">
            <h2>Tải lên tài liệu học tập</h2>
            <form onSubmit={handleUploadMaterial}>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="m-title">Tên tài liệu</label>
                  <input
                    id="m-title"
                    value={materialTitle}
                    onChange={(e) => setMaterialTitle(e.target.value)}
                    placeholder="Ví dụ: Đề cương ôn tập chương 1"
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="m-file">Chọn tệp (tối đa 10 MB)</label>
                  <input
                    id="m-file"
                    type="file"
                    accept={ALLOWED_EXTENSIONS.join(',')}
                    onChange={(e) => setMaterialFile(e.target.files?.[0] || null)}
                  />
                </div>
              </div>
              <button type="submit" className="btn-primary" disabled={materialUploading}>
                {materialUploading ? 'Đang tải lên...' : '+ Tải lên tài liệu'}
              </button>
            </form>
          </section>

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
                        <th>Tên tệp gốc</th>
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
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn-outline"
                                onClick={() =>
                                  downloadMaterialApi(mat.id, mat.fileName).catch((err) =>
                                    showError(extractErrorMessage(err, 'Không thể tải tệp.')),
                                  )
                                }
                              >
                                Tải xuống
                              </button>
                              <button
                                type="button"
                                className="btn-outline"
                                onClick={() => handleDeleteMaterial(mat.id)}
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
                <Pagination meta={materialMeta} onPageChange={setMaterialPage} />
              </>
            )}
          </section>
        </>
      )}

      {activeTab === 'assignments' && (
        <>
          <section className="card">
            <h2>{editingAssign ? 'Cập nhật bài tập' : 'Giao bài tập mới'}</h2>
            <form onSubmit={handleSaveAssignment} noValidate>
              <div className="form-grid">
                <div className="form-group">
                  <label htmlFor="a-title">Tiêu đề bài tập</label>
                  <input
                    id="a-title"
                    value={assignForm.title}
                    onChange={(e) => setAssignForm((p) => ({ ...p, title: e.target.value }))}
                    className={assignFormErr.title ? 'input-error' : ''}
                  />
                  {assignFormErr.title && <p className="field-error">{assignFormErr.title}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="a-due">Hạn nộp</label>
                  <input
                    id="a-due"
                    type="datetime-local"
                    value={assignForm.dueDate}
                    onChange={(e) => setAssignForm((p) => ({ ...p, dueDate: e.target.value }))}
                    className={assignFormErr.dueDate ? 'input-error' : ''}
                  />
                  {assignFormErr.dueDate && <p className="field-error">{assignFormErr.dueDate}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="a-max">Điểm tối đa</label>
                  <input
                    id="a-max"
                    type="number"
                    min="1"
                    max="100"
                    value={assignForm.maxScore}
                    onChange={(e) => setAssignForm((p) => ({ ...p, maxScore: e.target.value }))}
                  />
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="a-desc">Mô tả yêu cầu</label>
                <textarea
                  id="a-desc"
                  rows={3}
                  value={assignForm.description}
                  onChange={(e) => setAssignForm((p) => ({ ...p, description: e.target.value }))}
                  className={assignFormErr.description ? 'input-error' : ''}
                />
                {assignFormErr.description && (
                  <p className="field-error">{assignFormErr.description}</p>
                )}
              </div>

              <div className="form-actions">
                <button type="submit" className="btn-primary">
                  {editingAssign ? 'Lưu bài tập' : '+ Giao bài tập'}
                </button>
                {editingAssign && (
                  <button type="button" className="btn-outline" onClick={resetAssignForm}>
                    Hủy sửa
                  </button>
                )}
              </div>
            </form>
          </section>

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
                        <th>Tiêu đề</th>
                        <th>Hạn nộp</th>
                        <th>Điểm tối đa</th>
                        <th>Số bài nộp</th>
                        <th>Thao tác</th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignments.map((item) => (
                        <tr key={item.id}>
                          <td>{item.title}</td>
                          <td>{new Date(item.dueDate).toLocaleString('vi-VN')}</td>
                          <td>{item.maxScore}</td>
                          <td>{item._count?.submissions ?? 0}</td>
                          <td>
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn-primary"
                                onClick={() => {
                                  setSelectedAssignment(item);
                                  setSubPage(1);
                                  setGradingSub(null);
                                }}
                              >
                                Xem & Chấm bài
                              </button>
                              <button
                                type="button"
                                className="btn-outline"
                                onClick={() => {
                                  setEditingAssign(item);
                                  setAssignForm({
                                    title: item.title,
                                    description: item.description,
                                    dueDate: toDatetimeLocalValue(item.dueDate),
                                    maxScore: String(item.maxScore),
                                  });
                                }}
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                className="btn-outline"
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

          {selectedAssignment && (
            <section className="card">
              <div className="page-header">
                <h2>Bài nộp – {selectedAssignment.title}</h2>
                <button
                  type="button"
                  className="btn-outline"
                  onClick={() => setSelectedAssignment(null)}
                >
                  Đóng
                </button>
              </div>

              {gradingSub && (
                <form
                  onSubmit={handleGradeSubmission}
                  className="card"
                  style={{ margin: '12px 0', backgroundColor: 'var(--color-bg)' }}
                >
                  <h3>Chấm bài: {gradingSub.student?.fullName}</h3>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{gradingSub.content || 'Không có nội dung văn bản.'}</p>
                  <div className="form-grid">
                    <div className="form-group">
                      <label htmlFor="g-score">
                        Điểm (0 – {selectedAssignment.maxScore})
                      </label>
                      <input
                        id="g-score"
                        type="number"
                        step="0.25"
                        min="0"
                        max={selectedAssignment.maxScore}
                        value={gradeForm.score}
                        onChange={(e) => setGradeForm((p) => ({ ...p, score: e.target.value }))}
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="g-fb">Nhận xét</label>
                      <input
                        id="g-fb"
                        value={gradeForm.feedback}
                        onChange={(e) => setGradeForm((p) => ({ ...p, feedback: e.target.value }))}
                      />
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn-primary">
                      Lưu điểm
                    </button>
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => setGradingSub(null)}
                    >
                      Hủy
                    </button>
                  </div>
                </form>
              )}

              {subLoading && <LoadingState />}
              {!subLoading && subError && <ErrorState message={subError} onRetry={loadSubmissions} />}
              {!subLoading && !subError && submissions.length === 0 && (
                <EmptyState message="Chưa có học sinh nào nộp bài." />
              )}

              {!subLoading && !subError && submissions.length > 0 && (
                <>
                  <div className="table-responsive">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Học sinh</th>
                          <th>Mã HS</th>
                          <th>Thời gian nộp</th>
                          <th>Điểm</th>
                          <th>Thao tác</th>
                        </tr>
                      </thead>
                      <tbody>
                        {submissions.map((sub) => (
                          <tr key={sub.id}>
                            <td>{sub.student?.fullName}</td>
                            <td>{sub.student?.studentProfile?.studentCode || '—'}</td>
                            <td>{new Date(sub.submittedAt).toLocaleString('vi-VN')}</td>
                            <td>
                              {sub.score !== null && sub.score !== undefined ? (
                                <span className="badge badge-success">{sub.score}</span>
                              ) : (
                                <span className="badge badge-warning">Chưa chấm</span>
                              )}
                            </td>
                            <td>
                              <div className="table-actions">
                                <button
                                  type="button"
                                  className="btn-primary"
                                  onClick={() => {
                                    setGradingSub(sub);
                                    setGradeForm({
                                      score: sub.score !== null && sub.score !== undefined ? String(sub.score) : '',
                                      feedback: sub.feedback || '',
                                    });
                                  }}
                                >
                                  Chấm điểm
                                </button>
                                {sub.storedFileName && (
                                  <button
                                    type="button"
                                    className="btn-outline"
                                    onClick={() =>
                                      downloadSubmissionApi(sub.id, sub.fileName).catch((err) =>
                                        showError(extractErrorMessage(err, 'Không thể tải tệp bài nộp.')),
                                      )
                                    }
                                  >
                                    Tải tệp
                                  </button>
                                )}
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
          )}
        </>
      )}

      {activeTab === 'quizzes' && <TeacherQuizTab courseId={courseId} />}

      {activeTab === 'progress' && (
        <section className="card">
          <h2>Thống kê điểm & tiến độ học sinh</h2>
          {progressLoading && <LoadingState />}
          {!progressLoading && progressList.length === 0 && (
            <EmptyState message="Chưa có dữ liệu" />
          )}
          {!progressLoading && progressList.length > 0 && (
            <>
              <div className="table-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Mã HS</th>
                      <th>Học sinh</th>
                      <th>Bài tập đã nộp</th>
                      <th>ĐTB Bài tập</th>
                      <th>Trắc nghiệm đã làm</th>
                      <th>ĐTB Trắc nghiệm</th>
                    </tr>
                  </thead>
                  <tbody>
                    {progressList.map((row) => (
                      <tr key={row.studentId}>
                        <td>{row.studentCode || '—'}</td>
                        <td>{row.fullName}</td>
                        <td>{row.submittedAssignments}</td>
                        <td>{row.averageAssignmentScore ?? '—'}</td>
                        <td>{row.completedQuizzes}</td>
                        <td>{row.averageQuizScore ?? '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={progressMeta} onPageChange={setProgressPage} />
            </>
          )}
        </section>
      )}
    </div>
  );
}
