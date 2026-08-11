// =========================================================================
// 1. BIRD OF PARADISE — Raggiana Bird of Paradise (Paradisaea raggiana).
//    Facing LEFT in display posture. Realistic proportions, filamentous
//    crimson-gold flank plumes, long tail wires, perched on a branch.
// =========================================================================
export function BirdOfParadise({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 380 340" className={className} fill="none">
      <defs>
        <radialGradient id="bop-glow" cx="0.48" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#D4A934" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#D4A934" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="body-grad" x1="0.4" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stopColor="#3A2214" />
          <stop offset="60%" stopColor="#2B170E" />
          <stop offset="100%" stopColor="#1A0E0A" />
        </linearGradient>
        <linearGradient id="wing-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4A2E1B" />
          <stop offset="50%" stopColor="#3A2214" />
          <stop offset="100%" stopColor="#2B170E" />
        </linearGradient>
      </defs>

      <circle cx="170" cy="160" r="130" fill="url(#bop-glow)" />

      {/* ===== FLANK PLUMES ===== */}
      {/* Layer 1 — outermost spray (crimson → gold tips) */}
      <path d="M 158 182 Q 225 88 318 18 Q 238 96 162 176 Z" fill="#E01B12" opacity="0.18" />
      <path d="M 156 184 Q 235 94 330 38 Q 248 102 160 178 Z" fill="#F04A18" opacity="0.22" />
      <path d="M 155 186 Q 242 102 342 62 Q 255 112 158 180 Z" fill="#E01B12" opacity="0.25" />
      <path d="M 156 188 Q 248 112 348 88 Q 260 120 160 182 Z" fill="#F04A18" opacity="0.28" />
      <path d="M 158 190 Q 252 120 344 118 Q 262 128 162 184 Z" fill="#E01B12" opacity="0.28" />
      <path d="M 160 192 Q 250 130 332 148 Q 258 136 164 186 Z" fill="#F04A18" opacity="0.25" />
      <path d="M 162 194 Q 244 138 312 172 Q 252 142 166 188 Z" fill="#E01B12" opacity="0.22" />

      {/* Layer 2 — mid plumes with gold emphasis */}
      <path d="M 160 184 Q 232 98 320 42 Q 240 106 164 180 Z" fill="#F4B321" opacity="0.15" />
      <path d="M 158 186 Q 242 108 336 72 Q 250 116 162 182 Z" fill="#D4A934" opacity="0.18" />
      <path d="M 159 188 Q 248 118 342 98 Q 255 124 163 184 Z" fill="#F4B321" opacity="0.20" />
      <path d="M 161 190 Q 250 126 338 128 Q 256 132 165 186 Z" fill="#D4A934" opacity="0.18" />
      <path d="M 163 192 Q 246 134 318 158 Q 252 138 167 188 Z" fill="#F4B321" opacity="0.15" />

      {/* Layer 3 — filamentous stroke plumes (feather-like wisps) */}
      <path d="M 160 184 Q 218 96 308 22" fill="none" stroke="#E01B12" strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
      <path d="M 158 186 Q 225 100 322 30" fill="none" stroke="#F04A18" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
      <path d="M 157 188 Q 232 106 334 48" fill="none" stroke="#E01B12" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
      <path d="M 158 190 Q 238 112 342 68" fill="none" stroke="#F04A18" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
      <path d="M 160 192 Q 242 118 346 90" fill="none" stroke="#E01B12" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
      <path d="M 162 194 Q 244 124 344 110" fill="none" stroke="#D4A934" strokeWidth="1.5" strokeLinecap="round" opacity="0.4" />
      <path d="M 164 196 Q 244 130 336 130" fill="none" stroke="#F04A18" strokeWidth="1.8" strokeLinecap="round" opacity="0.4" />
      <path d="M 166 198 Q 240 136 322 152" fill="none" stroke="#D4A934" strokeWidth="1.5" strokeLinecap="round" opacity="0.35" />
      <path d="M 168 200 Q 234 140 304 172" fill="none" stroke="#E01B12" strokeWidth="1.5" strokeLinecap="round" opacity="0.3" />

      {/* Layer 4 — gold tip highlights on filaments */}
      <path d="M 305 28 Q 310 24 316 22" fill="none" stroke="#F4B321" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <path d="M 330 45 Q 334 42 338 40" fill="none" stroke="#F4B321" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <path d="M 340 70 Q 344 68 346 66" fill="none" stroke="#D4A934" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <path d="M 344 92 Q 346 90 348 88" fill="none" stroke="#F4B321" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
      <path d="M 342 112 Q 344 110 345 108" fill="none" stroke="#D4A934" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
      <path d="M 334 132 Q 336 130 337 128" fill="none" stroke="#F4B321" strokeWidth="2" strokeLinecap="round" opacity="0.45" />

      {/* ===== TAIL WIRES (long ornamental filaments) ===== */}
      <path d="M 150 218 Q 148 240 145 262 Q 142 285 138 310 Q 136 322 134 330" fill="none" stroke="#1A1A1A" strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
      <path d="M 142 220 Q 138 242 134 265 Q 130 288 126 312 Q 124 324 122 332" fill="none" stroke="#1A1A1A" strokeWidth="0.7" strokeLinecap="round" opacity="0.6" />
      <path d="M 155 216 Q 154 238 152 258 Q 150 278 148 298 Q 146 310 145 320" fill="none" stroke="#1A1A1A" strokeWidth="0.6" strokeLinecap="round" opacity="0.55" />
      <path d="M 136 218 Q 132 238 128 258 Q 124 278 120 298 Q 118 308 116 318" fill="none" stroke="#1A1A1A" strokeWidth="0.65" strokeLinecap="round" opacity="0.5" />

      {/* ===== BODY ===== */}
      <ellipse cx="132" cy="188" rx="28" ry="38" fill="url(#body-grad)" />
      <ellipse cx="128" cy="194" rx="22" ry="32" fill="#1A0E0A" opacity="0.5" />
      <ellipse cx="126" cy="200" rx="18" ry="24" fill="#2B170E" opacity="0.3" />

      {/* ===== UPPER WING (folded) ===== */}
      <path d="M 140 168 Q 158 164 166 174 Q 170 184 168 196 Q 162 206 152 210 Q 142 204 138 188 Z" fill="url(#wing-grad)" />
      <path d="M 142 172 Q 156 168 162 176 Q 166 184 164 194 Q 158 202 150 204 Q 144 200 142 188 Z" fill="#4A2E1B" opacity="0.4" />
      <path d="M 145 176 Q 154 173 158 178 Q 160 184 158 192 Q 154 196 148 198 Z" fill="#3A2214" opacity="0.3" />

      {/* Wing feather strokes */}
      <path d="M 156 178 Q 160 182 159 188" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.4" />
      <path d="M 152 176 Q 156 180 155 186" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.35" />
      <path d="M 148 174 Q 152 178 151 184" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.3" />

      {/* ===== HEAD ===== */}
      <ellipse cx="102" cy="140" rx="16" ry="17" fill="#2B170E" />
      <ellipse cx="100" cy="138" rx="14" ry="15" fill="#3A2214" opacity="0.6" />

      {/* Crown feather tufts */}
      <path d="M 94 124 Q 100 114 110 118 Q 104 122 97 126 Z" fill="#4A2E1B" opacity="0.5" />
      <path d="M 92 126 Q 98 116 108 120 Q 102 124 95 128 Z" fill="#3A2214" opacity="0.4" />
      <path d="M 90 128 Q 96 118 106 122 Q 100 126 93 130 Z" fill="#2B170E" opacity="0.3" />

      {/* Nape / neck feathering */}
      <path d="M 110 148 Q 115 152 112 158 Q 108 154 106 150 Z" fill="#4A2E1B" opacity="0.4" />
      <path d="M 108 146 Q 113 150 111 156 Q 107 152 105 148 Z" fill="#3A2214" opacity="0.3" />

      {/* Eye — yellow iris, dark pupil, highlight */}
      <circle cx="96" cy="136" r="4.5" fill="#F4B321" />
      <circle cx="95.5" cy="135.5" r="2.8" fill="#111" />
      <circle cx="94.5" cy="134" r="1" fill="white" opacity="0.85" />
      <circle cx="96.5" cy="137" r="0.4" fill="white" opacity="0.3" />

      {/* Eye ring */}
      <circle cx="96" cy="136" r="4.5" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.5" />

      {/* Beak — long, slender, slightly curved, greyish */}
      <path d="M 86 141 Q 72 139 50 137 Q 66 142 85 144 Z" fill="#7A7A7A" />
      <path d="M 86 141 Q 72 139 50 137 Q 60 140 82 142 Z" fill="#8A8A8A" opacity="0.5" />
      <path d="M 84 143 Q 72 141 54 138 Q 66 143 82 144 Z" fill="#9A9A9A" opacity="0.3" />
      <path d="M 54 138 Q 68 140 85 142" fill="none" stroke="#4A4A4A" strokeWidth="0.6" opacity="0.4" />
      <path d="M 86 141 Q 74 140 56 138" fill="none" stroke="#5A5A5A" strokeWidth="0.4" opacity="0.3" />

      {/* Lower mandible line */}
      <path d="M 50 137 Q 65 141 84 144" fill="none" stroke="#6A6A6A" strokeWidth="0.5" opacity="0.4" />

      {/* ===== FEET & LEGS ===== */}
      {/* Left leg */}
      <path d="M 120 220 L 118 240" stroke="#5A5A5A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 118 240 L 114 250 M 118 240 L 120 252 M 118 240 L 126 250" stroke="#5A5A5A" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M 114 250 Q 112 248 114 250" fill="none" stroke="#4A4A4A" strokeWidth="0.6" />
      <path d="M 120 252 Q 118 250 120 252" fill="none" stroke="#4A4A4A" strokeWidth="0.6" />
      <path d="M 126 250 Q 124 248 126 250" fill="none" stroke="#4A4A4A" strokeWidth="0.6" />

      {/* Right leg */}
      <path d="M 136 222 L 134 242" stroke="#5A5A5A" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M 134 242 L 130 252 M 134 242 L 136 254 M 134 242 L 140 252" stroke="#5A5A5A" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M 130 252 Q 128 250 130 252" fill="none" stroke="#4A4A4A" strokeWidth="0.6" />
      <path d="M 136 254 Q 134 252 136 254" fill="none" stroke="#4A4A4A" strokeWidth="0.6" />
      <path d="M 140 252 Q 138 250 140 252" fill="none" stroke="#4A4A4A" strokeWidth="0.6" />

      {/* ===== BRANCH ===== */}
      <path d="M 40 258 Q 80 254 120 256 Q 160 258 200 254 Q 240 250 280 252 Q 320 254 360 252" fill="none" stroke="#1A0E0A" strokeWidth="6" strokeLinecap="round" />
      <path d="M 40 258 Q 80 254 120 256 Q 160 258 200 254 Q 240 250 280 252 Q 320 254 360 252" fill="none" stroke="#3A2214" strokeWidth="2.5" strokeLinecap="round" opacity="0.4" />
      <path d="M 40 256 Q 80 252 120 254 Q 160 256 200 252 Q 240 248 280 250 Q 320 252 360 250" fill="none" stroke="#4A2E1B" strokeWidth="1" strokeLinecap="round" opacity="0.3" />

      {/* Branch texture / bark lines */}
      <path d="M 55 258 Q 60 256 65 258" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.3" />
      <path d="M 85 256 Q 90 254 95 256" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.3" />
      <path d="M 140 257 Q 145 255 150 257" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.25" />
      <path d="M 175 255 Q 180 253 185 255" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.25" />
      <path d="M 220 253 Q 225 251 230 253" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.25" />
      <path d="M 260 252 Q 265 250 270 252" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.2" />
      <path d="M 310 253 Q 315 251 320 253" fill="none" stroke="#2B170E" strokeWidth="0.6" opacity="0.2" />

      {/* Small branch knot */}
      <ellipse cx="150" cy="256" rx="2" ry="1.5" fill="#1A0E0A" opacity="0.4" />
      <ellipse cx="230" cy="253" rx="1.5" ry="1" fill="#1A0E0A" opacity="0.35" />
    </svg>
  );
}


