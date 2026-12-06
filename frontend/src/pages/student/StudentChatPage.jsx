import { useCallback, useEffect, useRef, useState } from 'react';
import { extractErrorMessage } from '../../api/axiosClient';
import {
  createChatSessionApi,
  deleteChatSessionApi,
  getChatMessagesApi,
  getChatSessionsApi,
  sendChatMessageApi,
} from '../../api/chatApi';
import { getCoursesApi } from '../../api/teacherApi';
import { HeroBanner } from '../../components/DashboardWidgets';
import Pagination from '../../components/Pagination';
import { EmptyState, ErrorState, LoadingState } from '../../components/StateView';
import { useToast } from '../../context/ToastContext';

const MAX_MESSAGE_LENGTH = 1000;

export default function StudentChatPage() {
  const { showSuccess, showError } = useToast();
  const messagesEndRef = useRef(null);

  const [sessions, setSessions] = useState([]);
  const [sessionMeta, setSessionMeta] = useState(null);
  const [sessionPage, setSessionPage] = useState(1);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState('');

  const [courses, setCourses] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [activeSession, setActiveSession] = useState(null);

  const [messages, setMessages] = useState([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesError, setMessagesError] = useState('');

  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);
  const [aiErrorBanner, setAiErrorBanner] = useState('');

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError('');
    try {
      const res = await getChatSessionsApi({ page: sessionPage, limit: 10 });
      const items = res.data || [];
      setSessions(items);
      setSessionMeta(res.meta);
      setActiveSession((prev) => prev || items[0] || null);
    } catch (err) {
      setSessionsError(extractErrorMessage(err, 'Không thể tải danh sách phiên trò chuyện.'));
    } finally {
      setSessionsLoading(false);
    }
  }, [sessionPage]);

  const loadMessages = useCallback(async (sessionId) => {
    if (!sessionId) {
      setMessages([]);
      return;
    }
    setMessagesLoading(true);
    setMessagesError('');
    try {
      const res = await getChatMessagesApi(sessionId, { page: 1, limit: 50 });
      setMessages(res.data || []);
    } catch (err) {
      setMessagesError(extractErrorMessage(err, 'Không thể tải lịch sử trò chuyện.'));
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
    getCoursesApi({ limit: 50 })
      .then((res) => setCourses(res.data || []))
      .catch(() => setCourses([]));
  }, [loadSessions]);

  useEffect(() => {
    if (activeSession?.id) {
      loadMessages(activeSession.id);
    }
  }, [activeSession?.id, loadMessages]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function handleCreateSession() {
    try {
      const payload = {};
      if (selectedCourseId) payload.courseId = selectedCourseId;
      const created = await createChatSessionApi(payload);
      setActiveSession(created);
      setAiErrorBanner('');
      showSuccess('Đã tạo phiên trò chuyện mới.');
      loadSessions();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể tạo phiên trò chuyện mới.'));
    }
  }

  async function handleDeleteSession(sessionId) {
    try {
      await deleteChatSessionApi(sessionId);
      showSuccess('Đã xóa phiên trò chuyện.');
      if (activeSession?.id === sessionId) {
        setActiveSession(null);
        setMessages([]);
      }
      loadSessions();
    } catch (err) {
      showError(extractErrorMessage(err, 'Không thể xóa phiên trò chuyện.'));
    }
  }

  async function handleSendMessage(e) {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed) {
      showError('Vui lòng nhập câu hỏi.');
      return;
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      showError(`Câu hỏi tối đa ${MAX_MESSAGE_LENGTH} ký tự.`);
      return;
    }

    setSending(true);
    setAiErrorBanner('');
    let targetSession = activeSession;
    try {
      if (!targetSession) {
        const payload = {};
        if (selectedCourseId) payload.courseId = selectedCourseId;
        targetSession = await createChatSessionApi(payload);
        setActiveSession(targetSession);
      }

      const data = await sendChatMessageApi(targetSession.id, trimmed);
      setMessages((prev) => [...prev, data.userMessage, data.assistantMessage]);
      setInputText('');
      loadSessions();
    } catch (err) {
      const friendly = extractErrorMessage(
        err,
        'Trợ lý AI tạm thời gặp sự cố. Vui lòng thử lại sau.',
      );
      setAiErrorBanner(friendly);
      showError(friendly);
      if (targetSession?.id) {
        loadMessages(targetSession.id);
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="page-stack">
      <HeroBanner
        variant="ai"
        pillLabel="Trợ giảng AI THPT"
        title="Trợ lý học tập AI"
        subtitle="Hỗ trợ giải đáp kiến thức THPT bằng tiếng Việt và lưu lịch sử theo môn học (tối đa 20 câu hỏi/giờ)."
      />

      <div className="chat-layout">
        <aside className="card chat-sidebar">
          <div className="form-group">
            <label htmlFor="chat-course">Môn / Khóa học ngữ cảnh</label>
            <select
              id="chat-course"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
            >
              <option value="">Hỏi đáp chung</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>

          <button type="button" className="btn-primary btn-full" onClick={handleCreateSession}>
            + Phiên trò chuyện mới
          </button>

          <div className="chat-session-list">
            {sessionsLoading && <LoadingState message="Đang tải phiên..." />}
            {!sessionsLoading && sessionsError && (
              <ErrorState message={sessionsError} onRetry={loadSessions} />
            )}
            {!sessionsLoading && !sessionsError && sessions.length === 0 && (
              <EmptyState message="Chưa có phiên trò chuyện nào." />
            )}
            {!sessionsLoading &&
              !sessionsError &&
              sessions.map((s) => (
                <div
                  key={s.id}
                  className={`chat-session-item ${activeSession?.id === s.id ? 'is-active' : ''}`}
                >
                  <button
                    type="button"
                    className="chat-session-btn"
                    onClick={() => {
                      setActiveSession(s);
                      setAiErrorBanner('');
                    }}
                  >
                    <span className="chat-session-title">{s.title}</span>
                    {s.course?.title && (
                      <small className="text-muted">{s.course.title}</small>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn-outline"
                    style={{ padding: '4px 8px', fontSize: '12px' }}
                    onClick={() => handleDeleteSession(s.id)}
                    aria-label="Xóa phiên"
                  >
                    Xóa
                  </button>
                </div>
              ))}
          </div>
          <Pagination meta={sessionMeta} onPageChange={setSessionPage} />
        </aside>

        <section className="card chat-main">
          <div className="chat-main-header">
            <strong>{activeSession ? activeSession.title : 'Bắt đầu cuộc trò chuyện mới'}</strong>
            {activeSession?.course?.title && (
              <span className="badge badge-primary">{activeSession.course.title}</span>
            )}
          </div>

          <div className="chat-messages-box">
            {messagesLoading && <LoadingState message="Đang tải lịch sử hội thoại..." />}
            {!messagesLoading && messagesError && (
              <ErrorState
                message={messagesError}
                onRetry={() => activeSession && loadMessages(activeSession.id)}
              />
            )}
            {!messagesLoading && !messagesError && messages.length === 0 && (
              <EmptyState message="Hãy nhập câu hỏi học tập của bạn ở bên dưới để bắt đầu!" />
            )}
            {!messagesLoading &&
              !messagesError &&
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`chat-bubble-row ${msg.role === 'USER' ? 'is-user' : 'is-assistant'}`}
                >
                  <div className="chat-bubble">
                    <div className="chat-bubble-role">
                      {msg.role === 'USER' ? 'Bạn' : 'Trợ lý AI'}
                    </div>
                    <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                  </div>
                </div>
              ))}

            {sending && (
              <div className="chat-bubble-row is-assistant">
                <div className="chat-bubble">
                  <div className="chat-bubble-role">Trợ lý AI</div>
                  <div className="text-muted">Đang trả lời...</div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {aiErrorBanner && (
            <div className="alert-error" role="alert" style={{ marginBottom: '10px' }}>
              {aiErrorBanner}
            </div>
          )}

          <form onSubmit={handleSendMessage} className="chat-input-form">
            <textarea
              rows={3}
              maxLength={MAX_MESSAGE_LENGTH}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Nhập câu hỏi môn Toán, Lý, Hóa, Văn, Anh, Tin... (tối đa 1000 ký tự)"
              disabled={sending}
            />
            <div className="chat-input-actions">
              <small className="text-muted">
                {inputText.length} / {MAX_MESSAGE_LENGTH} ký tự
              </small>
              <button type="submit" className="btn-primary" disabled={sending}>
                {sending ? 'Đang gửi...' : 'Gửi câu hỏi'}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
