import type { CSSProperties } from 'react';
import { url } from '../pixel/px';
import { icon, type IconName } from '../pixel/icons';

/** A crisp pixel sprite rendered as an <img>. */
export function Sprite({ src, scale = 3, className = '', alt = '', style }: { src: HTMLCanvasElement; scale?: number; className?: string; alt?: string; style?: CSSProperties }) {
  return (
    <img
      className={`sprite ${className}`}
      src={url(src)}
      width={src.width * scale}
      height={src.height * scale}
      alt={alt}
      draggable={false}
      style={style}
    />
  );
}

export function Icon({ name, scale = 3, className = '', alt = '' }: { name: IconName; scale?: number; className?: string; alt?: string }) {
  return <Sprite src={icon(name)} scale={scale} className={className} alt={alt} />;
}

const sheetCache = new WeakMap<HTMLCanvasElement, string>();

/** Frame-flipping sprite animation via CSS steps() on a generated sheet. */
export function Anim({ frames, scale = 3, fps = 4, className = '' }: { frames: HTMLCanvasElement[]; scale?: number; fps?: number; className?: string }) {
  const w = Math.max(...frames.map((f) => f.width));
  const h = Math.max(...frames.map((f) => f.height));
  const sheetW = w * frames.length;
  let src = sheetCache.get(frames[0]);
  if (!src) {
    const sheetCanvas = document.createElement('canvas');
    sheetCanvas.width = sheetW;
    sheetCanvas.height = h;
    const g = sheetCanvas.getContext('2d')!;
    frames.forEach((f, i) => g.drawImage(f, i * w + (w - f.width) / 2, h - f.height));
    src = sheetCanvas.toDataURL();
    sheetCache.set(frames[0], src);
  }
  return (
    <span
      className={`anim ${className}`}
      aria-hidden="true"
      style={{
        width: w * scale,
        height: h * scale,
        backgroundImage: `url(${src})`,
        backgroundSize: `${sheetW * scale}px ${h * scale}px`,
        ['--sheet' as string]: `-${sheetW * scale}px`,
        ['--frames' as string]: frames.length,
        ['--dur' as string]: `${frames.length / fps}s`,
      }}
    />
  );
}
