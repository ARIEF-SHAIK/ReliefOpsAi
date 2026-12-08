interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  subtitle?: string;
  subtitleClassName?: string;
  showWordmark?: boolean;
}

export function BrandLogo({
  size = 'md',
  subtitle,
  subtitleClassName = 'text-slate-400',
  showWordmark = true,
}: BrandLogoProps) {
  const boxClass =
    size === 'sm'
      ? 'w-10 h-10 p-0.5'
      : size === 'lg'
        ? 'w-14 h-14 p-1'
        : 'w-11 h-11 p-0.5';

  return (
    <div className="flex items-center gap-3">
      <div className={`${boxClass} rounded-full bg-white shadow-sm ring-2 ring-white/15 flex items-center justify-center shrink-0 overflow-hidden`}>
        <img
          src="/logo-mark.png"
          alt="ReliefOps AI Emblem"
          className="w-full h-full object-contain"
        />
      </div>
      {showWordmark && (
        <div>
          <div className="flex items-center gap-0.5 font-extrabold tracking-tight text-white leading-tight text-lg">
            <span>ReliefOps</span>
            <span className="text-orange-400 mx-0.5">•</span>
            <span className="font-semibold text-sky-200">AI</span>
          </div>
          {subtitle && (
            <p className={`text-[11px] font-semibold uppercase tracking-wider leading-tight mt-0.5 ${subtitleClassName}`}>
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
