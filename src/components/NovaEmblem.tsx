import { useState } from 'react';

interface NovaEmblemProps {
  size?: number;
  className?: string;
}

export function NovaEmblem({ size = 32, className = '' }: NovaEmblemProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-xl bg-[#161A22] border border-white/10 ${className}`}
        style={{ width: size, height: size }}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="h-[58%] w-[58%] text-[#E8EAED]" fill="currentColor">
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src="/src/assets/images/nova_emblem_1798368899642.jpg"
      alt="Nova Chat"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`rounded-xl object-cover select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
