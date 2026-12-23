/**
 * Cohesive, studio-grade custom SVG illustrations for Raahi's onboarding hero cards.
 * All three share a unified 180x180 viewBox, three-quarter perspective, top-left warm studio
 * lighting, soft ground contact shadows, and layered specular gradients without any raster assets.
 */

export function StayHouseIllustrationSvg() {
  return (
    <svg viewBox="0 0 180 180" fill="none" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="stay-ground" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#9D174D" stopOpacity="0.20" />
          <stop offset="100%" stopColor="#9D174D" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="stay-roof-front" x1="20%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="55%" stopColor="#E11D48" />
          <stop offset="100%" stopColor="#9F1239" />
        </linearGradient>
        <linearGradient id="stay-roof-side" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#881337" />
        </linearGradient>
        <linearGradient id="stay-wall-front" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#FFF7ED" />
          <stop offset="100%" stopColor="#FDE2E4" />
        </linearGradient>
        <linearGradient id="stay-wall-side" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FCE7F3" />
          <stop offset="100%" stopColor="#FBCFE8" />
        </linearGradient>
        <linearGradient id="stay-door" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#B45309" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>
        <linearGradient id="stay-window-glow" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="60%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Soft Contact Shadow */}
      <ellipse cx="90" cy="147" rx="64" ry="12" fill="url(#stay-ground)" />

      {/* Stone Base Plinth */}
      <path d="M31 134L96 144L147 128L88 119L31 134Z" fill="#E2E8F0" />
      <path d="M31 134L96 144V149L31 139V134Z" fill="#CBD5E1" />
      <path d="M96 144L147 128V133L96 149V144Z" fill="#94A3B8" />

      {/* Left Front Wall & Right Side Wall (3/4 Architectural Perspective) */}
      <path d="M36 80L96 90V142L36 132V80Z" fill="url(#stay-wall-front)" />
      <path d="M96 90L142 75V126L96 142V90Z" fill="url(#stay-wall-side)" />
      {/* Gable Peak on Left Front */}
      <path d="M36 80L66 47L96 90H36Z" fill="url(#stay-wall-front)" />

      {/* Chimney */}
      <path d="M112 42L123 39V64L112 67V42Z" fill="#9F1239" />
      <path d="M102 39L112 42V67L102 64V39Z" fill="#BE123C" />
      <path d="M100 37L112 40L125 37L113 34L100 37Z" fill="#881337" />

      {/* Roof Planes */}
      <path d="M66 42L122 36L149 77L96 92L66 42Z" fill="url(#stay-roof-side)" />
      {/* Subtle Roof Tile Lines */}
      <path
        d="M74 52L128 46M81 64L135 58M89 77L142 70"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Front Roof Ridge & Eave */}
      <path
        d="M27 81L66 40L99 91L93 94L66 50L33 84L27 81Z"
        fill="url(#stay-roof-front)"
      />
      <path d="M65 40L123 34" stroke="#FECDD3" strokeWidth="2.5" strokeLinecap="round" />

      {/* Wooden Porch Canopy + Front Door */}
      <path d="M55 103C55 97 60 93 66 94C72 95 76 100 76 106V137L55 134V103Z" fill="#92400E" />
      <path d="M57 104C57 99 61 96 66 97C70.5 98 74 102 74 106V135L57 132V104Z" fill="url(#stay-door)" />
      <circle cx="70.5" cy="117" r="1.8" fill="#FDE047" />
      {/* Porch Awning & Warm Lantern Glow */}
      <path d="M49 95L66 89L82 95L79 99L66 95L52 99L49 95Z" fill="#BE185D" />
      <circle cx="46" cy="103" r="3" fill="#FDE047" />
      <circle cx="46" cy="103" r="6" fill="#FDE047" fillOpacity="0.28" />

      {/* Gable Round Window */}
      <circle cx="66" cy="69" r="7.5" fill="#BE185D" />
      <circle cx="66" cy="69" r="5.5" fill="url(#stay-window-glow)" />

      {/* Right Side Warm Multi-Pane Windows */}
      <g>
        <path d="M106 96L121 91V111L106 116V96Z" fill="#BE185D" />
        <path d="M108 98L119 94V109L108 113V98Z" fill="url(#stay-window-glow)" />
        <path d="M113.5 96V111M108 105.5L119 101.5" stroke="#BE185D" strokeWidth="1.4" />
        {/* Window Planter Sill */}
        <path d="M104 116L123 110L124 113L105 119L104 116Z" fill="#9F1239" />
      </g>

      <g>
        <path d="M126 89L137 85V104L126 108V89Z" fill="#BE185D" />
        <path d="M127.5 91L135.5 88V102L127.5 105V91Z" fill="url(#stay-window-glow)" />
      </g>

      {/* Cozy Potted Shrubs & Entry Steps */}
      <path d="M53 136L77 140L73 145L49 141L53 136Z" fill="#F1F5F9" />
      <circle cx="43" cy="127" r="6.5" fill="#16A34A" />
      <circle cx="39" cy="129" r="4.5" fill="#22C55E" />
      <path d="M38 132H47L45.5 138H39.5L38 132Z" fill="#C2410C" />

      <circle cx="86" cy="133" r="6" fill="#15803D" />
      <circle cx="83" cy="135" r="4" fill="#22C55E" />
      <path d="M82 138H90L88.5 144H83.5L82 138Z" fill="#C2410C" />
    </svg>
  );
}

