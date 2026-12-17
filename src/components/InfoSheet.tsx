import { ExternalLink, Info, Keyboard, Layers, Sparkles, X } from 'lucide-react';

type InfoSheetProps = {
  isOpen: boolean;
  onClose: () => void;
};

const FAQS = [
  {
    q: 'What is MicroSpec used for?',
    a: 'MicroSpec is a free browser-based micro graphics editor for designing industrial spec plates, Swiss editorial labels, apparel tags, album inserts, logistics stickers, UI telemetry badges, QR/barcode graphics, and textured print proofs.',
  },
  {
    q: 'Is MicroSpec free and private?',
    a: 'Yes — no sign-up, no watermarks, and no server uploads. All artwork rendering, QR/barcode encoding, and saved presets stay locally in your browser.',
  },
  {
    q: 'What export formats are supported?',
    a: 'Export 3× Full PNG (with background and active surface finish), 3× Transparent PNG (graphics only, no background or textures), 3× Print Proof JPG, or editable pure vector SVG.',
  },
  {
    q: 'Why are textures excluded from SVG exports?',
    a: 'Pure SVG keeps every path cleanly editable for Figma, Illustrator, and plotters. Raster finishes like Paper, Film Grain, Holographic Foil, Brushed Aluminum, Concrete Stencil, and CRT scanlines are composited onto 3× PNG and JPG exports.',
  },
  {
    q: 'Are QR codes and barcodes actually scannable?',
    a: 'Yes. Standard QR codes and Code128 barcodes are generated directly from any URL, serial number, or custom payload you enter.',
  },
];

export function InfoSheet({ isOpen, onClose }: InfoSheetProps) {
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="info-sheet-title"
      onClick={onClose}
    >
      <article className="info-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="export-sheet__head">
          <div className="export-sheet__title" id="info-sheet-title">
            <Info size={16} />
            <span>About MicroSpec</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close about dialog"
          >
            <X size={16} />
          </button>
        </div>

        <div className="info-sheet__body">
          <section className="info-section">
            <h2 className="info-section__heading">
              Grid-Driven Micro Graphics &amp; Spec Plate Studio
            </h2>
            <p className="info-section__text">
              MicroSpec is a precision browser studio for crafting industrial spec
              plates, Swiss editorial labels, telemetry HUDs, logistics stickers,
              and tactile print proofs. Every module snaps cleanly to a
              configurable modular grid and exports at 3× raster resolution or as
              editable pure vector SVG.
            </p>
          </section>

          <section className="info-section">
            <div className="info-stats">
              <div className="info-stat">
                <span className="info-stat__val">15</span>
                <span className="info-stat__label">Grid Modules</span>
              </div>
              <div className="info-stat">
                <span className="info-stat__val">49</span>
                <span className="info-stat__label">SVG Symbols</span>
              </div>
              <div className="info-stat">
                <span className="info-stat__val">6</span>
                <span className="info-stat__label">Finishes</span>
              </div>
              <div className="info-stat">
                <span className="info-stat__val">3×</span>
                <span className="info-stat__label">PNG · JPG · SVG</span>
              </div>
            </div>
          </section>

          <section className="info-section">
            <h3 className="info-section__sub">
              <Layers size={13} />
              <span>Included Modules &amp; Finishes</span>
            </h3>
            <p className="info-section__text">
              Combine technical icons (1×1, 2×1, and 3×1 wide marks), custom
              typography across 9 curated font families, rule lines, scannable QR
              codes, Code128 barcodes, datum stamps, measurement scales, waveforms,
              progress bars, radar charts, serial numbers, geo coordinates,
              halftone dot fields, CMYK/mono print calibration strips, and an 8×8
              pixel draw pad. Finish with Paper, Film Grain, Holographic Foil, CRT
              Scanlines, Brushed Aluminum, or Concrete Stencil overlays and
              optional print crop marks.
            </p>
          </section>

          <section className="info-section">
            <h3 className="info-section__sub">
              <Keyboard size={13} />
              <span>Quick Workflow &amp; Shortcuts</span>
            </h3>
            <ul className="info-list">
              <li>
                <strong>Tap an empty cell</strong> to target exact coordinates
                before adding a module.
              </li>
              <li>
                <strong>Drag &amp; resize</strong> directly on the grid canvas, or
                fine-tune in the Edit inspector.
              </li>
              <li>
                <strong>Cmd/Ctrl + Z</strong> to undo (40 steps),{' '}
                <strong>Delete</strong> to remove selection,{' '}
                <strong>Esc</strong> to deselect.
              </li>
            </ul>
          </section>

          <section className="info-section">
            <h3 className="info-section__sub">
              <Sparkles size={13} />
              <span>Frequently Asked Questions</span>
            </h3>
            <div className="info-faq">
              {FAQS.map((item) => (
                <details key={item.q} className="info-faq__item">
                  <summary className="info-faq__q">{item.q}</summary>
                  <p className="info-faq__a">{item.a}</p>
                </details>
              ))}
            </div>
          </section>

          <footer className="info-footer">
            <a
              href="https://dirk-lankamp.com/"
              target="_blank"
              rel="noreferrer"
              className="info-link"
            >
              <span>dirk-lankamp.com</span>
              <ExternalLink size={12} />
            </a>
            <a
              href="/llms.txt"
              target="_blank"
              rel="noreferrer"
              className="info-link"
            >
              <span>llms.txt</span>
              <ExternalLink size={12} />
            </a>
            <a
              href="https://github.com/dererdmann/micro_graphics_editor"
              target="_blank"
              rel="noreferrer"
              className="info-link"
            >
              <span>GitHub</span>
              <ExternalLink size={12} />
            </a>
          </footer>
        </div>
      </article>
    </div>
  );
}