// =========================================================================
// 2. KUNDU DRUM — Traditional PNG hourglass drum
// =========================================================================
export function KunduDrum({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 72" className={className} fill="none">
      <defs>
        <linearGradient id="kundu-body" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#1A0E0A" />
          <stop offset="30%" stopColor="#2B170E" />
          <stop offset="50%" stopColor="#3D1F12" />
          <stop offset="70%" stopColor="#2B170E" />
          <stop offset="100%" stopColor="#1A0E0A" />
        </linearGradient>
        <radialGradient id="drum-head" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#F4E7CF" />
          <stop offset="80%" stopColor="#E8D5B0" />
          <stop offset="100%" stopColor="#D4B896" />
        </radialGradient>
      </defs>
      <path d="M 6 8 C 6 8, 18 20, 14 36 C 10 52, 20 58, 20 58 C 20 58, 30 52, 26 36 C 22 20, 34 8, 34 8 Z" fill="url(#kundu-body)" stroke="#D4A934" strokeWidth="0.8" opacity="0.9" />
      <rect x="4" y="5" width="32" height="3.5" rx="1" fill="#D4A934" opacity="0.85" />
      <rect x="4" y="5" width="32" height="1.5" rx="0.5" fill="#F4B321" opacity="0.4" />
      <rect x="4.5" y="57.5" width="31" height="3.5" rx="1" fill="#D4A934" opacity="0.85" />
      <rect x="4.5" y="57.5" width="31" height="1.5" rx="0.5" fill="#F4B321" opacity="0.4" />
      <ellipse cx="20" cy="5" rx="16" ry="3" fill="url(#drum-head)" opacity="0.9" />
      <ellipse cx="20" cy="5" rx="16" ry="3" fill="none" stroke="#C4A87A" strokeWidth="0.4" opacity="0.5" />
      <path d="M 20 18 L 24 24 L 20 30 L 16 24 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" opacity="0.6" />
      <path d="M 20 30 L 24 36 L 20 42 L 16 36 Z" fill="none" stroke="#D4A934" strokeWidth="0.6" opacity="0.5" />
      <path d="M 20 42 L 23 47 L 20 52 L 17 47 Z" fill="none" stroke="#D4A934" strokeWidth="0.5" opacity="0.4" />
      <path d="M 20 12 L 23 15 L 20 18 L 17 15 Z" fill="none" stroke="#D4A934" strokeWidth="0.5" opacity="0.45" />
      <path d="M 13 24 L 17 27 L 13 30 L 9 27 Z" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
      <path d="M 27 24 L 31 27 L 27 30 L 23 27 Z" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
      <path d="M 7 14 C 12 16, 28 16, 33 14" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.35" />
      <path d="M 8.5 15 C 13 17, 27 17, 31.5 15" fill="none" stroke="#D4A934" strokeWidth="0.3" opacity="0.25" />
      <ellipse cx="20" cy="55" rx="2" ry="1.5" fill="#D4A934" opacity="0.3" />
      <path d="M 34 8 C 30 8, 26 36, 30 58 C 32 58, 34 58, 34 58 Z" fill="#000" opacity="0.15" />
    </svg>
  );
}


