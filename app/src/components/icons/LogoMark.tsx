import markPng from '@/assets/plavia-mark.png';

/** Plavia's real mark: red→orange disc with white play, transparent corners. */
export function LogoMark({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <img
      src={markPng}
      alt=""
      width={size}
      height={size}
      draggable={false}
      aria-hidden="true"
      className={className}
      style={{ display: 'block', width: size, height: size, objectFit: 'contain' }}
    />
  );
}
