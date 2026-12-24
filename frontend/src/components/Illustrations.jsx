export function AstronautIllustration() {
  return (
    <svg className="hero-3d-svg hero-astronaut" viewBox="0 0 180 180" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="astroSuit" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#E8ECFF" />
          <stop offset="100%" stopColor="#B8C2F2" />
        </radialGradient>
        <linearGradient id="astroVisor" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="55%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <radialGradient id="orbGlow" cx="35%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#6366F1" />
        </radialGradient>
      </defs>
      {/* Floating 3D orbs */}
      <circle cx="28" cy="48" r="9" fill="url(#orbGlow)" opacity="0.85" />
      <circle cx="152" cy="38" r="6" fill="#A5B4FC" opacity="0.9" />
      <circle cx="146" cy="134" r="11" fill="url(#orbGlow)" opacity="0.7" />
      {/* Backpack */}
      <rect x="64" y="82" width="52" height="44" rx="14" fill="#94A3B8" opacity="0.45" />
      {/* Body */}
      <rect x="68" y="86" width="44" height="44" rx="16" fill="url(#astroSuit)" />
      {/* Chest badge */}
      <rect x="81" y="98" width="18" height="10" rx="4" fill="#6366F1" opacity="0.25" />
      <circle cx="86" cy="103" r="2.5" fill="#4F46E5" />
      <circle cx="94" cy="103" r="2.5" fill="#10B981" />
      {/* Left & Right Arms */}
      <rect x="44" y="88" width="24" height="14" rx="7" transform="rotate(-22 44 88)" fill="url(#astroSuit)" />
      <rect x="112" y="80" width="24" height="14" rx="7" transform="rotate(20 112 80)" fill="url(#astroSuit)" />
      {/* Legs */}
      <rect x="72" y="126" width="15" height="26" rx="7.5" transform="rotate(8 72 126)" fill="url(#astroSuit)" />
      <rect x="93" y="126" width="15" height="26" rx="7.5" transform="rotate(-10 93 126)" fill="url(#astroSuit)" />
      {/* Helmet */}
      <circle cx="90" cy="62" r="28" fill="url(#astroSuit)" />
      <rect x="70" y="47" width="40" height="26" rx="13" fill="url(#astroVisor)" />
      {/* Visor highlight */}
      <path d="M77 53C81 50 88 50 93 52" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
    </svg>
  )
}

export function PlanetIllustration() {
  return (
    <svg className="hero-3d-svg hero-planet" viewBox="0 0 200 160" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="planetBody" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="55%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#1E1B4B" />
        </radialGradient>
        <linearGradient id="planetRing" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#22D3EE" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#A855F7" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      {/* Stars */}
      <path d="M36 32L38 38L44 40L38 42L36 48L34 42L28 40L34 38Z" fill="#C4B5FD" />
      <path d="M168 28L170 33L175 35L170 37L168 42L166 37L161 35L166 33Z" fill="#38BDF8" />
      <circle cx="155" cy="118" r="2.5" fill="#A5B4FC" />
      <circle cx="48" cy="114" r="2" fill="#22D3EE" />
      {/* Back ring */}
      <ellipse cx="102" cy="82" rx="74" ry="20" transform="rotate(-18 102 82)" stroke="url(#planetRing)" strokeWidth="7" opacity="0.45" />
      {/* Planet sphere */}
      <circle cx="102" cy="82" r="38" fill="url(#planetBody)" />
      {/* Front ring arc */}
      <path d="M32 104C58 118 148 92 172 60" stroke="url(#planetRing)" strokeWidth="7" strokeLinecap="round" />
    </svg>
  )
}

export function TargetIllustration() {
  return (
    <svg className="banner-3d-svg" viewBox="0 0 120 120" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="targetOuter" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </radialGradient>
      </defs>
      <circle cx="58" cy="64" r="40" fill="url(#targetOuter)" />
      <circle cx="58" cy="64" r="29" fill="#4F46E5" />
      <circle cx="58" cy="64" r="19" fill="#FFFFFF" />
      <circle cx="58" cy="64" r="10" fill="#EF4444" />
      {/* 3D Arrow */}
      <path d="M60 62L98 24" stroke="#0F172A" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M90 22L102 20L100 32" fill="#38BDF8" />
    </svg>
  )
}

export function MountainIllustration() {
  return (
    <svg className="banner-3d-svg banner-mountain" viewBox="0 0 220 110" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="mtn1" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="mtn2" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#A855F7" stopOpacity="0.7" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.15" />
        </linearGradient>
      </defs>
      <path d="M10 105L68 32L122 105H10Z" fill="url(#mtn2)" />
      <path d="M72 105L138 18L206 105H72Z" fill="url(#mtn1)" />
      <path d="M138 18L158 46L142 40L128 50L138 18Z" fill="#E0F2FE" opacity="0.6" />
    </svg>
  )
}

export function EmptyAstronautIllustration() {
  return (
    <svg className="empty-3d-svg" viewBox="0 0 180 150" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="moonGrad" cx="40%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </radialGradient>
        <radialGradient id="miniAstro" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#C7D2FE" />
        </radialGradient>
      </defs>
      <path d="M36 28L38 33L43 35L38 37L36 42L34 37L29 35L34 33Z" fill="#FBBF24" />
      <path d="M142 22L144 26L148 28L144 30L142 34L140 30L136 28L140 26Z" fill="#818CF8" />
      {/* Moon */}
      <path d="M32 135C32 104 58 84 90 84C122 84 148 104 148 135H32Z" fill="url(#moonGrad)" />
      <circle cx="65" cy="112" r="6" fill="#64748B" opacity="0.25" />
      <circle cx="116" cy="118" r="8" fill="#64748B" opacity="0.2" />
      {/* Sitting Astronaut */}
      <rect x="74" y="64" width="32" height="30" rx="12" fill="url(#miniAstro)" />
      <circle cx="90" cy="46" r="20" fill="url(#miniAstro)" />
      <rect x="76" y="36" width="28" height="18" rx="9" fill="#1E1B4B" />
      <path d="M81 41C84 39 89 39 92 41" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
