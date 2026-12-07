import { ReactNode, useCallback, useState } from 'react';

interface GlobePhotoProps {
  src?: string;
  alt: string;
  imgClassName: string;
  spinnerClassName?: string;
  fallback: ReactNode;
  children?: (loaded: boolean) => ReactNode;
}

export function GlobePhoto({
  src,
  alt,
  imgClassName,
  spinnerClassName = 'photo-spinner',
  fallback,
  children,
}: GlobePhotoProps) {
  const [status, setStatus] = useState<{
    src: string | undefined;
    state: 'loading' | 'loaded' | 'failed';
  }>({ src, state: 'loading' });

  const loaded = status.src === src && status.state === 'loaded';
  const failed = status.src === src && status.state === 'failed';

  const imgRef = useCallback(
    (img: HTMLImageElement | null) => {
      if (img && img.complete && img.naturalWidth > 0) {
        setStatus((prev) =>
          prev.src === src && prev.state === 'loaded'
            ? prev
            : { src, state: 'loaded' }
        );
      }
    },
    [src]
  );

  if (!src || failed) {
    return <>{fallback}</>;
  }

  return (
    <>
      {!loaded && (
        <span
          className={spinnerClassName}
          role="status"
          aria-label="Loading photo"
        />
      )}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        className={`${imgClassName} ${loaded ? 'is-loaded' : ''}`}
        loading="lazy"
        decoding="async"
        onLoad={() => setStatus({ src, state: 'loaded' })}
        onError={() => setStatus({ src, state: 'failed' })}
      />
      {children?.(loaded)}
    </>
  );
}
