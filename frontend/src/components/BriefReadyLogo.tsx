interface BriefReadyLogoProps {
  size?: 'sm' | 'md';
}

export default function BriefReadyLogo({ size = 'md' }: BriefReadyLogoProps) {
  const boxSize = size === 'sm' ? 'h-7 w-7 rounded-lg' : 'h-9 w-9 rounded-xl';
  const svgSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5';

  return (
    <div
      className={`flex ${boxSize} items-center justify-center bg-gradient-to-br from-[#3978E8] to-[#2563EB] shadow-sm shadow-[#3978E8]/25`}
    >
      <svg
        className={svgSize}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Document outline with folded corner */}
        <path
          d="M6.5 3.5h7.2L18 7.8v12.7a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 20.5V5A1.5 1.5 0 0 1 6.5 3.5Z"
          stroke="white"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M13.5 3.5V8H18"
          stroke="white"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Mint clarity checkmark */}
        <path
          d="M8.5 14.5l2.2 2.2 4.5-4.5"
          stroke="#69B9AD"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
