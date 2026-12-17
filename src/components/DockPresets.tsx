import { useState } from 'react';
import { BookmarkPlus, Palette, Shuffle, Sparkles, Trash2 } from 'lucide-react';
import type { CompositionArchetype, GridState } from '../types/state';
import type { Preset } from '../data/presets';
import { PRESETS } from '../data/presets';
import { ChipSelector } from './UiControls';

type DockPresetsProps = {
  state: GridState;
  archetype: CompositionArchetype;
  userPresets: Preset[];
  onChangeArchetype: (a: CompositionArchetype) => void;
  onRemixAll: () => void;
  onShuffleLayout: () => void;
  onNextPalette: () => void;
  onLoadPreset: (preset: Preset) => void;
  onSavePreset: (name: string) => void;
  onDeleteUserPreset: (id: string) => void;
};

export function DockPresets({
  archetype,
  userPresets,
  onChangeArchetype,
  onRemixAll,
  onShuffleLayout,
  onNextPalette,
  onLoadPreset,
  onSavePreset,
  onDeleteUserPreset,
}: DockPresetsProps) {
  const [saveName, setSaveName] = useState('');

  const handleSave = () => {
    const trimmed = saveName.trim();
    if (!trimmed) return;
    onSavePreset(trimmed);
    setSaveName('');
  };

  return (
    <div className="dock-pane">
      {/* Smart Remix Card */}
      <div className="remix-card">
        <ChipSelector<CompositionArchetype>
          label="Composition Archetype"
          options={[
            { value: 'auto', label: 'Auto Mix' },
            { value: 'spec-plate', label: 'Spec Plate' },
            { value: 'swiss-editorial', label: 'Editorial' },
            { value: 'logistics-label', label: 'Logistics' },
            { value: 'telemetry-hud', label: 'Telemetry' },
            { value: 'bento-modular', label: 'Bento' },
            { value: 'minimal-mark', label: 'Minimal' },
          ]}
          activeValue={archetype}
          onChange={onChangeArchetype}
        />

        <div className="remix-actions">
          <button type="button" className="btn btn--primary" onClick={onRemixAll}>
            <Sparkles size={14} />
            <span>Remix All</span>
          </button>
          <button type="button" className="btn btn--ghost" onClick={onShuffleLayout}>
            <Shuffle size={14} />
            <span>Layout</span>
          </button>
          <button type="button" className="btn btn--ghost" onClick={onNextPalette}>
            <Palette size={14} />
            <span>Colors</span>
          </button>
        </div>
      </div>

      {/* Curated Presets */}
      <div className="add-group">
        <div className="add-group__title">Curated Gallery</div>
        <div className="preset-list">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className="preset-card"
              onClick={() => onLoadPreset(preset)}
            >
              <div className="preset-card__top">
                <span className="preset-card__dots">
                  <span style={{ backgroundColor: preset.state.backgroundColor }} />
                  <span style={{ backgroundColor: preset.state.primaryColor }} />
                  <span style={{ backgroundColor: preset.state.accentColor }} />
                </span>
                <span className="preset-card__name">{preset.name}</span>
                <span className="preset-card__badge">
                  {preset.state.aspectRatio.label}
                </span>
              </div>
              <p className="preset-card__desc">{preset.description}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Save & Load User Presets */}
      <div className="add-group">
        <div className="add-group__title">My Presets</div>
        <div className="inline-row">
          <input
            type="text"
            className="ui-input"
            placeholder="Preset name..."
            maxLength={32}
            value={saveName}
            onChange={(e) => setSaveName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
            }}
          />
          <button
            type="button"
            className="btn btn--primary"
            onClick={handleSave}
            disabled={!saveName.trim()}
          >
            <BookmarkPlus size={14} />
            <span>Save</span>
          </button>
        </div>

        {userPresets.length > 0 && (
          <div className="preset-list" style={{ marginTop: 8 }}>
            {userPresets.map((preset) => (
              <div key={preset.id} className="preset-card preset-card--user">
                <button
                  type="button"
                  className="preset-card__load"
                  onClick={() => onLoadPreset(preset)}
                >
                  <span className="preset-card__dots">
                    <span style={{ backgroundColor: preset.state.backgroundColor }} />
                    <span style={{ backgroundColor: preset.state.primaryColor }} />
                    <span style={{ backgroundColor: preset.state.accentColor }} />
                  </span>
                  <span className="preset-card__name">{preset.name}</span>
                  <span className="preset-card__badge">
                    {preset.state.aspectRatio.label}
                  </span>
                </button>
                <button
                  type="button"
                  className="layer-row__del"
                  onClick={() => onDeleteUserPreset(preset.id)}
                  aria-label="Delete saved preset"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
