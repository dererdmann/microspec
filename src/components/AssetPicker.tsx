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
];

export function AssetPicker({ isOpen, onClose, onSelect }: AssetPickerProps) {
  const [tab, setTab] = useState<'icons' | 'text' | 'lines'>('icons');
  const [textInput, setTextInput] = useState('');
  const [textSize, setTextSize] = useState(TEXT_SIZES[1]); // default 2×1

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
        </div>

        {/* Footer hint */}
        <div className="asset-picker__footer">
          <span>
            {tab === 'icons'
              ? 'Tap an icon to place it on the grid'
              : tab === 'text'
              ? 'Choose size, enter text, then place on grid'
              : 'Switch to line tool to draw lines directly'}
          </span>
        </div>
      </div>
    </div>
  );
}
