import { asset } from '../lib/dates';

/** The official logo, used exactly as supplied (only cropped and resized). Always on a light surface. */
export function LogoMark({ size = 44, className }: { size?: number; className?: string }) {
  return <img className={className} src={asset(size > 96 ? 'brand/mark-512.webp' : 'brand/mark-192.webp')} width={size} height={Math.round(size * (892 / 1028))} alt="" decoding="async" />;
}

export function LogoLockup({ width = 320, className, alt = 'Caspian Games' }: { width?: number; className?: string; alt?: string }) {
  return (
    <img
      className={className}
      src={asset('brand/lockup-480.webp')}
      srcSet={`${asset('brand/lockup-480.webp')} 480w, ${asset('brand/lockup-960.webp')} 960w`}
      sizes={`${width}px`}
      width={width}
      height={Math.round(width * (1223 / 1857))}
      alt={alt}
      decoding="async"
    />
  );
}
