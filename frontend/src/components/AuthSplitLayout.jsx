import AmbientBackground from './AmbientBackground';
import { IconBook, IconChart, IconClass, IconSparkles } from './Icons';

const DEFAULT_HIGHLIGHTS = [
  {
    title: 'Kho bài giảng & học liệu chuẩn THPT',
    description: 'Quản lý khóa học theo lớp và môn học rõ ràng, dễ theo dõi mọi lúc.',
  },
  {
    title: 'Bài tập & Trắc nghiệm trực tuyến',
    description: 'Nộp bài, làm kiểm tra có tính giờ và cập nhật điểm số tức thì.',
  },
  {
    title: 'Trợ lý AI học tập thông minh',
    description: 'Gợi ý kiến thức và giải đáp thắc mắc theo ngữ cảnh bài học THPT.',
  },
];

function getHighlightIcon(index) {
  if (index === 0) return <IconBook />;
  if (index === 1) return <IconChart />;
  return <IconSparkles />;
}

/**
 * Shared two-column split-screen shell with animated backdrop and floating hero shapes.
 */
export default function AuthSplitLayout({
  pillText = 'Nền tảng học tập số THPT',
  heroTitle,
  heroDescription,
  highlights = DEFAULT_HIGHLIGHTS,
  footerCaption = 'Hệ thống Quản lý Học tập Trực tuyến — Đồ án tốt nghiệp CNTT K22L',
  children,
}) {
  return (
    <main className="auth-page">
      <AmbientBackground variant="auth" />

      <div className="auth-split">
        <aside className="auth-hero">
          <span className="hero-bubble hero-bubble-1" aria-hidden="true" />
          <span className="hero-bubble hero-bubble-2" aria-hidden="true" />
          <span className="hero-bubble hero-bubble-3" aria-hidden="true" />

          <div style={{ position: 'relative', zIndex: 1 }}>
            <span className="auth-hero-pill">
              <IconSparkles />
              <span>{pillText}</span>
            </span>
            <h2>{heroTitle}</h2>
            <p style={{ margin: 0, opacity: 0.92, fontSize: 14 }}>{heroDescription}</p>

            <div className="auth-floating-showcase">
              <div>
                <div style={{ fontSize: 12, opacity: 0.88, fontWeight: 600 }}>
                  Hệ sinh thái học tập THPT
                </div>
                <strong style={{ fontSize: 15 }}>Toán · Lý · Hóa · Văn · Anh · Tin</strong>
              </div>
              <span
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  background: 'rgba(255, 255, 255, 0.22)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              >
                <IconClass />
              </span>
            </div>

            <div className="auth-hero-list">
              {highlights.map((item, idx) => (
                <div key={item.title} className="auth-hero-item">
                  <strong style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {getHighlightIcon(idx)}
                    <span>{item.title}</span>
                  </strong>
                  <span style={{ opacity: 0.92 }}>{item.description}</span>
                </div>
              ))}
            </div>
          </div>

          <p style={{ margin: '24px 0 0', fontSize: 12, opacity: 0.85, position: 'relative', zIndex: 1 }}>
            {footerCaption}
          </p>
        </aside>

        <div className="auth-form-pane">
          <section className="auth-card">{children}</section>
        </div>
      </div>
    </main>
  );
}