// =========================================================================
// 3. SEPIK ZIGZAG BORDER — Hand-carved triangular motif
// =========================================================================
export function SepikBorder({ className = "" }: { className?: string }) {
  return (
    <svg className={className} preserveAspectRatio="none" viewBox="0 0 400 36" fill="none">
      <defs>
        <pattern id="sepik-zig" x="0" y="0" width="48" height="36" patternUnits="userSpaceOnUse">
          <path d="M 0 36 L 8 6 L 16 36 L 24 4 L 32 36 L 40 6 L 48 36" fill="#1A0E0A" opacity="0.9" />
          <path d="M 8 6 L 12 22 L 16 36" fill="none" stroke="#8A4B14" strokeWidth="1.2" opacity="0.6" />
          <path d="M 24 4 L 28 20 L 32 36" fill="none" stroke="#8A4B14" strokeWidth="1.2" opacity="0.6" />
          <path d="M 40 6 L 44 22" fill="none" stroke="#8A4B14" strokeWidth="1.2" opacity="0.6" />
          <path d="M 8 8 L 12 22 L 16 34" fill="none" stroke="#D4A934" strokeWidth="0.5" opacity="0.35" />
          <path d="M 24 6 L 28 20 L 32 34" fill="none" stroke="#D4A934" strokeWidth="0.5" opacity="0.35" />
          <circle cx="8" cy="6" r="1.5" fill="#D4A934" opacity="0.4" />
          <circle cx="24" cy="4" r="1.5" fill="#D4A934" opacity="0.4" />
          <circle cx="40" cy="6" r="1.5" fill="#D4A934" opacity="0.4" />
          <path d="M 0 33 L 48 33" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.2" />
        </pattern>
      </defs>
      <rect width="100%" height="36" fill="url(#sepik-zig)" />
      <rect y="32" width="100%" height="4" fill="#000" opacity="0.2" />
    </svg>
  );
}


