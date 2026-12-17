export default function DocumentIntelligenceBg() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Soft ambient blue & mint radial washes */}
      <div className="absolute -top-32 -left-24 h-[520px] w-[520px] rounded-full bg-[#3978E8]/[0.07] blur-[100px]" />
      <div className="absolute top-12 -right-24 h-[460px] w-[460px] rounded-full bg-[#69B9AD]/[0.10] blur-[100px]" />
      <div className="absolute bottom-0 left-1/3 h-[380px] w-[520px] rounded-full bg-[#3978E8]/[0.04] blur-[120px]" />

      {/* Subtle architectural dot grid */}
      <svg
        className="absolute inset-0 h-full w-full opacity-[0.35]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id="briefready-grid"
            width="32"
            height="32"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="1.5" cy="1.5" r="1" fill="#CBD5E1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#briefready-grid)" />
      </svg>

      {/* Connected workflow lines & nodes */}
      <svg
        className="absolute inset-0 h-full w-full opacity-60"
        viewBox="0 0 1440 720"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M 140 210 C 310 210, 340 130, 520 145"
          stroke="#3978E8"
          strokeOpacity="0.18"
          strokeWidth="1.5"
          strokeDasharray="5 5"
        />
        <path
          d="M 920 160 C 1090 145, 1140 250, 1290 230"
          stroke="#69B9AD"
          strokeOpacity="0.28"
          strokeWidth="1.5"
          strokeDasharray="5 5"
        />
        <path
          d="M 220 490 C 420 490, 480 410, 660 430"
          stroke="#69B9AD"
          strokeOpacity="0.22"
          strokeWidth="1.5"
        />
        <path
          d="M 830 440 C 1010 440, 1070 510, 1240 480"
          stroke="#3978E8"
          strokeOpacity="0.16"
          strokeWidth="1.5"
        />

        {/* Workflow nodes */}
        <circle cx="140" cy="210" r="4" fill="#3978E8" fillOpacity="0.25" />
        <circle cx="520" cy="145" r="4" fill="#3978E8" fillOpacity="0.25" />
        <circle cx="920" cy="160" r="4" fill="#69B9AD" fillOpacity="0.35" />
        <circle cx="1290" cy="230" r="4" fill="#69B9AD" fillOpacity="0.35" />
        <circle cx="220" cy="490" r="3.5" fill="#69B9AD" fillOpacity="0.3" />
        <circle cx="1240" cy="480" r="3.5" fill="#3978E8" fillOpacity="0.25" />
      </svg>

      {/* Left floating translucent document card */}
      <div className="hidden lg:block absolute top-28 left-8 xl:left-16 w-56 rounded-2xl border border-[#E2E8F0]/90 bg-white/75 backdrop-blur-md p-4 shadow-[0_8px_30px_rgb(23,37,84,0.04)] float-slow">
        <div className="flex items-center justify-between mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#3978E8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#3978E8]" />
            REQ-01 · Quote Verified
          </span>
          <span className="h-2 w-6 rounded-full bg-[#69B9AD]/25" />
        </div>
        <div className="space-y-1.5">
          <div className="h-2 w-4/5 rounded-full bg-[#172554]/10" />
          <div className="h-2 w-3/5 rounded-full bg-[#64748B]/15" />
        </div>
        <div className="mt-3 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC]/90 px-2.5 py-1.5 text-[10px] font-mono text-[#64748B]">
          &ldquo;include Stripe checkout&rdquo;
        </div>
      </div>

      {/* Right floating translucent structure card */}
      <div className="hidden lg:block absolute top-36 right-8 xl:right-16 w-60 rounded-2xl border border-[#E2E8F0]/90 bg-white/75 backdrop-blur-md p-4 shadow-[0_8px_30px_rgb(23,37,84,0.04)] float-slow-delayed">
        <div className="flex items-center justify-between mb-2.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#69B9AD]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#69B9AD]" />
            Clarity Check
          </span>
          <span className="rounded-md bg-[#16A34A]/10 px-1.5 py-0.5 text-[9px] font-semibold text-[#16A34A]">
            Evidence
          </span>
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded border border-[#69B9AD] bg-[#69B9AD]/20" />
            <div className="h-2 w-3/4 rounded-full bg-[#172554]/10" />
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded border border-[#D99A32] bg-[#D99A32]/15" />
            <div className="h-2 w-2/3 rounded-full bg-[#64748B]/15" />
          </div>
        </div>
      </div>

      {/* Bottom-left subtle checklist node */}
      <div className="hidden xl:block absolute bottom-14 left-24 w-48 rounded-xl border border-[#E2E8F0]/80 bg-white/65 backdrop-blur-sm p-3 shadow-[0_6px_24px_rgb(23,37,84,0.03)]">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#D99A32]" />
          <span className="text-[10px] font-medium text-[#64748B]">
            2 Ambiguities Flagged
          </span>
        </div>
      </div>
    </div>
  );
}
