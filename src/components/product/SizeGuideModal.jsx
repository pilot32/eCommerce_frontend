import { useState } from 'react';
import Modal from '../ui/Modal';
import { cn } from '../../utils/cn';

const CLOTHING_ROWS_IN = [
  { size: 'XS', bust: '32', waist: '26', hip: '35', length: '44' },
  { size: 'S', bust: '34', waist: '28', hip: '37', length: '45' },
  { size: 'M', bust: '36', waist: '30', hip: '39', length: '45.5' },
  { size: 'L', bust: '38', waist: '32', hip: '41', length: '46' },
  { size: 'XL', bust: '40', waist: '34', hip: '43', length: '46.5' },
  { size: 'XXL', bust: '42', waist: '36', hip: '45', length: '47' },
];

const toCm = (inches) => (Number(inches) * 2.54).toFixed(1);

export default function SizeGuideModal({ open, onClose, productName, style }) {
  const [unit, setUnit] = useState('in');

  const formatMeasure = (val) => (unit === 'in' ? `${val}"` : `${toCm(val)} cm`);

  return (
    <Modal open={open} onClose={onClose} title="Size Guide" maxWidth="max-w-2xl">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-accent text-xs uppercase tracking-[0.16em] text-gold-dark">
              {style || 'Wornora Fit Chart'}
            </p>
            {productName && (
              <p className="mt-1 text-sm text-ink-soft">{productName}</p>
            )}
          </div>

          <div className="inline-flex rounded-btn border border-sand bg-cream p-1" role="group" aria-label="Measurement unit">
            <button
              type="button"
              onClick={() => setUnit('in')}
              className={cn(
                'rounded-btn px-3 py-1 font-accent text-xs font-semibold transition-colors',
                unit === 'in' ? 'bg-gold text-ink' : 'text-ink-soft hover:text-ink'
              )}
            >
              Inches
            </button>
            <button
              type="button"
              onClick={() => setUnit('cm')}
              className={cn(
                'rounded-btn px-3 py-1 font-accent text-xs font-semibold transition-colors',
                unit === 'cm' ? 'bg-gold text-ink' : 'text-ink-soft hover:text-ink'
              )}
            >
              CM
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-card border border-sand/70 bg-cream">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-sand/70 bg-beige/60 font-accent text-xs uppercase tracking-wider text-ink-soft">
              <tr>
                <th className="px-4 py-3">Size</th>
                <th className="px-4 py-3">Bust</th>
                <th className="px-4 py-3">Waist</th>
                <th className="px-4 py-3">Hip</th>
                <th className="px-4 py-3">Garment Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/50">
              {CLOTHING_ROWS_IN.map((row) => (
                <tr key={row.size} className="hover:bg-ivory/70">
                  <td className="px-4 py-2.5 font-accent font-semibold text-ink">{row.size}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{formatMeasure(row.bust)}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{formatMeasure(row.waist)}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{formatMeasure(row.hip)}</td>
                  <td className="px-4 py-2.5 text-ink-soft">{formatMeasure(row.length)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-card border border-sand/70 bg-cream p-4 text-sm text-ink-soft space-y-2">
          <p className="font-accent text-xs font-semibold uppercase tracking-[0.14em] text-ink">
            How to measure
          </p>
          <ul className="space-y-1.5 text-xs leading-relaxed sm:text-sm">
            <li><strong className="text-ink">Bust:</strong> Measure around the fullest part of your chest with the tape kept level.</li>
            <li><strong className="text-ink">Waist:</strong> Measure around the narrowest part of your natural waistline.</li>
            <li><strong className="text-ink">Hip:</strong> Measure around the fullest part of your hips, roughly 8 inches below the waist.</li>
            <li><strong className="text-ink">Between sizes?</strong> For a relaxed ethnic silhouette, we recommend sizing up.</li>
          </ul>
        </div>
      </div>
    </Modal>
  );
}
