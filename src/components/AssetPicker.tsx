import { useState } from 'react';
import type { ElementType } from '../types/state';
import type { IconDefinition } from '../data/icons';
import { ICON_LIBRARY } from '../data/icons';

type AssetPickerProps = {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (type: ElementType, content: string, w: number, h: number) => void;
};

const TEXT_SIZES: { w: number; h: number; label: string }[] = [
  { w: 1, h: 1, label: '1×1' },
  { w: 2, h: 1, label: '2×1' },
  { w: 3, h: 1, label: '3×1' },
  { w: 4, h: 1, label: '4×1' },
];

export function AssetPicker({ isOpen, onClose, onSelect }: AssetPickerProps) {
  const [tab, setTab] = useState<'icons' | 'text' | 'lines' | 'utility'>('icons');
  const [textInput, setTextInput] = useState('');
  const [textSize, setTextSize] = useState(TEXT_SIZES[1]); // default 2×1
  const [qrInput, setQrInput] = useState('');
  const [qrSize, setQrSize] = useState(2); // default 2×2
  const [barcodeInput, setBarcodeInput] = useState('');

  if (!isOpen) return null;

  const handleIconSelect = (icon: IconDefinition) => {
    onSelect('icon', icon.name, 1, 1);
  };

  const handleTextSubmit = () => {
    const value = textInput.trim().toUpperCase();
    if (!value) return;
    onSelect('text', value, textSize.w, textSize.h);
    setTextInput('');
  };

  const handleLineSelect = () => {
    onSelect('line', 'solid', 0, 0);
  };

  const handleQrSubmit = () => {
    const value = qrInput.trim();
    if (!value) return;
    onSelect('qrcode', value, qrSize, qrSize);
    setQrInput('');
  };

  const handleBarcodeSubmit = () => {
    const value = barcodeInput.trim();
    if (!value) return;
    onSelect('barcode', value, 2, 1);
    setBarcodeInput('');
  };

  return (
    <div className="asset-picker-overlay" onClick={onClose}>
      <div className="asset-picker" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="asset-picker__header">
          <h3 className="asset-picker__title">Add Element</h3>
          <button className="asset-picker__close" onClick={onClose}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 6L6 18" />
              <path d="M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="asset-picker__tabs">
          <button
            className={`asset-picker__tab ${tab === 'icons' ? 'asset-picker__tab--active' : ''}`}
            onClick={() => setTab('icons')}
          >
            Icons
          </button>
          <button
            className={`asset-picker__tab ${tab === 'text' ? 'asset-picker__tab--active' : ''}`}
            onClick={() => setTab('text')}
          >
            Text
          </button>
          <button
            className={`asset-picker__tab ${tab === 'lines' ? 'asset-picker__tab--active' : ''}`}
            onClick={() => setTab('lines')}
          >
            Lines
          </button>
          <button
            className={`asset-picker__tab ${tab === 'utility' ? 'asset-picker__tab--active' : ''}`}
            onClick={() => setTab('utility')}
          >
            Utility
          </button>
        </div>

        {/* Content */}
        <div className="asset-picker__content">
          {tab === 'icons' && (
            <div className="asset-picker__icon-grid">
              {ICON_LIBRARY.map((icon) => (
                <button
                  key={icon.name}
                  className="asset-picker__icon-btn"
                  onClick={() => handleIconSelect(icon)}
                  title={icon.label}
                >
                  <svg
                    width="28"
                    height="28"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {icon.paths.map((d, i) => (
                      <path key={i} d={d} />
                    ))}
                    {icon.extras && (
                      <g dangerouslySetInnerHTML={{ __html: icon.extras }} />
                    )}
                  </svg>
                  <span className="asset-picker__icon-label">{icon.label}</span>
                </button>
              ))}
            </div>
          )}

          {tab === 'text' && (
            <div className="asset-picker__text-form">
              {/* Size selector */}
              <div className="asset-picker__size-selector">
                <span className="asset-picker__size-label">Cell Size</span>
                <div className="asset-picker__size-chips">
                  {TEXT_SIZES.map((size) => (
                    <button
                      key={size.label}
                      className={`chip ${
                        textSize.w === size.w && textSize.h === size.h
                          ? 'chip--active'
                          : ''
                      }`}
                      onClick={() => setTextSize(size)}
                    >
                      {size.label}
                    </button>
                  ))}
                </div>
              </div>

              <p className="asset-picker__hint">
                Enter a label to place on the grid ({textSize.label} cells). Text auto-scales to fit.
              </p>
              <div className="asset-picker__text-input-row">
                <input
                  type="text"
                  className="asset-picker__text-input"
                  placeholder="e.g. SYSTEM"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleTextSubmit();
                  }}
                  maxLength={20}
                  autoFocus
                />
                <button
                  className="btn btn--primary asset-picker__text-submit"
                  onClick={handleTextSubmit}
                  disabled={!textInput.trim()}
                >
                  Place
                </button>
              </div>
              {/* Quick presets */}
              <div className="asset-picker__presets">
                {['SYSTEM', 'MODULE', 'ACTIVE', 'v2.0', 'NODE', 'CORE', 'DATA', 'SYNC'].map(
                  (preset) => (
                    <button
                      key={preset}
                      className="chip"
                      onClick={() => onSelect('text', preset, textSize.w, textSize.h)}
                    >
                      {preset}
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {tab === 'lines' && (
            <div className="asset-picker__line-form">
              <p className="asset-picker__hint" style={{ fontSize: '1.1rem', textAlign: 'center', marginBottom: 'var(--space-lg)' }}>
                Drag on the canvas to create lines. Lines can be placed at cell edges or in the middle.
              </p>
              
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 'var(--space-md)' }}>
                <svg width="120" height="120" viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ opacity: 0.8 }}>
                  <rect x="20" y="20" width="80" height="80" strokeDasharray="4 4" strokeOpacity="0.3" />
                  <line x1="20" y1="60" x2="100" y2="60" strokeWidth="3" />
                  <line x1="60" y1="20" x2="60" y2="100" strokeWidth="3" />
                  <circle cx="60" cy="60" r="4" fill="currentColor" />
                  <circle cx="20" cy="60" r="4" fill="currentColor" />
                  <circle cx="100" cy="60" r="4" fill="currentColor" />
                </svg>
              </div>

              <button
                className="btn btn--primary"
                style={{ width: '100%', marginTop: 'var(--space-md)' }}
                onClick={handleLineSelect}
              >
                Enter Line Tool
              </button>
            </div>
          )}

          {tab === 'utility' && (
            <div className="asset-picker__utility-form">
              {/* QR Code Section */}
              <div className="utility-section">
                <h4 className="utility-section__title">QR Code</h4>
                <div className="asset-picker__size-chips" style={{ marginBottom: 'var(--space-sm)' }}>
                  {[1, 2].map((s) => (
                    <button
                      key={s}
                      className={`chip ${qrSize === s ? 'chip--active' : ''}`}
                      onClick={() => setQrSize(s)}
                    >
                      {s}×{s}
                    </button>
                  ))}
                </div>
                <div className="asset-picker__text-input-row">
                  <input
                    type="text"
                    className="asset-picker__text-input"
                    placeholder="Link or text"
                    value={qrInput}
                    onChange={(e) => setQrInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleQrSubmit()}
                  />
                  <button
                    className="btn btn--primary"
                    onClick={handleQrSubmit}
                    disabled={!qrInput.trim()}
                  >
                    Place
                  </button>
                </div>
              </div>

              <div className="divider" style={{ margin: 'var(--space-md) 0', opacity: 0.1, borderTop: '1px solid currentColor' }} />

              {/* Barcode Section */}
              <div className="utility-section">
                <h4 className="utility-section__title">Barcode</h4>
                <div className="asset-picker__text-input-row">
                  <input
                    type="text"
                    className="asset-picker__text-input"
                    placeholder="Numbers only"
                    value={barcodeInput}
                    onChange={(e) => setBarcodeInput(e.target.value.replace(/[^0-9]/g, ''))}
                    onKeyDown={(e) => e.key === 'Enter' && handleBarcodeSubmit()}
                    maxLength={13}
                  />
                  <button
                    className="btn btn--primary"
                    onClick={handleBarcodeSubmit}
                    disabled={!barcodeInput.trim()}
                  >
                    Place
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="asset-picker__footer">
          <span>
            {tab === 'icons'
              ? 'Tap an icon to place it on the grid'
              : tab === 'text'
              ? 'Choose size, enter text, then place on grid'
              : tab === 'lines'
              ? 'Switch to line tool to draw lines directly'
              : 'Generate QR codes or barcodes'}
          </span>
        </div>
      </div>
    </div>
  );
}
