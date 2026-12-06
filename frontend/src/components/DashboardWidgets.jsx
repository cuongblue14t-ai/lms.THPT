import { IconSparkles } from './Icons';

const KPI_TONE_CONFIG = {
  warn: {
    cardClass: 'kpi-card-warn',
    valueColor: 'var(--color-warning)',
    iconStyle: {
      background: 'linear-gradient(135deg, #f59e0b 0%, #ea580c 100%)',
      boxShadow: '0 6px 14px rgba(245, 158, 11, 0.3)',
    },
  },
  success: {
    cardClass: 'kpi-card-success',
    valueColor: 'var(--color-success)',
    iconStyle: {
      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
      boxShadow: '0 6px 14px rgba(16, 185, 129, 0.28)',
    },
  },
  violet: {
    cardClass: 'kpi-card-violet',
    valueColor: 'var(--color-violet)',
    iconStyle: {
      background: 'linear-gradient(135deg, #8b5cf6 0%, #6d28d9 100%)',
      boxShadow: '0 6px 14px rgba(124, 58, 237, 0.3)',
    },
  },
  pink: {
    cardClass: 'kpi-card-pink',
    valueColor: 'var(--color-pink)',
    iconStyle: {
      background: 'linear-gradient(135deg, #ec4899 0%, #db2777 100%)',
      boxShadow: '0 6px 14px rgba(236, 72, 153, 0.28)',
    },
  },
  cyan: {
    cardClass: 'kpi-card-cyan',
    valueColor: '#0284c7',
    iconStyle: {
      background: 'linear-gradient(135deg, #0ea5e9 0%, #0284c7 100%)',
      boxShadow: '0 6px 14px rgba(14, 165, 233, 0.28)',
    },
  },
};

function HeroRoleArt({ variant }) {
  if (variant === 'admin') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="6" y="24" width="8" height="16" rx="3" fill="#ffffff" opacity="0.92" />
        <rect x="20" y="14" width="8" height="26" rx="3" fill="#fde68a" />
        <rect x="34" y="8" width="8" height="32" rx="3" fill="#ffffff" />
        <circle cx="12" cy="12" r="4" fill="#f9a8d4" />
      </svg>
    );
  }
  if (variant === 'users') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="19" cy="17" r="7" fill="#ffffff" />
        <path d="M7 38c0-6.6 5.4-11 12-11s12 4.4 12 11" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="34" cy="18" r="5" fill="#fde68a" />
        <path d="M31 36c1.5-4.5 5-7 10-7" stroke="#f9a8d4" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (variant === 'classes') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M24 9L43 17L24 25L5 17L24 9Z" fill="#ffffff" />
        <path d="M12 22V33C17.5 37 30.5 37 36 33V22" stroke="#fde68a" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="40" cy="30" r="3" fill="#67e8f9" />
      </svg>
    );
  }
  if (variant === 'subjects') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <rect x="8" y="10" width="15" height="28" rx="3" fill="#ffffff" opacity="0.94" />
        <rect x="25" y="14" width="15" height="24" rx="3" fill="#fde68a" />
        <circle cx="34" cy="9" r="3.2" fill="#f9a8d4" />
      </svg>
    );
  }
  if (variant === 'profile') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="16" r="7" fill="#fde68a" />
        <path d="M11 38c1.5-6.5 6.5-10 13-10s11.5 3.5 13 10" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="38" cy="12" r="3" fill="#67e8f9" />
      </svg>
    );
  }
  if (variant === 'teacher') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path d="M24 10L42 18L24 26L6 18L24 10Z" fill="#ffffff" />
        <path d="M13 22V32C18 36 30 36 35 32V22" stroke="#fde68a" strokeWidth="3" strokeLinecap="round" />
        <circle cx="39" cy="29" r="3" fill="#f9a8d4" />
      </svg>
    );
  }
  if (variant === 'ai') {
    return (
      <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <path
          d="M24 6L28.5 19.5L42 24L28.5 28.5L24 42L19.5 28.5L6 24L19.5 19.5L24 6Z"
          fill="#ffffff"
        />
        <circle cx="38" cy="11" r="3.5" fill="#fde68a" />
        <circle cx="11" cy="37" r="2.8" fill="#67e8f9" />
      </svg>
    );
  }
  return (
    <svg width="46" height="46" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <path d="M10 12H23C25.2 12 27 13.8 27 16V37C25 35.5 21 35 10 35V12Z" fill="#ffffff" opacity="0.92" />
      <path d="M38 12H25C22.8 12 21 13.8 21 16V37C23 35.5 27 35 38 35V12Z" fill="#fde68a" opacity="0.95" />
      <circle cx="36" cy="9" r="3" fill="#f9a8d4" />
    </svg>
  );
}

/**
 * Shared role-themed animated gradient banner with floating decorative orbs and SVG artwork.
 */
export function HeroBanner({ variant = 'student', pillLabel, title, subtitle, actions }) {
  return (
    <section className={`hero-banner hero-banner-${variant}`}>
      <span className="hero-deco-orb hero-deco-orb-1" aria-hidden="true" />
      <span className="hero-deco-orb hero-deco-orb-2" aria-hidden="true" />

      <div className="hero-content">
        {pillLabel && (
          <span className="auth-hero-pill">
            <IconSparkles />
            <span>{pillLabel}</span>
          </span>
        )}
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>

      <div className="hero-right-cluster">
        {actions && <div className="hero-actions">{actions}</div>}
        <div className="hero-art-float" aria-hidden="true">
          <HeroRoleArt variant={variant} />
        </div>
      </div>
    </section>
  );
}

/**
 * Shared responsive grid of multi-colored KPI stat cards with floating elevation and gradient badges.
 */
export function KpiGrid({ items }) {
  return (
    <div className="kpi-grid">
      {items.map((item) => {
        const tone = KPI_TONE_CONFIG[item.tone] || {};
        return (
          <div key={item.label} className={`card kpi-card ${tone.cardClass || ''}`}>
            <div>
              <span className="kpi-label">{item.label}</span>
              <strong
                className="kpi-value"
                style={tone.valueColor ? { color: tone.valueColor } : undefined}
              >
                {item.value}
              </strong>
            </div>
            {item.icon && (
              <span className="kpi-icon-box" style={tone.iconStyle}>
                {item.icon}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