export function RideCarIllustrationSvg() {
  return (
    <svg viewBox="0 0 180 180" fill="none" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="ride-ground" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4C1D95" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#4C1D95" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ride-body-main" x1="15%" y1="15%" x2="85%" y2="85%">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="45%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id="ride-body-side" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
        <linearGradient id="ride-roof-silver" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="ride-glass" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
        <linearGradient id="ride-pin" x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#A855F7" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#4C1D95" />
        </linearGradient>
      </defs>

      {/* Road Contact Shadow */}
      <ellipse cx="90" cy="144" rx="68" ry="13" fill="url(#ride-ground)" />

      {/* Dimensional Floating Location Pin Above Roof */}
      <g>
        <ellipse cx="94" cy="70" rx="10" ry="3" fill="#4C1D95" fillOpacity="0.20" />
        <path
          d="M94 20C82.402 20 73 29.402 73 41C73 55.2 94 69 94 69C94 69 115 55.2 115 41C115 29.402 105.598 20 94 20Z"
          fill="url(#ride-pin)"
        />
        <path
          d="M82 32C85 26 91 23 98 24"
          stroke="#E9D5FF"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.7"
        />
        <circle cx="94" cy="40" r="8.5" fill="#FFFFFF" />
        <circle cx="94" cy="40" r="4" fill="#1E3A8A" />
      </g>

      {/* Modern 3/4 Passenger Car Silhouette */}
      {/* Rear Bumper & Underbody Shadow */}
      <path d="M24 119C24 128 32 133 44 134L104 138C136 140 156 130 156 116V109L24 119Z" fill="#2E1065" />

      {/* Main Car Body Lower Shell */}
      <path
        d="M23 108C23 99 30 91 40 89L65 69C72 64 82 62 95 62H112C125 62 134 67 141 78L152 93C156 99 158 106 156 114C154 124 143 130 124 132L52 128C32 127 23 119 23 108Z"
        fill="url(#ride-body-main)"
      />

      {/* Side Sculpted Shading Plane */}
      <path
        d="M82 103L149 92C155 96 157 104 155 113C152 123 141 129 124 131L82 129V103Z"
        fill="url(#ride-body-side)"
        fillOpacity="0.65"
      />

      {/* Crisp Two-Tone Silver Roof */}
      <path
        d="M57 74C65 66 77 62 95 62H112C122 62 129 66 135 74L114 77H63L57 74Z"
        fill="url(#ride-roof-silver)"
      />

      {/* Panoramic Front Windshield & Side Windows */}
      <path d="M62 74L92 75L84 95H43L62 74Z" fill="url(#ride-glass)" />
      {/* Windshield Glass Reflection */}
      <path d="M63 77L71 77L59 92H51L63 77Z" fill="#FFFFFF" fillOpacity="0.22" />
      {/* Side Cabin Windows */}
      <path d="M98 75L133 74L142 89L95 95L98 75Z" fill="url(#ride-glass)" />
      <path d="M118 75V92" stroke="#1E293B" strokeWidth="2.5" />

      {/* Hood Specular Line */}
      <path
        d="M36 96C47 94 61 95 75 98"
        stroke="#EDE9FE"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Warm Glowing Headlights */}
      <path d="M27 101C32 99 41 100 44 105C41 108 32 108 26 105L27 101Z" fill="#FEF08A" />
      <path d="M68 103C74 101 83 102 86 107C82 110 72 110 67 107L68 103Z" fill="#FEF9C3" />

      {/* Front Grille */}
      <rect x="44" y="109" width="22" height="9" rx="4.5" fill="#1E1B4B" />
      <path d="M48 113.5H62" stroke="#A78BFA" strokeWidth="1.5" strokeLinecap="round" />

      {/* Side Mirror */}
      <ellipse cx="90" cy="92" rx="5.5" ry="3.8" fill="#6D28D9" stroke="#DDD6FE" strokeWidth="1.2" />

      {/* Front & Rear Alloy Wheels */}
      <g>
        <circle cx="96" cy="127" r="16" fill="#0F172A" />
        <circle cx="96" cy="127" r="10.5" fill="#E2E8F0" />
        <circle cx="96" cy="127" r="4.2" fill="#475569" />
        <path
          d="M96 117V137M86 127H106M89 120L103 134M103 120L89 134"
          stroke="#94A3B8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>

      <g>
        <circle cx="141" cy="117" r="13.5" fill="#0F172A" />
        <circle cx="141" cy="117" r="8.8" fill="#E2E8F0" />
        <circle cx="141" cy="117" r="3.4" fill="#475569" />
        <path
          d="M141 108.5V125.5M132.5 117H149.5"
          stroke="#94A3B8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export function FoodThaliIllustrationSvg() {
  return (
    <svg viewBox="0 0 180 180" fill="none" className="h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id="food-ground" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="food-plate-rim" x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <radialGradient id="food-plate-inner" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="70%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </radialGradient>
        <linearGradient id="food-roti" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <radialGradient id="food-dal" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FACC15" />
          <stop offset="70%" stopColor="#EAB308" />
          <stop offset="100%" stopColor="#CA8A04" />
        </radialGradient>
        <radialGradient id="food-sabzi" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FB923C" />
          <stop offset="65%" stopColor="#EA580C" />
          <stop offset="100%" stopColor="#9A3412" />
        </radialGradient>
        <linearGradient id="food-bowl-steel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>

      {/* Plate Contact Shadow */}
      <ellipse cx="90" cy="126" rx="74" ry="34" fill="url(#food-ground)" />

      {/* Gleaming Steel Thali Platter (3/4 Tilted Perspective) */}
      <ellipse cx="90" cy="100" rx="73" ry="50" fill="url(#food-plate-rim)" />
      <ellipse cx="90" cy="98" rx="68" ry="46" fill="#F8FAFC" />
      <ellipse cx="90" cy="98" rx="63" ry="41" fill="url(#food-plate-inner)" />
      {/* Rim Highlight */}
      <path
        d="M31 85C42 64 78 55 118 61"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* 1. Katori Bowl — Tadka Dal (Top Left) */}
      <g>
        <ellipse cx="76" cy="76" rx="22" ry="15" fill="url(#food-bowl-steel)" />
        <ellipse cx="76" cy="74" rx="19" ry="12" fill="url(#food-dal)" />
        <path
          d="M68 74C71 70 79 70 83 75"
          stroke="#DC2626"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <circle cx="72" cy="76" r="1.4" fill="#78350F" />
        <circle cx="80" cy="71" r="1.3" fill="#78350F" />
        <circle cx="76" cy="74" r="2.2" fill="#16A34A" />
      </g>

      {/* 2. Steaming Fluffy Basmati Rice Mound (Top Right) */}
      <g>
        <ellipse cx="122" cy="83" rx="21" ry="14" fill="#E2E8F0" />
        <path
          d="M102 83C104 68 113 62 122 62C131 62 140 68 142 83C135 91 109 91 102 83Z"
          fill="#FFFFFF"
        />
        <path
          d="M114 72L118 70M125 69L129 72M119 78L124 77M111 79L115 81M129 78L133 80"
          stroke="#CBD5E1"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <ellipse cx="122" cy="64" rx="4" ry="2.2" transform="rotate(-18 122 64)" fill="#16A34A" />
        <ellipse cx="126" cy="65" rx="3.2" ry="1.8" transform="rotate(24 126 65)" fill="#22C55E" />
      </g>

      {/* 3. Katori Bowl — Spiced Vegetable Sabzi (Right Bottom) */}
      <g>
        <ellipse cx="124" cy="112" rx="21" ry="14.5" fill="url(#food-bowl-steel)" />
        <ellipse cx="124" cy="110" rx="18" ry="11.5" fill="url(#food-sabzi)" />
        <rect x="116" y="106" width="5.5" height="4.5" rx="1.2" fill="#FEF3C7" />
        <rect x="126" y="109" width="5" height="4.5" rx="1.2" fill="#FDE68A" />
        <circle cx="123" cy="105" r="2" fill="#16A34A" />
        <circle cx="118" cy="113" r="1.9" fill="#22C55E" />
        <circle cx="131" cy="107" r="1.8" fill="#16A34A" />
      </g>

      {/* 4. Soft Folded Warm Rotis / Chapatis (Left Bottom Foreground) */}
      <g>
        <ellipse cx="64" cy="113" rx="25" ry="15" transform="rotate(-10 64 113)" fill="#D97706" />
        <ellipse cx="64" cy="111" rx="24" ry="14" transform="rotate(-10 64 111)" fill="url(#food-roti)" />
        <path
          d="M42 104C46 92 64 87 82 93C92 97 96 105 90 113C82 121 57 122 45 113C42 110 41 107 42 104Z"
          fill="url(#food-roti)"
          stroke="#B45309"
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />
        <circle cx="57" cy="100" r="2.6" fill="#92400E" fillOpacity="0.55" />
        <circle cx="71" cy="99" r="3" fill="#92400E" fillOpacity="0.5" />
        <circle cx="65" cy="108" r="2.2" fill="#92400E" fillOpacity="0.45" />
        <circle cx="79" cy="107" r="2.4" fill="#92400E" fillOpacity="0.5" />
        <circle cx="52" cy="107" r="1.8" fill="#92400E" fillOpacity="0.45" />
      </g>

      {/* 5. Crisp Salad & Lemon Accent (Center Front) */}
      <g>
        <circle cx="96" cy="126" r="6" fill="#86EFAC" stroke="#16A34A" strokeWidth="1.2" />
        <circle cx="103" cy="124" r="5" fill="#FDE047" />
        <circle cx="103" cy="124" r="2.5" fill="#FEF9C3" />
      </g>
    </svg>
  );
}
