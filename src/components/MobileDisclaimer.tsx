import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Share2,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type { CSSProperties } from 'react';
import type { GridState } from '../types/state';
import { TEXTURE_DEFS } from '../data/textures';
import {
  MOBILE_NOTICE_THEMES,
  buildMobileDisclaimerState,
  getMobileDisclaimerProofSlug,
} from '../data/mobileDisclaimer';
import { SvgCanvas } from './SvgCanvas';

type MobileDisclaimerProps = {
  isOpen: boolean;
  onDismiss: () => void;
  onLoadInStudio: (state: GridState) => void;
};

export function MobileDisclaimer({
  isOpen,
  onDismiss,
  onLoadInStudio,
}: MobileDisclaimerProps) {
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 390,
    h: typeof window !== 'undefined' ? window.innerHeight : 844,
  }));
  const [themeIdx, setThemeIdx] = useState(0);
  const [fontRev, setFontRev] = useState(0);
  const [shareFeedback, setShareFeedback] = useState<'idle' | 'copied' | 'shared'>('idle');
  const feedbackTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => {
      setViewport((prev) => {
        const w = window.innerWidth;
        const h = window.innerHeight;
        return prev.w === w && prev.h === h ? prev : { w, h };
      });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts) return;
    let cancelled = false;
    const bump = () => {
      if (!cancelled) {
        setFontRev((prev) => prev + 1);
      }
    };
    void document.fonts.ready.then(bump);
    document.fonts.addEventListener('loadingdone', bump);
    return () => {
      cancelled = true;
      document.fonts.removeEventListener('loadingdone', bump);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const activeTheme = MOBILE_NOTICE_THEMES[themeIdx % MOBILE_NOTICE_THEMES.length];

  const disclaimerState = useMemo(
    () => buildMobileDisclaimerState(viewport.w, viewport.h, themeIdx),
    [viewport.w, viewport.h, themeIdx]
  );

  const proofSlug = useMemo(
    () => getMobileDisclaimerProofSlug(viewport.w, viewport.h),
    [viewport.w, viewport.h]
  );

  const textureOverlayStyle = useMemo((): CSSProperties => {
    if (disclaimerState.texture === 'none' || disclaimerState.textureIntensity <= 0) {
      return { opacity: 0 };
    }
    const intensityRatio = disclaimerState.textureIntensity / 100;
    if (disclaimerState.texture === 'crt') {
      return { opacity: intensityRatio };
    }
    const def = TEXTURE_DEFS[disclaimerState.texture];
    if (!def?.url) return { opacity: 0 };

    return {
      backgroundImage: `url(${def.url})`,
      backgroundSize: disclaimerState.texture === 'grain' ? '260px 260px' : 'cover',
      backgroundRepeat: disclaimerState.texture === 'grain' ? 'repeat' : 'no-repeat',
      backgroundPosition: 'center',
      mixBlendMode: def.cssBlendMode as CSSProperties['mixBlendMode'],
      opacity: def.baseOpacity * intensityRatio,
    };
  }, [disclaimerState.texture, disclaimerState.textureIntensity]);

  const flashFeedback = useCallback((next: 'copied' | 'shared') => {
    setShareFeedback(next);
    if (feedbackTimerRef.current !== null) {
      window.clearTimeout(feedbackTimerRef.current);
    }
    feedbackTimerRef.current = window.setTimeout(() => {
      setShareFeedback('idle');
    }, 2200);
  }, []);

  const canShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleShare = useCallback(async () => {
    const url =
      typeof window !== 'undefined' && /^https?:/.test(window.location.href)
        ? window.location.href
        : 'https://microspec.dirk-lankamp.com/';

    if (canShare) {
      try {
        await navigator.share({
          title: 'MicroSpec — Micro Graphics Studio',
          text: 'Grid-driven micro graphics editor — best experienced on desktop.',
          url,
        });
        flashFeedback('shared');
        return;
      } catch (err) {
        if (
          typeof err === 'object' &&
          err !== null &&
          'name' in err &&
          err.name === 'AbortError'
        ) {
          return;
        }
        // Fall through to clipboard copy
      }
    }

    let copied = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        copied = true;
      } catch {
        copied = false;
      }
    }

    if (!copied && typeof document !== 'undefined') {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      textarea.setAttribute('readonly', '');
      textarea.style.position = 'fixed';
      textarea.style.left = '-9999px';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        copied = document.execCommand('copy');
      } catch {
        copied = false;
      } finally {
        document.body.removeChild(textarea);
      }
    }

    if (copied) {
      flashFeedback('copied');
    }
  }, [canShare, flashFeedback]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop modal-backdrop--mobile-notice"
      role="dialog"
      aria-modal="true"
      aria-labelledby="mobile-notice-title"
      aria-describedby="mobile-notice-desc"
      onClick={onDismiss}
    >
      <h2 id="mobile-notice-title" className="sr-only">
        Best experienced on desktop
      </h2>
      <p id="mobile-notice-desc" className="sr-only">
        Quick edits work on mobile ({viewport.w} by {viewport.h} pixels), while
        desktop unlocks the full precision MicroSpec studio.
      </p>

      <div
        className="mobile-notice"
        style={{ '--notice-accent': activeTheme.accentColor } as CSSProperties}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mobile-notice__top">
          <button
            type="button"
            className="mobile-notice__theme-btn"
            onClick={() =>
              setThemeIdx((prev) => (prev + 1) % MOBILE_NOTICE_THEMES.length)
            }
            aria-label={`Switch finish theme (current: ${activeTheme.name})`}
          >
            <span className="palette-card__dots" aria-hidden="true">
              <span style={{ background: activeTheme.backgroundColor }} />
              <span style={{ background: activeTheme.primaryColor }} />
              <span style={{ background: activeTheme.accentColor }} />
            </span>
            <span className="mobile-notice__theme-name">{activeTheme.name}</span>
            <Sparkles size={12} aria-hidden="true" />
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={onDismiss}
            aria-label="Close mobile advisory"
          >
            <X size={16} />
          </button>
        </div>

        <div
          className={`mobile-notice__card ${
            disclaimerState.texture === 'crt' ? 'canvas-frame--crt' : ''
          }`}
        >
          <div
            className={`texture-overlay ${
              disclaimerState.texture === 'crt' ? 'texture-overlay--crt' : ''
            }`}
            style={textureOverlayStyle}
          />
          <SvgCanvas
            key={`mobile-notice-${fontRev}`}
            state={disclaimerState}
            readOnly
            proofSlug={proofSlug}
          />
        </div>

        <div className="mobile-notice__actions">
          <button
            type="button"
            className="btn btn--ghost"
            onClick={handleShare}
          >
            {shareFeedback === 'idle' ? (
              <Share2 size={14} aria-hidden="true" />
            ) : (
              <Check size={14} aria-hidden="true" />
            )}
            <span>
              {shareFeedback === 'copied'
                ? 'Link Copied'
                : shareFeedback === 'shared'
                ? 'Shared'
                : canShare
                ? 'Share to Desktop'
                : 'Copy Link'}
            </span>
          </button>

          <button
            type="button"
            className="btn mobile-notice__cta"
            onClick={onDismiss}
          >
            <span>Continue on Mobile</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="mobile-notice__meta-btn"
          onClick={() => onLoadInStudio(disclaimerState)}
        >
          <SlidersHorizontal size={12} aria-hidden="true" />
          <span>Edit this notice in studio</span>
        </button>
      </div>
    </div>
  );
}
