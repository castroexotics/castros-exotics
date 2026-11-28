import React, { useId } from 'react';

export type ArakiMood = 'idle' | 'curious' | 'reading';

interface SpiderMascotProps {
  size?: number;
  className?: string;
  animate?: boolean;
  mood?: ArakiMood;
  round?: boolean;
  /** Tighter close-up crop for tiny circular bubble & side-tab icons */
  compact?: boolean;
  /** Brand logo shown on Araki's black backwards cap */
  logoUrl?: string;
}

/**
 * Hand-drawn 2D illustrated Araki mascot (Castro's Exotics):
 * - Aesthetic blend of hand-inked 3/4 comic jumping spider + ultra-fluffy innocent
 *   wide-eyed baby salticid ("sguardo innocuo e simpatico")
 * - Wearing a sleek black backwards snapback cap ("visiera all'indietro") featuring
 *   the official Castro's Exotics circular logo patch on the front panel
 * - Anatomically rigged spider joints in SVG view-box space for coherent motion.
 */
export const SpiderMascot: React.FC<SpiderMascotProps> = ({
  size = 72,
  className = '',
  animate = true,
  mood = 'idle',
  round = false,
  compact = false,
  logoUrl = '/assets/logo-new.png',
}) => {
  const uid = useId().replace(/:/g, '');
  const eyeLeftClip = `araki-eye-l-${uid}`;
  const eyeRightClip = `araki-eye-r-${uid}`;
  const logoClip = `araki-cap-logo-${uid}`;
  const furGrad = `araki-fur-${uid}`;
  const furLightGrad = `araki-fur-hi-${uid}`;
  const capGrad = `araki-cap-${uid}`;
  const visorGrad = `araki-visor-${uid}`;
  const crimsonGrad = `araki-crimson-${uid}`;
  const goldGrad = `araki-gold-${uid}`;
  const creamGrad = `araki-cream-${uid}`;
  const eyeGlassGrad = `araki-eye-glass-${uid}`;
  const bgGrad = `araki-bg-${uid}`;

  return (
    <span
      className={`v2-araki-frame ${animate ? 'is-animated' : ''} mood-${mood} ${round ? 'is-round' : ''} ${className}`}
      style={{ width: `${size}px`, height: `${size}px` }}
      aria-hidden="true"
    >
      <svg
        viewBox={compact ? '26 10 132 114' : '4 8 172 148'}
        width={size}
        height={size}
        preserveAspectRatio="xMidYMid slice"
        className="v2-araki-svg"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Araki — mascotte Castro's Exotics"
      >
        <defs>
          {/* Warm crimson-burgundy spotlight backdrop so black cap + backwards visor pop cleanly */}
          <radialGradient id={bgGrad} cx="52%" cy="40%" r="64%">
            <stop offset="0%" stopColor="#631e31" />
            <stop offset="56%" stopColor="#2c101a" />
            <stop offset="100%" stopColor="#120a11" />
          </radialGradient>

          {/* Warm plush smoky charcoal-espresso fur */}
          <linearGradient id={furGrad} x1="25%" y1="8%" x2="78%" y2="95%">
            <stop offset="0%" stopColor="#6a5a5d" />
            <stop offset="52%" stopColor="#463a3e" />
            <stop offset="100%" stopColor="#261f23" />
          </linearGradient>

          {/* Soft lighter smoky taupe-charcoal for near-side legs */}
          <linearGradient id={furLightGrad} x1="20%" y1="5%" x2="82%" y2="95%">
            <stop offset="0%" stopColor="#7c6c6f" />
            <stop offset="55%" stopColor="#53464b" />
            <stop offset="100%" stopColor="#2f272b" />
          </linearGradient>

          {/* Matte-black cel-shaded snapback cap crown */}
          <linearGradient id={capGrad} x1="24%" y1="5%" x2="82%" y2="95%">
            <stop offset="0%" stopColor="#323540" />
            <stop offset="38%" stopColor="#181920" />
            <stop offset="100%" stopColor="#090a0e" />
          </linearGradient>

          {/* Sleek black backwards visor */}
          <linearGradient id={visorGrad} x1="15%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#373b48" />
            <stop offset="50%" stopColor="#17181f" />
            <stop offset="100%" stopColor="#08080c" />
          </linearGradient>

          {/* Castro's Exotics Crimson accent */}
          <linearGradient id={crimsonGrad} x1="20%" y1="0%" x2="85%" y2="100%">
            <stop offset="0%" stopColor="#ec2946" />
            <stop offset="58%" stopColor="#c71632" />
            <stop offset="100%" stopColor="#8d0d22" />
          </linearGradient>

          {/* Warm honey-champagne fluffy pedipalps & leg bands */}
          <linearGradient id={goldGrad} x1="22%" y1="5%" x2="80%" y2="96%">
            <stop offset="0%" stopColor="#ffefc7" />
            <stop offset="52%" stopColor="#f3c66c" />
            <stop offset="100%" stopColor="#c98936" />
          </linearGradient>

          {/* Soft ivory-cream ruff under the eyes */}
          <linearGradient id={creamGrad} x1="20%" y1="0%" x2="80%" y2="100%">
            <stop offset="0%" stopColor="#fff8e8" />
            <stop offset="65%" stopColor="#eeddc2" />
            <stop offset="100%" stopColor="#c9b497" />
          </linearGradient>

          {/* Glossy deep jumping-spider cornea */}
          <radialGradient id={eyeGlassGrad} cx="38%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#1e353d" />
            <stop offset="44%" stopColor="#0d1118" />
            <stop offset="100%" stopColor="#040407" />
          </radialGradient>

          {/* Clipped eye sockets & circular cap logo patch */}
          <clipPath id={eyeLeftClip}>
            <ellipse cx="94" cy="69" rx="15.4" ry="17.2" />
          </clipPath>
          <clipPath id={eyeRightClip}>
            <ellipse cx="122" cy="64" rx="13.4" ry="15.6" />
          </clipPath>
          <clipPath id={logoClip}>
            <circle cx="107" cy="34.5" r="11.4" />
          </clipPath>
        </defs>

        {/* Warm crimson-obsidian spotlight backdrop */}
        <rect x="0" y="0" width="184" height="164" fill={`url(#${bgGrad})`} />

        {/* Soft warm halo behind Araki & cap silhouette */}
        <ellipse cx="94" cy="64" rx="68" ry="52" fill="rgba(255, 220, 184, 0.085)" />

        {/* Ground Contact Shadow */}
        <ellipse
          className="araki-shadow"
          cx="90"
          cy="141"
          rx="66"
          ry="11"
          fill="rgba(0, 0, 0, 0.54)"
        />

        {/* ================================================================
            LAYER 1: FAR-SIDE LEGS (Right/Back side in 3/4 facing front-right)
            ================================================================ */}
        {/* R4 — Inner belly support leg */}
        <g className="araki-leg-far-inner">
          <path d="M 88 106 C 89 116, 92 124, 96 130" fill="none" stroke="#110c0f" strokeWidth="9" strokeLinecap="round" />
          <path d="M 88 106 C 89 116, 92 124, 96 130" fill="none" stroke="#3c3236" strokeWidth="5" strokeLinecap="round" />
          <path d="M 93 123 L 96 129" stroke={`url(#${goldGrad})`} strokeWidth="4.6" strokeLinecap="round" />
        </g>

        {/* R2 — Far front-right graceful planted leg (coxa: 132, 85 | knee: 150, 74) */}
        <g className="araki-leg-r2-coxa">
          <path d="M 132 85 L 150 74" fill="none" stroke="#110c0f" strokeWidth="10.5" strokeLinecap="round" />
          <path d="M 132 85 L 150 74" fill="none" stroke="#4f4347" strokeWidth="6.2" strokeLinecap="round" />
          <g className="araki-leg-r2-knee">
            <path d="M 150 74 C 156 92, 159 112, 158 134" fill="none" stroke="#110c0f" strokeWidth="10.4" strokeLinecap="round" />
            <path d="M 150 74 C 156 92, 159 112, 158 134" fill="none" stroke="#5c4f54" strokeWidth="6.2" strokeLinecap="round" />
            <path d="M 156 100 L 157.5 107" stroke={`url(#${crimsonGrad})`} strokeWidth="5.8" strokeLinecap="round" />
            <path d="M 158 117 L 158 123" stroke={`url(#${goldGrad})`} strokeWidth="5.8" strokeLinecap="round" />
            <path d="M 158 129 L 157.5 134" stroke={`url(#${goldGrad})`} strokeWidth="5.4" strokeLinecap="round" />
            <path d="M 155 83 L 161 80 M 160 107 L 165 106" stroke="#d8c3a5" strokeWidth="1.1" strokeLinecap="round" opacity="0.65" />
          </g>
        </g>

        {/* R1 — Far front-right curious sensory tapper leg (coxa: 127, 88 | knee: 141, 88) */}
        <g className="araki-leg-r1-coxa">
          <path d="M 127 88 L 141 88" fill="none" stroke="#110c0f" strokeWidth="10.5" strokeLinecap="round" />
          <path d="M 127 88 L 141 88" fill="none" stroke="#53464b" strokeWidth="6.2" strokeLinecap="round" />
          <g className="araki-leg-r1-knee">
            <path d="M 141 88 C 146 98, 148 109, 146 119" fill="none" stroke="#110c0f" strokeWidth="10" strokeLinecap="round" />
            <path d="M 141 88 C 146 98, 148 109, 146 119" fill="none" stroke="#625459" strokeWidth="5.8" strokeLinecap="round" />
            <path d="M 146 105 L 146.5 110" stroke={`url(#${crimsonGrad})`} strokeWidth="5.4" strokeLinecap="round" />
            <path d="M 146.5 114 L 146 119" stroke={`url(#${goldGrad})`} strokeWidth="5.4" strokeLinecap="round" />
          </g>
        </g>

        {/* ================================================================
            LAYER 2: PLUSH FLUFFY ROUNDED ABDOMEN (pedicel pivot: 68, 92)
            ================================================================ */}
        <g className="araki-abdomen">
          <path
            d="M 70 76 C 54 69, 34 73, 27 87 C 21 100, 29 116, 48 121 C 63 125, 78 120, 84 109 Z"
            fill={`url(#${furGrad})`}
            stroke="#110c0f"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <path
            d="M 30 102 C 40 116, 62 121, 80 111 C 74 121, 57 124, 43 120 C 31 116, 27 109, 30 102 Z"
            fill="#1e181c"
            opacity="0.72"
          />
          <path
            d="M 31 82 C 36 74, 49 71, 61 75 C 64 78, 62 84, 54 86 L 56 89 C 47 89, 37 88, 30 85 L 34 83 Z"
            fill={`url(#${creamGrad})`}
            stroke="#110c0f"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <path d="M 39 78 C 46 76, 53 77, 57 81 C 51 81, 44 81, 39 78 Z" fill={`url(#${crimsonGrad})`} opacity="0.92" />
          <path d="M 31 92 C 38 90, 46 92, 52 96 C 45 96, 37 96, 31 92 Z" fill={`url(#${crimsonGrad})`} opacity="0.78" />
          <path
            d="M 35 76 L 31 69 M 42 73 L 40 65 M 50 72 L 50 64 M 58 74 L 60 67"
            stroke="#f4dec0"
            strokeWidth="1.25"
            strokeLinecap="round"
            opacity="0.75"
          />
        </g>

        {/* ================================================================
            LAYER 3: NEAR-SIDE GROUNDED LEGS (L4, L3, L2 — coxa -> knee rigs)
            ================================================================ */}
        {/* L4 — Near rear arched leg (coxa: 42, 102 | knee: 23, 101) */}
        <g className="araki-leg-l4-coxa">
          <path d="M 42 102 L 23 101" fill="none" stroke="#110c0f" strokeWidth="10.8" strokeLinecap="round" />
          <path d="M 42 102 L 23 101" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="6.4" strokeLinecap="round" />
          <g className="araki-leg-l4-knee">
            <path d="M 23 101 C 19 113, 17 125, 16 138" fill="none" stroke="#110c0f" strokeWidth="10.4" strokeLinecap="round" />
            <path d="M 23 101 C 19 113, 17 125, 16 138" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="6" strokeLinecap="round" />
            <path d="M 19 119 L 18 125" stroke={`url(#${crimsonGrad})`} strokeWidth="5.6" strokeLinecap="round" />
            <path d="M 17 130 L 16 137" stroke={`url(#${goldGrad})`} strokeWidth="5.4" strokeLinecap="round" />
            <path d="M 18 111 L 12 109 M 16 127 L 11 128" stroke="#f0d9b8" strokeWidth="1.15" strokeLinecap="round" opacity="0.7" />
          </g>
        </g>

        {/* L3 — Near mid-rear leg (coxa: 54, 102 | knee: 45, 105) */}
        <g className="araki-leg-l3-coxa">
          <path d="M 54 102 L 45 105" fill="none" stroke="#110c0f" strokeWidth="11" strokeLinecap="round" />
          <path d="M 54 102 L 45 105" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="6.6" strokeLinecap="round" />
          <g className="araki-leg-l3-knee">
            <path d="M 45 105 C 51 118, 59 130, 66 141" fill="none" stroke="#110c0f" strokeWidth="10.6" strokeLinecap="round" />
            <path d="M 45 105 C 51 118, 59 130, 66 141" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="6.2" strokeLinecap="round" />
            <path d="M 54 121 L 58 127" stroke={`url(#${crimsonGrad})`} strokeWidth="5.8" strokeLinecap="round" />
            <path d="M 62 134 L 66 140" stroke={`url(#${goldGrad})`} strokeWidth="5.6" strokeLinecap="round" />
            <path d="M 49 117 L 44 121 M 57 132 L 53 136" stroke="#f0d9b8" strokeWidth="1.15" strokeLinecap="round" opacity="0.7" />
          </g>
        </g>

        {/* L2 — Near mid-front sweeping leg (coxa: 71, 93 | knee: 66, 98) */}
        <g className="araki-leg-l2-coxa">
          <path d="M 71 93 L 66 98" fill="none" stroke="#110c0f" strokeWidth="12" strokeLinecap="round" />
          <path d="M 71 93 L 66 98" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="7.4" strokeLinecap="round" />
          <g className="araki-leg-l2-knee">
            <path d="M 66 98 C 82 112, 102 128, 120 144" fill="none" stroke="#110c0f" strokeWidth="11.4" strokeLinecap="round" />
            <path d="M 66 98 C 82 112, 102 128, 120 144" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="7" strokeLinecap="round" />
            <path d="M 96 123 L 103 129" stroke={`url(#${crimsonGrad})`} strokeWidth="6.5" strokeLinecap="round" />
            <path d="M 109 134 L 114 139" stroke={`url(#${goldGrad})`} strokeWidth="6.2" strokeLinecap="round" />
            <path d="M 116 141 L 120 144" stroke={`url(#${goldGrad})`} strokeWidth="5.8" strokeLinecap="round" />
            <path d="M 78 112 L 73 117 M 92 124 L 88 129 M 106 136 L 102 141" stroke="#f4dec0" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
          </g>
        </g>

        {/* ================================================================
            LAYER 4: SUPER-CUTE FLUFFY HEAD / PROSOMA + BLACK BACKWARDS CAP
            Neck pivot: (98, 86) — cap moves seamlessly WITH Araki's head!
            ================================================================ */}
        <g className="araki-head">
          {/* Side fuzzy sensory wisps peeking sweetly out from under the cap rim! */}
          <g className="araki-wisps" stroke="#f8e5c4" strokeLinecap="round" opacity="0.82">
            <path d="M 61 59 L 53 54" strokeWidth="1.3" />
            <path d="M 59 66 L 51 64" strokeWidth="1.25" />
            <path d="M 140 50 L 149 45" strokeWidth="1.3" />
            <path d="M 143 57 L 152 55" strokeWidth="1.2" />
            <path d="M 141 64 L 149 65" strokeWidth="1.1" opacity="0.7" />
          </g>

          {/* Main Cozy Plush Rounded 3/4 Head Dome */}
          <path
            d="M 59 73 C 56 49, 73 36, 99 35 C 125 34, 143 44, 144 64 C 145 84, 132 103, 105 106 C 78 109, 61 95, 59 73 Z"
            fill={`url(#${furGrad})`}
            stroke="#110c0f"
            strokeWidth="3.3"
            strokeLinejoin="round"
          />

          {/* Subtle warm golden orbital cushion framing the 4 big eyes */}
          <path
            d="M 61 68 C 62 52, 82 43, 108 42 C 130 41, 143 49, 143 63 C 143 76, 130 88, 106 91 C 80 94, 61 85, 61 68 Z"
            fill={`url(#${goldGrad})`}
            opacity="0.22"
          />

          {/* Fluffy Ivory-Cream Whisker Ruff nestled sweetly beneath the eyes */}
          <path
            d="M 74 87 L 79 93 L 84 89 L 90 96 L 97 90 L 105 96 L 112 90 L 120 94 L 126 86 L 132 89 L 136 80 C 127 86, 113 89, 98 89 C 86 89, 78 86, 74 87 Z"
            fill={`url(#${creamGrad})`}
            stroke="#110c0f"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />

          {/* ==============================================================
              4 HUGE WIDE-OPEN INNOCENT SPARKLING EYES (oOOo cluster!)
              ============================================================== */}
          {/* Left Side ALE Eye (cx=69, cy=71) */}
          <g>
            <ellipse cx="69" cy="71" rx="9.8" ry="11.2" fill="#e89a38" stroke="#110c0f" strokeWidth="2.3" />
            <ellipse cx="69.5" cy="70.8" rx="8.3" ry="9.8" fill={`url(#${eyeGlassGrad})`} />
            <path d="M 65 76 C 68 79, 73 79, 75 76" fill="none" stroke="#f7cb75" strokeWidth="1.5" strokeLinecap="round" opacity="0.72" />
            <path d="M 65 65 C 67 62, 71 62, 73 64" fill="none" stroke="#6ccbb8" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
            <circle cx="67.5" cy="67.2" r="2.7" fill="#ffffff" />
            <circle cx="72.4" cy="74.2" r="1.15" fill="#fff5d6" opacity="0.85" />
          </g>

          {/* Right Side ALE Eye (cx=138.5, cy=61) */}
          <g>
            <ellipse cx="138.5" cy="61" rx="7.6" ry="9.6" fill="#e89a38" stroke="#110c0f" strokeWidth="2.2" />
            <ellipse cx="138.2" cy="60.8" rx="6.2" ry="8.2" fill={`url(#${eyeGlassGrad})`} />
            <path d="M 135.5 66 C 137.5 68.2, 140.5 68, 142 65.5" fill="none" stroke="#f7cb75" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
            <circle cx="136.8" cy="57.4" r="2.3" fill="#ffffff" />
            <circle cx="140.4" cy="63.5" r="0.95" fill="#fff5d6" opacity="0.82" />
          </g>

          {/* LEFT GIANT CENTRAL AME EYE (cx=94, cy=69) */}
          <g>
            <ellipse cx="94" cy="69" rx="17.2" ry="19" fill="#eb9b3a" stroke="#110c0f" strokeWidth="2.8" />
            <ellipse cx="93.5" cy="68.8" rx="15.4" ry="17.2" fill={`url(#${eyeGlassGrad})`} />

            <g clipPath={`url(#${eyeLeftClip})`}>
              <g className="araki-pupils">
                <path d="M 82 60 C 86 53, 96 52, 102 56 C 95 57, 88 61, 84 67 Z" fill="#66d4be" opacity="0.42" />
                <path d="M 83 79 C 89 85, 100 85, 105 78 C 99 82, 90 82, 83 79 Z" fill="#ffd278" opacity="0.82" />
                <circle cx="94" cy="69.5" r="10.2" fill="#040508" />
                <circle cx="88.5" cy="62.2" r="5.1" fill="#ffffff" />
                <circle cx="101.2" cy="74.6" r="2.2" fill="#fff8e6" opacity="0.92" />
                <circle cx="95.4" cy="58.6" r="1.45" fill="#ffffff" opacity="0.78" />
              </g>
              <rect className="araki-blink-l" x="77" y="51" width="35" height="36" fill="#4b3f43" />
            </g>
            <ellipse cx="93.5" cy="68.8" rx="15.4" ry="17.2" fill="none" stroke="#110c0f" strokeWidth="1.6" />
          </g>

          {/* RIGHT GIANT CENTRAL AME EYE (cx=122, cy=64) */}
          <g>
            <ellipse cx="122" cy="64" rx="15.2" ry="17.4" fill="#eb9b3a" stroke="#110c0f" strokeWidth="2.8" />
            <ellipse cx="121.6" cy="63.8" rx="13.4" ry="15.6" fill={`url(#${eyeGlassGrad})`} />

            <g clipPath={`url(#${eyeRightClip})`}>
              <g className="araki-pupils">
                <path d="M 111 56 C 115 49, 124 48, 129 52 C 123 53, 117 57, 113 62 Z" fill="#66d4be" opacity="0.42" />
                <path d="M 112 73 C 118 78.5, 127 78.5, 132 72 C 126 75.5, 118 75.5, 112 73 Z" fill="#ffd278" opacity="0.82" />
                <circle cx="122" cy="64.5" r="9.2" fill="#040508" />
                <circle cx="117.2" cy="57.6" r="4.6" fill="#ffffff" />
                <circle cx="128.2" cy="69" r="1.95" fill="#fff8e6" opacity="0.92" />
                <circle cx="123.5" cy="54.2" r="1.35" fill="#ffffff" opacity="0.78" />
              </g>
              <rect className="araki-blink-r" x="107" y="47" width="31" height="33" fill="#4b3f43" />
            </g>
            <ellipse cx="121.6" cy="63.8" rx="13.4" ry="15.6" fill="none" stroke="#110c0f" strokeWidth="1.6" />
          </g>

          {/* ==============================================================
              BLACK BACKWARDS BASEBALL CAP WITH CASTRO'S EXOTICS LOGO!
              Perched snugly above Araki's big innocent eyes; visor juts
              cleanly out to the back-left, official circular logo patch
              prominently stitched on the front-right panel!
              ============================================================== */}
          <g className="araki-cap">
            {/* Soft contact shadow cast gently by cap rim onto plush forehead */}
            <path
              d="M 59 55 C 76 47, 114 44, 140 50 C 138 54, 115 49, 96 50 C 77 51, 64 56, 59 55 Z"
              fill="rgba(0, 0, 0, 0.45)"
            />

            {/* BACKWARDS VISOR (Brim extending proudly to the BACK-LEFT!) */}
            <path
              d="M 65 44 C 52 43, 39 46, 30 52 C 27 54.5, 29 58.5, 35 59.5 C 46 60.5, 58 58.5, 68 55 Z"
              fill={`url(#${visorGrad})`}
              stroke="#070609"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            {/* Crisp slate top-edge highlight so black visor pops against dark backdrop */}
            <path
              d="M 32 52.5 C 41 47.5, 52 45.2, 62 45.5"
              fill="none"
              stroke="#676e84"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.88"
            />
            {/* Subtle crimson underside piping along the bottom lip of the backwards visor */}
            <path
              d="M 32 57.5 C 42 59.2, 54 57.8, 65 54.5"
              fill="none"
              stroke="#d91a36"
              strokeWidth="1.7"
              strokeLinecap="round"
              opacity="0.92"
            />

            {/* Top Cap Squatchee Button */}
            <ellipse
              cx="96"
              cy="16.2"
              rx="5.2"
              ry="2.9"
              fill="#23252e"
              stroke="#070609"
              strokeWidth="2.2"
            />
            <path d="M 93.5 15.5 C 95 14.8, 97.5 14.8, 99 15.5" fill="none" stroke="#6c738a" strokeWidth="1.1" strokeLinecap="round" />

            {/* Main Sleek Matte-Black Cap Crown (6-panel snapback dome) */}
            <path
              d="M 59 53 C 58 31, 74 16, 98 16 C 122 16, 138 29, 140 48 C 122 43, 81 44, 59 53 Z"
              fill={`url(#${capGrad})`}
              stroke="#070609"
              strokeWidth="3.1"
              strokeLinejoin="round"
            />

            {/* Crisp rim light on top-left crown curve so black cap reads clearly */}
            <path
              d="M 65 37 C 69 24, 83 18.2, 98 18.2 C 110 18.2, 121 21.5, 129 28"
              fill="none"
              stroke="#5c6278"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.78"
            />

            {/* Hand-drawn Cap Panel Seams & Side Ventilation Eyelet */}
            <path
              d="M 94 17 C 84 24, 78 35, 76 47"
              fill="none"
              stroke="#3a3e4d"
              strokeWidth="1.4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <path
              d="M 99 17 C 110 21, 119 29, 126 44"
              fill="none"
              stroke="#2b2e3a"
              strokeWidth="1.3"
              strokeLinecap="round"
              opacity="0.8"
            />
            <circle cx="72" cy="37" r="1.8" fill="#0d0e12" stroke="#4f5569" strokeWidth="1" />

            {/* Lower Cap Sweatband Trim (crisp subtle stitched rim hugging forehead) */}
            <path
              d="M 60 51.5 C 80 43.2, 120 42.2, 139 47.2"
              fill="none"
              stroke="#454a5c"
              strokeWidth="1.6"
              strokeLinecap="round"
              opacity="0.85"
            />

            {/* OFFICIAL CASTRO'S EXOTICS CIRCULAR LOGO PATCH ON CAP! */}
            <g transform="rotate(-5 107 34.5)">
              {/* Embroidered patch base & subtle crimson stitch ring */}
              <circle
                cx="107"
                cy="34.5"
                r="12"
                fill="#070709"
                stroke="#e01e3c"
                strokeWidth="1.35"
              />
              <image
                href={logoUrl}
                x="95.4"
                y="22.9"
                width="23.2"
                height="23.2"
                clipPath={`url(#${logoClip})`}
                preserveAspectRatio="xMidYMid meet"
              />
            </g>
          </g>

          {/* ==============================================================
              2 SUPER-PLUSH FLUFFY PEDIPALPS TUCKED POLITELY UNDER THE EYES!
              ============================================================== */}
          {/* Left Plush Pedipalp (basal socket: 99, 89) */}
          <g className="araki-palp-l">
            <path
              d="M 92 85 C 85 92, 86 108, 97 113 C 107 117, 115 107, 113 94 C 112 87, 104 83, 92 85 Z"
              fill={`url(#${goldGrad})`}
              stroke="#110c0f"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M 93 91 C 92 98, 94 104, 98 108" fill="none" stroke="#fff8e2" strokeWidth="2" strokeLinecap="round" opacity="0.78" />
            <path
              d="M 88 97 L 82 99 M 89 105 L 84 109 M 96 112 L 95 118 M 104 113 L 106 119 M 111 106 L 116 109"
              stroke="#ffeec9"
              strokeWidth="1.3"
              strokeLinecap="round"
              opacity="0.82"
            />
          </g>

          {/* Right Plush Pedipalp (basal socket: 123, 85) */}
          <g className="araki-palp-r">
            <path
              d="M 116 83 C 111 91, 114 106, 124 109 C 134 111, 140 100, 137 88 C 135 81, 125 78, 116 83 Z"
              fill={`url(#${goldGrad})`}
              stroke="#110c0f"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            <path d="M 119 88 C 119 94, 121 100, 125 104" fill="none" stroke="#fff8e2" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
            <path
              d="M 116 103 L 113 109 M 124 109 L 124 115 M 133 106 L 138 110 M 137 97 L 143 98"
              stroke="#ffeec9"
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity="0.82"
            />
          </g>
        </g>

        {/* ================================================================
            LAYER 5: NEAR FOREGROUND CURIOUS FRONT LEG (L1)
            2-joint articulated spider leg (coxa: 84, 92 | knee: 96, 102)
            ================================================================ */}
        <g className="araki-leg-l1-coxa">
          <path d="M 84 92 L 96 102" fill="none" stroke="#110c0f" strokeWidth="12.2" strokeLinecap="round" />
          <path d="M 84 92 L 96 102" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="7.4" strokeLinecap="round" />
          <g className="araki-leg-l1-knee">
            <path d="M 96 102 C 109 113, 122 124, 134 134" fill="none" stroke="#110c0f" strokeWidth="11.6" strokeLinecap="round" />
            <path d="M 96 102 C 109 113, 122 124, 134 134" fill="none" stroke={`url(#${furLightGrad})`} strokeWidth="7" strokeLinecap="round" />
            <path d="M 114 117 L 120 122" stroke={`url(#${crimsonGrad})`} strokeWidth="6.4" strokeLinecap="round" />
            <path d="M 126 127 L 133 133" stroke={`url(#${goldGrad})`} strokeWidth="6.2" strokeLinecap="round" />
            <path
              d="M 104 113 L 100 119 M 117 124 L 114 130 M 131 134 L 137 137 M 129 125 L 135 123"
              stroke="#f8e5c4"
              strokeWidth="1.25"
              strokeLinecap="round"
              opacity="0.8"
            />
          </g>
        </g>
      </svg>
    </span>
  );
};