// =========================================================================
// 4. DIAMOND EYE PATTERN — Background texture
// =========================================================================
export function DiamondEyePattern({ className = "" }: { className?: string }) {
  return (
    <svg className={className} preserveAspectRatio="none" viewBox="0 0 144 144" fill="none">
      <defs>
        <pattern id="diamond-eye" x="0" y="0" width="72" height="72" patternUnits="userSpaceOnUse">
          <path d="M 36 4 L 68 36 L 36 68 L 4 36 Z" fill="none" stroke="#D4A934" strokeWidth="0.8" />
          <path d="M 36 14 L 58 36 L 36 58 L 14 36 Z" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.5" />
          <circle cx="36" cy="36" r="3" fill="#D4A934" opacity="0.4" />
          <path d="M 4 4 L 8 8 L 4 12 L 0 8 Z" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
          <path d="M 68 4 L 72 8 L 68 12 L 64 8 Z" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
          <path d="M 4 60 L 8 64 L 4 68 L 0 64 Z" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
          <path d="M 68 60 L 72 64 L 68 68 L 64 64 Z" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#diamond-eye)" />
    </svg>
  );
}


// =========================================================================
// 5. CHEVRON SPEAR PATTERN — Forward-moving shield motif (>>>)
// =========================================================================
export function ChevronSpear({ className = "" }: { className?: string }) {
  return (
    <svg className={className} preserveAspectRatio="none" viewBox="0 0 200 16" fill="none">
      <defs>
        <pattern id="chevron-spear" x="0" y="0" width="32" height="16" patternUnits="userSpaceOnUse">
          <path d="M 0 16 L 8 4 L 16 16 L 24 4 L 32 16" fill="none" stroke="#D4A934" strokeWidth="0.7" opacity="0.35" />
          <path d="M 4 16 L 8 8 L 12 16" fill="none" stroke="#8B1A1A" strokeWidth="0.4" opacity="0.25" />
          <path d="M 20 16 L 24 8 L 28 16" fill="none" stroke="#8B1A1A" strokeWidth="0.4" opacity="0.25" />
          <circle cx="8" cy="4" r="1" fill="#D4A934" opacity="0.3" />
          <circle cx="24" cy="4" r="1" fill="#D4A934" opacity="0.3" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#chevron-spear)" />
    </svg>
  );
}


