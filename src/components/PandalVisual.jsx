import React from 'react';

/**
 * Interactive festival pandal SVG visualization reflecting real-time:
 * - Day vs Night sky & automatic LED lighting
 * - Crowd density silhouettes
 * - Gate 1 & Gate 2 OPEN / CLOSED barrier animations
 * - Smoke / Flame / Emergency Strobe effects
 */
export function PandalVisual({
  densityPercent = 40,
  gate1Status = 'OPEN',
  gate2Status = 'OPEN',
  isDark = false,
  lightsOn = false,
  flameDetected = false,
  mq2State = 'NORMAL',
  emergencyEvacuation = false,
}) {
  const silhouetteCount = Math.max(3, Math.min(18, Math.round((densityPercent / 100) * 18)));
  const peoplePositions = Array.from({ length: silhouetteCount }, (_, idx) => {
    const x = 92 + ((idx * 19) % 216);
    const y = 148 + (idx % 3) * 6;
    return { x, y, key: idx };
  });

  const skyTop = isDark ? '#030817' : '#0c234b';
  const skyBottom = isDark ? '#0b1838' : '#183b75';
  const festivalGlow = lightsOn || isDark ? 0.95 : 0.45;
  const strobeColor = emergencyEvacuation ? '#ef4444' : '#fbbf24';

  return (
    <div className={`pandal-visual-box ${emergencyEvacuation ? 'pandal-emergency-glow' : ''}`}>
      <svg viewBox="0 0 400 185" className="pandal-svg" role="img" aria-label="Live Pandal Visual">
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={skyTop} />
            <stop offset="100%" stopColor={skyBottom} />
          </linearGradient>
          <linearGradient id="canopyGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#991b1b" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <radialGradient id="sanctumGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={emergencyEvacuation ? '#ef4444' : '#fde047'} stopOpacity="0.8" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Sky */}
        <rect x="0" y="0" width="400" height="185" rx="10" fill="url(#skyGrad)" />

        {/* Stars / Moon in Night mode */}
        {isDark && (
          <g fill="#e2e8f0" opacity="0.85">
            <circle cx="38" cy="24" r="1.4" />
            <circle cx="82" cy="18" r="1" />
            <circle cx="315" cy="22" r="1.3" />
            <circle cx="362" cy="34" r="1.2" />
            <circle cx="348" cy="20" r="7" fill="#fef08a" opacity="0.9" />
            <circle cx="351" cy="18" r="6" fill={skyTop} />
          </g>
        )}

        {/* Ground plaza */}
        <rect x="0" y="148" width="400" height="37" fill="#0f172a" />
        <line x1="0" y1="148" x2="400" y2="148" stroke="#334155" strokeWidth="1.5" />

        {/* Pandal inner glow */}
        <ellipse cx="200" cy="106" rx="105" ry="52" fill="url(#sanctumGlow)" opacity={festivalGlow} />

        {/* Pandal Structure Pillars & Arch */}
        <rect x="78" y="64" width="12" height="86" fill="#d97706" rx="2" />
        <rect x="310" y="64" width="12" height="86" fill="#d97706" rx="2" />
        <rect x="135" y="74" width="10" height="76" fill="#b45309" />
        <rect x="255" y="74" width="10" height="76" fill="#b45309" />

        {/* Pandal Roof / Shikhara */}
        <polygon points="62,66 200,14 338,66" fill="url(#canopyGrad)" stroke="#fbbf24" strokeWidth="2" />
        <polygon points="158,34 200,7 242,34" fill="#f59e0b" stroke="#fef08a" strokeWidth="1.5" />
        <line x1="200" y1="2" x2="200" y2="10" stroke="#fde047" strokeWidth="2.5" />

        {/* WS2812B LED Strip Bulbs along roofline */}
        {[85, 115, 145, 175, 200, 225, 255, 285, 315].map((bx, i) => (
          <circle
            key={bx}
            cx={bx}
            cy={66}
            r="3.2"
            fill={lightsOn ? strobeColor : '#475569'}
            opacity={lightsOn ? (i % 2 === 0 ? 1 : 0.85) : 0.4}
          />
        ))}

        {/* Sanctum Idol Silhouette */}
        <path
          d="M180,146 L186,105 Q200,84 214,105 L220,146 Z"
          fill="#fbbf24"
          opacity="0.88"
        />
        <circle cx="200" cy="94" r="8" fill="#fef08a" />

        {/* Smoke haze if MQ-2 warning/danger */}
        {(mq2State === 'WARNING' || mq2State === 'DANGER') && (
          <g opacity="0.45" fill="#94a3b8">
            <circle cx="155" cy="95" r="22" />
            <circle cx="185" cy="85" r="26" />
            <circle cx="230" cy="92" r="20" />
          </g>
        )}

        {/* Flame animation if Flame detected */}
        {flameDetected && (
          <g className="flame-flicker">
            <path
              d="M200,82 C214,98 216,120 200,126 C184,120 186,98 200,82 Z"
              fill="#ef4444"
            />
            <path
              d="M200,94 C208,104 208,118 200,122 C192,118 192,104 200,94 Z"
              fill="#fde047"
            />
          </g>
        )}

        {/* Devotee Crowd Silhouettes */}
        {peoplePositions.map((p) => (
          <g key={p.key} transform={`translate(${p.x}, ${p.y})`}>
            <circle cx="0" cy="-10" r="3.4" fill="#cbd5e1" />
            <path d="M-4.5,0 Q0,-7 4.5,0 Z" fill="#64748b" />
          </g>
        ))}

        {/* Gate 1 Barrier (Left) */}
        <g transform="translate(16, 118)">
          <rect x="0" y="10" width="12" height="22" rx="2" fill="#334155" stroke="#64748b" />
          <rect
            x="8"
            y="12"
            width="42"
            height="5"
            rx="2"
            fill={gate1Status === 'OPEN' ? '#22c55e' : '#ef4444'}
            transform={gate1Status === 'OPEN' ? 'rotate(-68 8 14)' : 'rotate(0 8 14)'}
            style={{ transition: 'transform 0.4s ease, fill 0.3s ease' }}
          />
        </g>

        {/* Gate 2 Barrier (Right) */}
        <g transform="translate(332, 118)">
          <rect x="40" y="10" width="12" height="22" rx="2" fill="#334155" stroke="#64748b" />
          <rect
            x="0"
            y="12"
            width="42"
            height="5"
            rx="2"
            fill={gate2Status === 'OPEN' ? '#22c55e' : '#ef4444'}
            transform={gate2Status === 'OPEN' ? 'rotate(68 42 14)' : 'rotate(0 42 14)'}
            style={{ transition: 'transform 0.4s ease, fill 0.3s ease' }}
          />
        </g>
      </svg>

      <div className="pandal-visual-footer">
        <span className={`gate-pill ${gate1Status === 'OPEN' ? 'open' : 'closed'}`}>
          Gate 1: <strong>{gate1Status}</strong>
        </span>
        <span className="pandal-lighting-pill">
          {lightsOn ? '💡 LED Lights ON' : '☀️ Daylight Standby'}
        </span>
        <span className={`gate-pill ${gate2Status === 'OPEN' ? 'open' : 'closed'}`}>
          Gate 2: <strong>{gate2Status}</strong>
        </span>
      </div>
    </div>
  );
}
