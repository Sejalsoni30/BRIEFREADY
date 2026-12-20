interface BriefReadyLogoProps {
  size?: 'sm' | 'md';
}

export default function BriefReadyLogo({ size = 'md' }: BriefReadyLogoProps) {
  const boxSize = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-9 w-9 rounded-xl';
  const svgSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div
      className={`relative flex ${boxSize} items-center justify-center bg-gradient-to-br from-[#172554] via-[#2563EB] to-[#3978E8] shadow-[0_4px_14px_rgba(57,120,232,0.32)] ring-1 ring-inset ring-white/20`}
    >
      <svg
        className={svgSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Top structured brief bar */}
        <rect x="4" y="6" width="10.5" height="2.6" rx="1.3" fill="white" />
        {/* Middle brief bar */}
        <rect x="4" y="10.7" width="16" height="2.6" rx="1.3" fill="white" fillOpacity="0.92" />
        {/* Bottom brief bar */}
        <rect x="4" y="15.4" width="12.5" height="2.6" rx="1.3" fill="white" fillOpacity="0.72" />
        {/* Mint verification spark / diamond node */}
        <path
          d="M18.2 3.4l.85 2.05 2.05.85-2.05.85-.85 2.05-.85-2.05-2.05-.85 2.05-.85.85-2.05z"
          fill="#69B9AD"
        />
      </svg>
    </div>
  );
}
