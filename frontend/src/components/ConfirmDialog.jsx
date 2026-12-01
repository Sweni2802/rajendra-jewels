import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export default function ConfirmDialog({
  isOpen,
  title = 'Confirm Action',
  message = 'Are you sure you want to proceed?',
  confirmText = 'Yes, Delete',
  cancelText = 'Cancel',
  confirmVariant = 'danger', // 'danger' | 'gold'
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-charcoal/60 backdrop-blur-xs transition-opacity animate-fadeIn"
        onClick={!loading ? onCancel : undefined}
      />

      {/* Modal Dialog Box */}
      <div
        className="relative bg-white border border-luxuryBorder rounded-sm shadow-luxury max-w-md w-full p-6 space-y-5 animate-scaleUp z-10"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-4">
          <div
            className={`p-2.5 rounded-full shrink-0 ${
              confirmVariant === 'danger' ? 'bg-red-50 text-red-600' : 'bg-gold/10 text-gold'
            }`}
          >
            <AlertTriangle size={22} />
          </div>

          <div className="flex-1 min-w-0 pr-6">
            <h3 className="font-serif text-lg font-semibold text-charcoal leading-snug">
              {title}
            </h3>
            <p className="text-xs text-subText mt-1.5 leading-relaxed">
              {message}
            </p>
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="absolute top-4 right-4 text-subText hover:text-charcoal p-1 rounded hover:bg-ivory transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-luxuryBorder/60">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-charcoal bg-ivory border border-luxuryBorder hover:bg-white transition-colors rounded-xs cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`px-5 py-2 text-xs font-semibold uppercase tracking-wider text-white transition-all rounded-xs shadow-sm cursor-pointer ${
              confirmVariant === 'danger'
                ? 'bg-red-600 hover:bg-red-700 active:bg-red-800'
                : 'btn-gold'
            }`}
          >
            {loading ? 'Processing...' : confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
