export default function DocumentIntelligenceBg() {
  return (
    <div
      aria-hidden="true"
      className="briefready-bg-layer pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Soft ambient blue & mint radial washes — airy and unobtrusive */}
      <div className="absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full bg-[#3978E8]/[0.08] blur-[110px]" />
      <div className="absolute top-10 -right-24 h-[480px] w-[480px] rounded-full bg-[#69B9AD]/[0.12] blur-[110px]" />
      <div className="absolute bottom-0 left-1/3 h-[340px] w-[560px] rounded-full bg-[#3978E8]/[0.05] blur-[120px]" />

      {/* Subtle architectural dot grid fading smoothly toward edges */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.45]"
        xmlns="http://www.w3.org/2000/svg"
        style={{
          maskImage: 'radial-gradient(ellipse 80% 75% at 50% 45%, black 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 80% 75% at 50% 45%, black 35%, transparent 100%)',
        }}
      >
        <defs>
          <pattern
            id="briefready-grid"
            width="28"
            height="28"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.5" cy="1.5" r="1" fill="#CBD5E1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#briefready-grid)" />
      </svg>

      {/* Delicate sweeping connector arcs at outer margins */}
      <svg
        className="absolute inset-0 h-full w-full opacity-45"
        viewBox="0 0 1440 720"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M -40 160 C 140 120, 260 220, 420 180"
          stroke="#3978E8"
          strokeOpacity="0.16"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <path
          d="M 1040 540 C 1180 480, 1290 560, 1480 510"
          stroke="#69B9AD"
          strokeOpacity="0.26"
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <circle cx="420" cy="180" r="3.5" fill="#3978E8" fillOpacity="0.25" />
        <circle cx="1040" cy="540" r="3.5" fill="#69B9AD" fillOpacity="0.32" />
      </svg>
    </div>
  );
}
