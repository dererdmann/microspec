import { Download, FileCode2, FileImage, Layers, X } from 'lucide-react';
import type { CompositeType, TextureType } from '../types/state';
import { getCompositeDef } from '../data/composites';

type ExportSheetProps = {
  isOpen: boolean;
  exportingLabel: string | null;
  activeTexture: TextureType;
  activeComposite: CompositeType;
  onClose: () => void;
  onExportPngFull: () => void;
  onExportPngTransparent: () => void;
  onExportJpg: () => void;
  onExportSvg: () => void;
};

export function ExportSheet({
  isOpen,
  exportingLabel,
  activeTexture,
  activeComposite,
  onClose,
  onExportPngFull,
  onExportPngTransparent,
  onExportJpg,
  onExportSvg,
}: ExportSheetProps) {
  if (!isOpen) return null;

  const compositeDef = getCompositeDef(activeComposite);
  const hasEffect = Boolean(compositeDef) || activeTexture !== 'none';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-sheet-title"
      onClick={onClose}
    >
      <div className="export-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="export-sheet__head">
          <div className="export-sheet__title" id="export-sheet-title">
            <Download size={16} />
            <span>Export Artwork</span>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Close export sheet"
          >
            <X size={16} />
          </button>
        </div>

        <div className="export-sheet__grid">
          <button
            type="button"
            className="export-card"
            disabled={Boolean(exportingLabel)}
            onClick={onExportPngFull}
          >
            <FileImage size={20} />
            <div className="export-card__copy">
              <span className="export-card__title">
                {compositeDef
                  ? `PNG — ${compositeDef.label} Composite`
                  : 'PNG — Full Graphic'}
              </span>
              <span className="export-card__desc">
                {compositeDef
                  ? `${compositeDef.exportSize.width}×${compositeDef.exportSize.height} crisp raster composited in perspective`
                  : '3× crisp raster with background & active finish'}
              </span>
            </div>
          </button>

          <button
            type="button"
            className="export-card"
            disabled={Boolean(exportingLabel)}
            onClick={onExportPngTransparent}
          >
            <Layers size={20} />
            <div className="export-card__copy">
              <span className="export-card__title">PNG — Transparent</span>
              <span className="export-card__desc">
                3× flat graphics only, no background or effects
              </span>
            </div>
          </button>

          <button
            type="button"
            className="export-card"
            disabled={Boolean(exportingLabel)}
            onClick={onExportJpg}
          >
            <FileImage size={20} />
            <div className="export-card__copy">
              <span className="export-card__title">
                {compositeDef
                  ? `JPG — ${compositeDef.label} Composite`
                  : 'JPG — Print Proof'}
              </span>
              <span className="export-card__desc">
                {compositeDef
                  ? `${compositeDef.exportSize.width}×${compositeDef.exportSize.height} compressed composite image`
                  : '3× compressed raster with background & finish'}
              </span>
            </div>
          </button>

          <button
            type="button"
            className="export-card"
            disabled={Boolean(exportingLabel)}
            onClick={onExportSvg}
          >
            <FileCode2 size={20} />
            <div className="export-card__copy">
              <span className="export-card__title">SVG — Pure Vector</span>
              <span className="export-card__desc">
                Editable flat vector paths
                {compositeDef
                  ? ' (excludes composite scene)'
                  : hasEffect
                  ? ' (excludes raster textures & CRT bloom)'
                  : ''}
              </span>
            </div>
          </button>
        </div>

        {exportingLabel && (
          <div className="export-sheet__busy">Rendering {exportingLabel}…</div>
        )}
      </div>
    </div>
  );
}
