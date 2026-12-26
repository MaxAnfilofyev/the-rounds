import React, { useEffect, useId, useRef, useState } from 'react';
import { Maximize2, Minimize2, X } from 'lucide-react';

export interface LightboxImagePayload {
  src: string;
  alt: string;
  title: string;
  caption?: string;
}

interface ImageLightboxProps {
  image: LightboxImagePayload | null;
  onClose: () => void;
}

/**
 * Full-screen click-to-inspect clinical image lightbox using native <dialog>
 * with closedby="any" + Safari pointer-bounds fallback and 1x / 1.6x zoom toggle.
 */
export const ImageLightbox: React.FC<ImageLightboxProps> = ({ image, onClose }) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (image && !dialog.open) {
      setZoomed(false);
      dialog.showModal();
    } else if (!image && dialog.open) {
      dialog.close();
    }
  }, [image]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    dialog.addEventListener('close', handleClose);

    let cleanupFallback: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const onDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const onUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e)) dialog.close();
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', onDown);
      dialog.addEventListener('pointerup', onUp);
      cleanupFallback = () => {
        dialog.removeEventListener('pointerdown', onDown);
        dialog.removeEventListener('pointerup', onUp);
      };
    }

    return () => {
      dialog.removeEventListener('close', handleClose);
      cleanupFallback?.();
    };
  }, [onClose]);

  const closedByProps = { closedby: 'any' } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      className="lightbox-dialog"
      aria-labelledby={titleId}
      {...closedByProps}
    >
      {image && (
        <div className="lightbox-inner">
          <div className="lightbox-bar">
            <div>
              <h1
                id={titleId}
                style={{
                  margin: 0,
                  fontFamily: 'var(--font-serif)',
                  fontSize: '1.08rem',
                  color: '#fbfaf5',
                }}
              >
                {image.title}
              </h1>
              {image.caption && (
                <div style={{ fontSize: '0.76rem', color: '#c4d4cf' }}>
                  {image.caption}
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '0.45rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn--sm"
                style={{
                  background: 'rgba(251, 250, 245, 0.12)',
                  borderColor: 'rgba(251, 250, 245, 0.28)',
                  color: '#fbfaf5',
                }}
                aria-pressed={zoomed}
                onClick={() => setZoomed((prev) => !prev)}
              >
                {zoomed ? (
                  <Minimize2 size={13} aria-hidden="true" />
                ) : (
                  <Maximize2 size={13} aria-hidden="true" />
                )}
                <span>{zoomed ? '1× Fit' : '1.6× Zoom'}</span>
              </button>

              <button
                type="button"
                className="btn btn--sm"
                style={{
                  background: 'rgba(251, 250, 245, 0.12)',
                  borderColor: 'rgba(251, 250, 245, 0.28)',
                  color: '#fbfaf5',
                }}
                aria-label="Close full-screen inspection"
                onClick={() => dialogRef.current?.close()}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lightbox-stage">
            <img
              src={image.src}
              alt={image.alt}
              className={zoomed ? 'lightbox-zoomed' : ''}
              onClick={() => setZoomed((prev) => !prev)}
              style={{ cursor: zoomed ? 'zoom-out' : 'zoom-in' }}
            />
          </div>
        </div>
      )}
    </dialog>
  );
};
