import { useState } from 'react';
import { Check } from 'lucide-react';
import type {
  AspectRatio,
  ColorPalette,
  CompositeType,
  GridDensity,
  GridState,
  GridVariant,
  TextureType,
} from '../types/state';
import {
  ACCENT_COLORS,
  ASPECT_RATIOS,
  BG_COLORS,
  COLOR_PALETTES,
  FONT_OPTIONS,
  PRIMARY_COLORS,
} from '../types/state';
import { TEXTURE_LIST } from '../data/textures';
import { COMPOSITE_LIST } from '../data/composites';
import {
  ChipSelector,
  ColorSwatches,
  SegmentedTabs,
  SliderControl,
  ToggleRow,
} from './UiControls';

type StyleSubTab = 'grid' | 'theme' | 'finish';

type DockStyleProps = {
  state: GridState;
  onUpdateState: (patch: Partial<GridState>) => void;
  onChangeGridTopology: (density: GridDensity, aspect: AspectRatio) => void;
  onApplyPalette: (palette: ColorPalette) => void;
  onSelectComposite: (composite: CompositeType) => void;
};

export function DockStyle({
  state,
  onUpdateState,
  onChangeGridTopology,
  onApplyPalette,
  onSelectComposite,
}: DockStyleProps) {
  const [subTab, setSubTab] = useState<StyleSubTab>('grid');
  const activeComposite: CompositeType = state.composite ?? 'none';

  return (
    <div className="dock-pane">
      <SegmentedTabs<StyleSubTab>
        active={subTab}
        onChange={setSubTab}
        items={[
          { id: 'grid', label: 'Grid' },
          { id: 'theme', label: 'Theme' },
          { id: 'finish', label: 'Finish' },
        ]}
      />

      {subTab === 'grid' && (
        <div className="style-stack">
          <ChipSelector<AspectRatio>
            label="Aspect Ratio"
            options={ASPECT_RATIOS.map((ar) => ({ value: ar, label: ar.label }))}
            activeValue={state.aspectRatio}
            compareBy={(a, b) => a.id === b.id}
            onChange={(ar) => onChangeGridTopology(state.gridDensity, ar)}
          />

          <ChipSelector<GridDensity>
            label="Grid Density"
            options={[
              { value: 1, label: 'Compact' },
              { value: 2, label: 'Balanced' },
              { value: 3, label: 'Detailed' },
            ]}
            activeValue={state.gridDensity}
            onChange={(d) => onChangeGridTopology(d, state.aspectRatio)}
          />

          <SliderControl
            label="Cell Spacing"
            value={state.gridSpacing}
            min={0}
            max={36}
            unit="px"
            onChange={(v) => onUpdateState({ gridSpacing: v })}
          />

          <SliderControl
            label="Corner Radius"
            value={state.cornerRadius}
            min={0}
            max={24}
            unit="px"
            onChange={(v) => onUpdateState({ cornerRadius: v })}
          />

          <SliderControl
            label="Icon & Frame Stroke"
            value={state.strokeWidth}
            min={0.75}
            max={3.5}
            step={0.25}
            unit="px"
            onChange={(v) => onUpdateState({ strokeWidth: v })}
          />

          <SliderControl
            label="Rule Line Weight"
            value={state.lineThickness}
            min={1}
            max={6}
            step={0.25}
            unit="px"
            onChange={(v) => onUpdateState({ lineThickness: v })}
          />

          <ChipSelector<GridVariant>
            label="Grid Guides"
            options={[
              { value: 'dots', label: 'Dots' },
              { value: 'lines', label: 'Lines' },
              { value: 'crosses', label: 'Crosses' },
              { value: 'double-lines', label: 'Double' },
              { value: 'dashes', label: 'Dashes' },
              { value: 'none', label: 'None' },
            ]}
            activeValue={state.gridVariant}
            onChange={(v) => onUpdateState({ gridVariant: v })}
          />

          <ToggleRow
            label="Print Crop Marks"
            hint="Adds offset trim marks and proof slug"
            checked={state.showCropMarks}
            onChange={(v) => onUpdateState({ showCropMarks: v })}
          />
        </div>
      )}

      {subTab === 'theme' && (
        <div className="style-stack">
          <div>
            <span className="ui-label">Curated Palettes</span>
            <div className="palette-grid">
              {COLOR_PALETTES.map((p) => {
                const isActive =
                  p.backgroundColor.toLowerCase() === state.backgroundColor.toLowerCase() &&
                  p.primaryColor.toLowerCase() === state.primaryColor.toLowerCase() &&
                  p.accentColor.toLowerCase() === state.accentColor.toLowerCase();
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={isActive}
                    className={`palette-card ${isActive ? 'palette-card--active' : ''}`}
                    onClick={() => onApplyPalette(p)}
                  >
                    <span className="palette-card__dots">
                      <span style={{ backgroundColor: p.backgroundColor }} />
                      <span style={{ backgroundColor: p.primaryColor }} />
                      <span style={{ backgroundColor: p.accentColor }} />
                    </span>
                    <span className="palette-card__name">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <ColorSwatches
            label="Primary Ink"
            colors={PRIMARY_COLORS}
            activeColor={state.primaryColor}
            onChange={(c) => onUpdateState({ primaryColor: c })}
          />

          <ColorSwatches
            label="Accent Ink"
            colors={ACCENT_COLORS}
            activeColor={state.accentColor}
            onChange={(c) => onUpdateState({ accentColor: c })}
          />

          <ColorSwatches
            label="Background"
            colors={BG_COLORS}
            activeColor={state.backgroundColor}
            onChange={(c) => onUpdateState({ backgroundColor: c })}
          />

          <ChipSelector<string>
            label="Global Typography"
            options={FONT_OPTIONS.map((f) => ({
              value: f.family,
              label: f.name,
            }))}
            activeValue={state.fontFamily}
            onChange={(f) => onUpdateState({ fontFamily: f })}
            renderOptionStyle={(fam) => ({ fontFamily: fam })}
          />
        </div>
      )}

      {subTab === 'finish' && (
        <div className="style-stack">
          <ChipSelector<TextureType>
            label="Surface Finish"
            options={TEXTURE_LIST.map((t) => ({
              value: t.id,
              label: t.label,
            }))}
            activeValue={activeComposite === 'none' ? state.texture : null}
            onChange={(t) => onUpdateState({ texture: t, composite: 'none' })}
          />

          {activeComposite === 'none' && (
            <SliderControl
              label="Effect Intensity"
              value={state.textureIntensity}
              min={0}
              max={100}
              unit="%"
              onChange={(v) => onUpdateState({ textureIntensity: v })}
            />
          )}

          <div className="finish-divider" />

          <div className="compositing-section">
            <span className="ui-label">Compositing</span>
            <div className="composite-grid">
              {COMPOSITE_LIST.map((comp) => {
                const isActive = activeComposite === comp.id;
                return (
                  <button
                    key={comp.id}
                    type="button"
                    aria-pressed={isActive}
                    className={`composite-card ${isActive ? 'composite-card--active' : ''}`}
                    onClick={() =>
                      onSelectComposite(isActive ? 'none' : comp.id)
                    }
                  >
                    <img
                      src={comp.imageUrl}
                      alt={comp.label}
                      className="composite-card__thumb"
                    />
                    <span className="composite-card__meta">
                      <span className="composite-card__name">{comp.label}</span>
                      <span className="composite-card__desc">{comp.subtitle}</span>
                    </span>
                    {isActive && (
                      <span className="composite-card__check" aria-hidden="true">
                        <Check size={13} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <p className="ui-hint">
            {activeComposite === 'none'
              ? 'Surface finishes preview live and are baked into PNG and JPG exports.'
              : 'Composites adapt your micrographic in perspective and bake into PNG and JPG exports. Pick any Surface Finish above to switch back.'}
          </p>
        </div>
      )}
    </div>
  );
}
