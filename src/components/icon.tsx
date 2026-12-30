import { ICONS } from "./icon-paths";

export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 15, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg viewBox="0 -960 960 960" width={size} height={size} fill="currentColor" aria-hidden="true" className={`shrink-0 ${className}`}>
      <path d={ICONS[name]} />
    </svg>
  );
}