// =========================================================================
// 6. WOVEN BASKET DIVIDER — Interlocking diamond ornament
// =========================================================================
export function WovenDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none">
      <defs>
        <linearGradient id="woven-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#D4A934" />
          <stop offset="100%" stopColor="#B8860B" />
        </linearGradient>
      </defs>
      <path d="M 12 2 L 22 12 L 12 22 L 2 12 Z" fill="none" stroke="url(#woven-g)" strokeWidth="1.2" />
      <path d="M 12 6 L 18 12 L 12 18 L 6 12 Z" fill="none" stroke="url(#woven-g)" strokeWidth="0.8" opacity="0.7" />
      <circle cx="12" cy="12" r="1.5" fill="#D4A934" opacity="0.5" />
      <path d="M 6 12 L 12 6" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
      <path d="M 12 18 L 18 12" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.3" />
    </svg>
  );
}


// =========================================================================
// 7. WOOD GRAIN — Subtle vertical grain lines
// =========================================================================
export function WoodGrain({ className = "" }: { className?: string }) {
  return (
    <svg className={className} preserveAspectRatio="none" viewBox="0 0 100 100" fill="none">
      {Array.from({ length: 40 }).map((_, i) => {
        const y = i * 12 + 5;
        const w1 = 40 + Math.sin(i * 0.7) * 20;
        const w2 = 60 + Math.cos(i * 1.1) * 15;
        return (
          <line key={i} x1={`${w1}%`} y1={y} x2={`${w2}%`} y2={y + 3} stroke="#D4A934" strokeWidth={0.4 + (i % 3) * 0.2} opacity={0.12 + (i % 5) * 0.02} />
        );
      })}
    </svg>
  );
}


