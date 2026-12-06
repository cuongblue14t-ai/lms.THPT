/**
 * Ambient animated backdrop with floating gradient orbs, orbital rings, and geometric shapes.
 */
export default function AmbientBackground({ variant = 'app' }) {
  return (
    <div className={`ambient-canvas ${variant === 'auth' ? 'is-auth' : 'is-app'}`} aria-hidden="true">
      <span className="ambient-orb ambient-orb-1" />
      <span className="ambient-orb ambient-orb-2" />
      <span className="ambient-orb ambient-orb-3" />
      <span className="ambient-orb ambient-orb-4" />
      <span className="ambient-ring ambient-ring-1" />
      <span className="ambient-ring ambient-ring-2" />

      <div className="ambient-shape ambient-shape-1">
        <svg width="46" height="46" viewBox="0 0 48 48" fill="none">
          <path
            d="M24 4L28.8 18.2L43 23L28.8 27.8L24 42L19.2 27.8L5 23L19.2 18.2L24 4Z"
            fill="currentColor"
          />
        </svg>
      </div>

      <div className="ambient-shape ambient-shape-2">
        <svg width="44" height="44" viewBox="0 0 48 48" fill="none">
          <rect x="8" y="8" width="32" height="32" rx="10" stroke="currentColor" strokeWidth="4" />
        </svg>
      </div>

      <div className="ambient-shape ambient-shape-3">
        <svg width="50" height="50" viewBox="0 0 48 48" fill="none">
          <path d="M24 6L42 38H6L24 6Z" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="ambient-shape ambient-shape-4">
        <svg width="42" height="42" viewBox="0 0 48 48" fill="none">
          <circle cx="18" cy="18" r="10" stroke="currentColor" strokeWidth="3.5" />
          <circle cx="31" cy="30" r="8" fill="currentColor" opacity="0.6" />
        </svg>
      </div>
    </div>
  );
}
