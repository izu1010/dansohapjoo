import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = (className = 'w-5 h-5'): IconProps => ({
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className,
  'aria-hidden': true,
});

export function PlayIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)} fill="currentColor" stroke="currentColor" strokeWidth={1.5}>
      <path d="M7 5.5v13l11-6.5L7 5.5Z" />
    </svg>
  );
}

export function PauseIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)} fill="currentColor" stroke="none">
      <rect x="6" y="5" width="4.5" height="14" rx="1.6" />
      <rect x="13.5" y="5" width="4.5" height="14" rx="1.6" />
    </svg>
  );
}

export function StopIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)} fill="currentColor" stroke="none">
      <rect x="6" y="6" width="12" height="12" rx="2.6" />
    </svg>
  );
}

export function RewindIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M11 6.5 5 12l6 5.5" />
      <path d="M18.5 6.5 12.5 12l6 5.5" />
    </svg>
  );
}

export function HomeIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M3.5 10.5 12 3.5l8.5 7" />
      <path d="M5.5 9.5v9.5a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5V9.5" />
      <path d="M9.5 20.5v-5.5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v5.5" />
    </svg>
  );
}

export function SettingsIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.2.64.75 1.1 1.42 1.18H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export function PersonIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 19.5c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5" />
    </svg>
  );
}

export function HelpIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.3a2.6 2.6 0 0 1 5 .8c0 1.8-2.5 2.1-2.5 3.8" />
      <circle cx="12" cy="17.2" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CloseIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M6.5 6.5 17.5 17.5" />
      <path d="M17.5 6.5 6.5 17.5" />
    </svg>
  );
}

export function MicIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <rect x="9" y="3.5" width="6" height="10.5" rx="3" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" />
      <path d="M12 18v3" />
      <path d="M8.5 21h7" />
    </svg>
  );
}

export function HeadphonesIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" />
      <rect x="3.5" y="13.5" width="3.5" height="6.5" rx="1.6" />
      <rect x="17" y="13.5" width="3.5" height="6.5" rx="1.6" />
    </svg>
  );
}

export function VolumeOnIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M5 9.5h3.5L13 5.5v13L8.5 14.5H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
      <path d="M16.5 8.8a4.5 4.5 0 0 1 0 6.4" />
      <path d="M19.2 6.2a8.2 8.2 0 0 1 0 11.6" />
    </svg>
  );
}

export function VolumeOffIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M5 9.5h3.5L13 5.5v13L8.5 14.5H5a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1Z" />
      <path d="M16.5 9.5 21 14" />
      <path d="M21 9.5 16.5 14" />
    </svg>
  );
}

export function MusicNoteIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M9.5 17.5V6.5l10-2v11" />
      <circle cx="7" cy="17.5" r="2.5" fill="currentColor" stroke="none" />
      <circle cx="17" cy="15.5" r="2.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function UploadIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M12 15.5V4.5" />
      <path d="M7.5 9 12 4.5 16.5 9" />
      <path d="M4.5 15.5v3a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-3" />
    </svg>
  );
}

export function DownloadIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M12 4.5v11" />
      <path d="M7.5 11 12 15.5 16.5 11" />
      <path d="M4.5 16.5v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2" />
    </svg>
  );
}

export function ChevronLeftIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M14.5 6 8.5 12l6 6" />
    </svg>
  );
}

export function ChevronRightIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M9.5 6 15.5 12l-6 6" />
    </svg>
  );
}

export function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="m6 9.5 6 6 6-6" />
    </svg>
  );
}

export function ReplayIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9" />
      <path d="M4.5 4.5V9H9" />
    </svg>
  );
}

export function RepeatIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M17 3.5 20.5 7 17 10.5" />
      <path d="M4 11V9a2 2 0 0 1 2-2h14.5" />
      <path d="M7 20.5 3.5 17 7 13.5" />
      <path d="M20 13v2a2 2 0 0 1-2 2H3.5" />
    </svg>
  );
}

export function AlertIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M12 3.8 2.8 19.2h18.4L12 3.8Z" />
      <path d="M12 10v4.2" />
      <circle cx="12" cy="17" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function CheckIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M5 12.5 9.5 17 19 7.5" />
    </svg>
  );
}

export function TrashIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <path d="M5 7h14" />
      <path d="M9.5 4h5" />
      <path d="M7.5 7 8.2 19a1.5 1.5 0 0 0 1.5 1.4h4.6a1.5 1.5 0 0 0 1.5-1.4L16.5 7" />
    </svg>
  );
}

export function CardIcon({ className }: { className?: string }) {
  return (
    <svg {...base(className)}>
      <rect x="4" y="5" width="16" height="14" rx="2.5" />
      <circle cx="12" cy="10" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="14" r="1.4" />
    </svg>
  );
}

export function BambooLeafDecorLeft({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 46 34"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M40 28C29 24 20 17 9 6" stroke="#2F8F6B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M26 19C19 17 12 19 5 26C14 26 21 24 26 19Z" fill="#2F8F6B" stroke="#1E664B" strokeWidth="1.5" />
      <path d="M22 14C15 10 8 11 2 15C10 16 17 16 22 14Z" fill="#46A681" stroke="#1E664B" strokeWidth="1.5" />
      <path d="M31 22C28 14 27 8 31 2C34 9 34 15 31 22Z" fill="#46A681" stroke="#1E664B" strokeWidth="1.5" />
    </svg>
  );
}

export function BambooLeafDecorRight({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 46 38"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 30C15 25 24 19 35 10" stroke="#2F8F6B" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M19 21C26 19 33 21 40 28C31 28 24 26 19 21Z" fill="#2F8F6B" stroke="#1E664B" strokeWidth="1.5" />
      <path d="M25 16C31 11 38 11 44 15C36 16 30 17 25 16Z" fill="#46A681" stroke="#1E664B" strokeWidth="1.5" />
      <circle cx="15" cy="13" r="3.2" fill="#E8833A" stroke="#974800" strokeWidth="1.5" />
      <path d="M18.2 13V4.5L26 2.5V10" stroke="#974800" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="22.8" cy="10.5" r="2.8" fill="#E8833A" stroke="#974800" strokeWidth="1.4" />
    </svg>
  );
}