// =========================================================================
// 8. TAPA BORDER PATTERN — Tribal pattern strip for footer
//    Alternating chevrons/zigzags in red, gold, green, dark brown
// =========================================================================
export function TapaBorderStrip({ className = "" }: { className?: string }) {
  return (
    <svg className={className} preserveAspectRatio="none" viewBox="0 0 400 24" fill="none">
      <defs>
        <pattern id="tapa-strip" x="0" y="0" width="80" height="24" patternUnits="userSpaceOnUse">
          <rect x="0" y="0" width="20" height="24" fill="#8B1A1A" opacity="0.4" />
          <path d="M 0 0 L 20 24 L 40 0 L 60 24 L 80 0" fill="none" stroke="#D4A934" strokeWidth="1" opacity="0.5" />
          <path d="M 10 12 L 30 12" fill="none" stroke="#2E7D32" strokeWidth="0.6" opacity="0.35" />
          <path d="M 50 12 L 70 12" fill="none" stroke="#2E7D32" strokeWidth="0.6" opacity="0.35" />
          <path d="M 20 0 L 25 8 L 30 0" fill="none" stroke="#D4A934" strokeWidth="0.5" opacity="0.3" />
          <path d="M 20 24 L 25 16 L 30 24" fill="none" stroke="#D4A934" strokeWidth="0.5" opacity="0.3" />
          <circle cx="0" cy="0" r="1.5" fill="#D4A934" opacity="0.3" />
          <circle cx="40" cy="0" r="1.5" fill="#D4A934" opacity="0.3" />
          <circle cx="80" cy="0" r="1.5" fill="#D4A934" opacity="0.3" />
          <circle cx="0" cy="24" r="1.5" fill="#D4A934" opacity="0.3" />
          <circle cx="40" cy="24" r="1.5" fill="#D4A934" opacity="0.3" />
          <circle cx="80" cy="24" r="1.5" fill="#D4A934" opacity="0.3" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#tapa-strip)" />
      <rect y="22" width="100%" height="2" fill="#1A0E0A" opacity="0.3" />
    </svg>
  );
}


// =========================================================================
// 9. FOOTER ZIGZAG — Zigzag pattern in green and yellow
// =========================================================================
export function FooterZigzag({ className = "" }: { className?: string }) {
  return (
    <svg className={className} preserveAspectRatio="none" viewBox="0 0 200 12" fill="none">
      <defs>
        <pattern id="foot-zig" x="0" y="0" width="24" height="12" patternUnits="userSpaceOnUse">
          <path d="M 0 12 L 6 0 L 12 12 L 18 0 L 24 12" fill="none" stroke="#2E7D32" strokeWidth="0.6" opacity="0.3" />
          <path d="M 3 12 L 6 4 L 9 12" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.2" />
          <path d="M 15 12 L 18 4 L 21 12" fill="none" stroke="#D4A934" strokeWidth="0.4" opacity="0.2" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#foot-zig)" />
    </svg>
  );
}
