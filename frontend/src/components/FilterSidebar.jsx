import React, { useState, useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { api } from '../services/api';

export const PRODUCT_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest Arrivals' },
  { value: 'asc', label: 'Ascending (A–Z)' },
  { value: 'desc', label: 'Descending (Z–A)' },
];

export function SortSelect({ value, onChange }) {
  return (
    <div className="flex items-center gap-2 text-xs sm:text-sm uppercase tracking-wider">
      <span className="text-subText hidden sm:inline">Sort:</span>
      <select
        value={value}
        onChange={onChange}
        className="bg-white border border-luxuryBorder px-3.5 py-2 text-xs sm:text-sm text-charcoal focus:outline-none focus:border-gold font-medium"
      >
        {PRODUCT_SORT_OPTIONS.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default function FilterSidebar({
  filters,
  setFilters,
  onReset,
  editsList = [],
}) {
  const purities = ['18kt', '14kt', '9kt'];

  // Dynamic metal colours loaded from server, with fallback
  const [colours, setColours] = useState([
    { label: 'Yellow Gold', value: 'yellow', swatch: '#E5C158' },
    { label: 'White Gold', value: 'white', swatch: '#DCDCDC' },
    { label: 'Rose Gold', value: 'rose', swatch: '#E0A899' },
  ]);

  // Load configured metal colours with custom swatches
  useEffect(() => {
    let isMounted = true;
    const loadColours = async () => {
      try {
        const data = await api.getMetalColours();
        if (isMounted && Array.isArray(data) && data.length > 0) {
          setColours(
            data.map((c) => ({
              label: c.name,
              value: c.name.toLowerCase().replace(/ gold$/i, '').trim(),
              swatch: c.color_code || c.hex_code || '#E5C158',
            }))
          );
        }
      } catch (_) {}
    };

    loadColours();

    const handleUpdate = () => loadColours();
    window.addEventListener('metalColoursUpdated', handleUpdate);
    window.addEventListener('categoriesUpdated', handleUpdate);
    return () => {
      isMounted = false;
      window.removeEventListener('metalColoursUpdated', handleUpdate);
      window.removeEventListener('categoriesUpdated', handleUpdate);
    };
  }, []);

  const handlePurityToggle = (val) => {
    const current = filters.purity ? filters.purity.split(',') : [];
    let updated;
    if (current.includes(val)) {
      updated = current.filter((p) => p !== val);
    } else {
      updated = [...current, val];
    }
    setFilters({ ...filters, purity: updated.join(','), page: 1 });
  };

  const handleColourToggle = (val) => {
    const current = filters.colour ? filters.colour.split(',') : [];
    let updated;
    if (current.includes(val)) {
      updated = current.filter((c) => c !== val);
    } else {
      updated = [...current, val];
    }
    setFilters({ ...filters, colour: updated.join(','), page: 1 });
  };

  const selectedPurities = filters.purity ? filters.purity.split(',') : [];
  const selectedColours = filters.colour ? filters.colour.split(',') : [];

  return (
    <div className="w-full bg-white border border-luxuryBorder p-6 rounded-sm shadow-luxury space-y-6">
      {/* Header & Reset */}
      <div className="flex items-center justify-between pb-3 border-b border-luxuryBorder">
        <span className="font-serif text-xl font-normal text-charcoal">Filter Options</span>
        <button
          onClick={onReset}
          className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-subText hover:text-gold transition-colors font-semibold cursor-pointer"
        >
          <RotateCcw size={13} />
          <span>Reset All</span>
        </button>
      </div>

      {/* Options in Products: Gold Purity (18kt, 14kt, 9kt) */}
      <div className="space-y-3">
        <label className="text-xs uppercase font-bold tracking-wider text-charcoal block">
          Purity Options
        </label>
        <div className="space-y-2.5">
          {purities.map((p) => (
            <label key={p} className="flex items-center space-x-3 text-xs sm:text-sm text-charcoal cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedPurities.includes(p)}
                onChange={() => handlePurityToggle(p)}
                className="w-4 h-4 text-gold border-luxuryBorder rounded focus:ring-gold cursor-pointer"
              />
              <span className="font-semibold group-hover:text-gold transition-colors">
                {p}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Options in Products: Metal Colour Options with Visual Swatches */}
      <div className="space-y-3 pt-2 border-t border-luxuryBorder/70">
        <label className="text-xs uppercase font-bold tracking-wider text-charcoal block">
          Metal Colour Options
        </label>
        <div className="space-y-2.5">
          {colours.map((c) => (
            <label key={c.label} className="flex items-center space-x-3 text-xs sm:text-sm text-charcoal cursor-pointer group">
              <input
                type="checkbox"
                checked={selectedColours.includes(c.value) || selectedColours.includes(c.label.toLowerCase())}
                onChange={() => handleColourToggle(c.value)}
                className="w-4 h-4 text-gold border-luxuryBorder rounded focus:ring-gold cursor-pointer"
              />
              <span
                className="w-4 h-4 rounded-full border border-gray-300 inline-block shadow-inner shrink-0"
                style={{ backgroundColor: c.swatch }}
              />
              <span className="group-hover:text-gold transition-colors font-medium">
                {c.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Divide Jewellery Picture by Division (Curated Divisions) */}
      {editsList.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-luxuryBorder/70">
          <label className="text-xs uppercase font-bold tracking-wider text-charcoal block">
            Divisions
          </label>
          <div className="space-y-1">
            {editsList.map((e) => {
              const active = filters.collection === e.slug;
              return (
                <button
                  key={e.slug}
                  onClick={() =>
                    setFilters({
                      ...filters,
                      collection: active ? undefined : e.slug,
                      page: 1,
                    })
                  }
                  className={`block w-full text-left text-xs py-1.5 px-2.5 rounded-sm transition-all ${
                    active
                      ? 'bg-gold text-white font-semibold shadow-sm'
                      : 'text-subText hover:text-charcoal hover:bg-ivory'
                  }`}
                >
                  {e.name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
