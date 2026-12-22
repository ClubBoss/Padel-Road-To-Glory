/**
 * Original lightweight SVG atmospheric stage embellishments for the
 * "Sunlit Mediterranean Padel Clubhouse" art direction wave.
 * Strictly decorative (aria-hidden), zero gameplay or authority side effects,
 * fully reduced-motion compliant and reversible.
 */

export function ClubhouseSunRays() {
  return (
    <svg
      className="ad-stage-svg ad-home-sunrays"
      viewBox="0 0 360 220"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="ad-sun-beam-a" x1="0.88" y1="0" x2="0.22" y2="1">
          <stop offset="0%" stopColor="#ffe4a3" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#f7b96b" stopOpacity="0.11" />
          <stop offset="100%" stopColor="#f7b96b" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ad-sun-beam-b" x1="0.72" y1="0" x2="0.08" y2="1">
          <stop offset="0%" stopColor="#fff3cb" stopOpacity="0.24" />
          <stop offset="60%" stopColor="#f5c678" stopOpacity="0.07" />
          <stop offset="100%" stopColor="#f5c678" stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points="245,0 360,0 205,220 96,220" fill="url(#ad-sun-beam-a)" />
      <polygon points="175,0 230,0 92,220 34,220" fill="url(#ad-sun-beam-b)" />
      <circle cx="268" cy="46" r="2.2" fill="#fff2c4" opacity="0.55" />
      <circle cx="212" cy="84" r="1.6" fill="#ffe4a3" opacity="0.45" />
      <circle cx="164" cy="116" r="1.4" fill="#fff2c4" opacity="0.38" />
    </svg>
  );
}

export function AthleteStageSpotlight() {
  return (
    <svg
      className="ad-stage-svg ad-athlete-spotlight"
      viewBox="0 0 240 240"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="ad-pedestal-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.44" />
          <stop offset="52%" stopColor="#f6c26b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0c202a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ad-cone-light" x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor="#ffe5a3" stopOpacity="0.22" />
          <stop offset="68%" stopColor="#6be0cf" stopOpacity="0.09" />
          <stop offset="100%" stopColor="#6be0cf" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* Overhead warm clubhouse spotlight cone */}
      <polygon points="74,0 166,0 218,224 22,224" fill="url(#ad-cone-light)" />
      {/* Illuminated padel court floor pedestal */}
      <ellipse cx="120" cy="204" rx="92" ry="24" fill="url(#ad-pedestal-glow)" />
      <ellipse
        cx="120"
        cy="204"
        rx="74"
        ry="15"
        fill="rgba(16, 46, 56, 0.72)"
        stroke="#f5c570"
        strokeWidth="1.8"
        strokeOpacity="0.72"
      />
      <ellipse
        cx="120"
        cy="204"
        rx="54"
        ry="10"
        fill="none"
        stroke="#7ae4d5"
        strokeWidth="1.2"
        strokeOpacity="0.52"
        strokeDasharray="6 4"
      />
      {/* Subtle padel T-line accent on pedestal */}
      <line x1="68" y1="204" x2="172" y2="204" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" />
      <line x1="120" y1="194" x2="120" y2="214" stroke="#ffffff" strokeOpacity="0.18" strokeWidth="1" />
    </svg>
  );
}

export function ResultHeroSpotlight({ tone }: { tone: 'victory' | 'milestone' | 'defeat' }) {
  const isWin = tone !== 'defeat';
  const isTitle = tone === 'milestone';
  return (
    <svg
      className={`ad-stage-svg ad-result-spotlight is-${tone}`}
      viewBox="0 0 360 120"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`ad-res-glow-${tone}`} cx="50%" cy="18%" r="76%">
          <stop offset="0%" stopColor={isTitle ? '#ffe68a' : isWin ? '#7ef0dc' : '#7ba6c7'} stopOpacity={isWin ? '0.38' : '0.24'} />
          <stop offset="56%" stopColor={isTitle ? '#e79d47' : isWin ? '#f5c26b' : '#2a4b63'} stopOpacity="0.11" />
          <stop offset="100%" stopColor="#0d1e27" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="120" fill={`url(#ad-res-glow-${tone})`} />
      {isWin ? (
        <g opacity={isTitle ? '0.28' : '0.18'} fill={isTitle ? '#ffe68a' : '#fff0c2'}>
          <polygon points="180,10 156,120 204,120" />
          <polygon points="180,10 74,120 116,120" />
          <polygon points="180,10 244,120 286,120" />
          <polygon points="180,10 0,98 34,120" />
          <polygon points="180,10 326,120 360,98" />
        </g>
      ) : (
        <g opacity="0.22" stroke="#8fc4de" strokeWidth="1.2" fill="none">
          <line x1="24" y1="88" x2="336" y2="88" />
          <line x1="72" y1="54" x2="288" y2="54" strokeDasharray="5 5" />
          <line x1="180" y1="54" x2="180" y2="112" />
        </g>
      )}
    </svg>
  );
}
