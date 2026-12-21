import React, { useState } from 'react';
import {
  X,
  Check,
  ChevronDown,
  ChevronUp,
  ScanBarcode,
} from 'lucide-react';
import {
  BARCODE_FORMATS,
  CARD_COLORS,
  type BarcodeFormat,
  type MembershipCard,
} from '../types/card';
import { BarcodeDisplay } from './BarcodeDisplay';
import { BannerPicker } from './BannerPicker';
import { ModalPortal } from './ModalPortal';
import { createCardId } from '../utils/cardService';

interface AddEditCardModalProps {
  existingCard?: MembershipCard | null;
  initialBarcodeNumber?: string;
  initialBarcodeFormat?: BarcodeFormat;
  onSave: (card: MembershipCard) => Promise<void> | void;
  onRequestScan?: () => void;
  onClose: () => void;
}

export const AddEditCardModal: React.FC<AddEditCardModalProps> = ({
  existingCard,
  initialBarcodeNumber = '',
  initialBarcodeFormat = 'AUTO',
  onSave,
  onRequestScan,
  onClose,
}) => {
  const isEditing = Boolean(existingCard);

  const [name, setName] = useState(existingCard?.name || '');
  const [barcodeNumber, setBarcodeNumber] = useState(
    existingCard?.barcodeNumber || initialBarcodeNumber
  );
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>(
    existingCard?.barcodeFormat || initialBarcodeFormat
  );
  const [color, setColor] = useState(existingCard?.color || CARD_COLORS[0]);
  const [banner, setBanner] = useState<string | null>(existingCard?.photoDataUrl ?? null);
  const [memberTier, setMemberTier] = useState(existingCard?.memberTier || '');
  const [notes, setNotes] = useState(existingCard?.notes || '');
  const [expirationDate, setExpirationDate] = useState(existingCard?.expirationDate || '');
  const [showMoreOptions, setShowMoreOptions] = useState(
    Boolean(existingCard?.memberTier || existingCard?.notes || existingCard?.expirationDate)
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Please give your card a name.');
      return;
    }

    setIsSaving(true);
    setError(null);

    const now = Date.now();
    const card: MembershipCard = {
      id: existingCard?.id || createCardId(),
      name: trimmedName,
      displayMode: 'barcode',
      barcodeNumber: barcodeNumber.trim(),
      barcodeFormat,
      photoDataUrl: banner || null,
      backPhotoDataUrl: null,
      color,
      category: existingCard?.category || 'other',
      memberTier: memberTier.trim() || null,
      notes: notes.trim() || null,
      expirationDate: expirationDate.trim() || null,
      isFavorite: existingCard?.isFavorite ?? false,
      useCount: existingCard?.useCount ?? 0,
      lastUsedAt: existingCard?.lastUsedAt ?? now,
      createdAt: existingCard?.createdAt ?? now,
      updatedAt: now,
    };

    try {
      await onSave(card);
      onClose();
    } catch (err: unknown) {
      console.error('Failed to save card:', err);
      const fbErr = err as { code?: string; message?: string };
      if (fbErr?.code === 'permission-denied') {
        setError(
          'Firestore permission denied: Make sure you published the updated Firestore Rules in Firebase Console → Firestore Database → Rules.'
        );
      } else {
        setError(
          fbErr?.message
            ? `Could not save card: ${fbErr.message}`
            : 'Could not save card. Please check your connection and try again.'
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalPortal onClose={onClose}>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 dark:bg-black/70 backdrop-blur-xs animate-fade-scale"
        onClick={onClose}
      >
        <div
          className="w-full max-w-lg max-h-[92vh] bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/90 dark:border-[#26282a] shadow-2xl flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-[#26282a] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-[#f8f9fa]">
                {isEditing ? 'Edit Card' : 'Add Card'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#8e9196] mt-0.5">
                Enter a name and barcode number, or scan your card.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-[#f8f9fa] hover:bg-slate-100 dark:hover:bg-[#202123] transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {error && (
              <div className="px-4 py-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/40 text-red-700 dark:text-red-300 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Card Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-[#e8eaed] mb-1.5">
                Card Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Costco, Library, Planet Fitness..."
                autoFocus
                maxLength={120}
                className="w-full h-11 px-4 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm text-slate-900 dark:text-[#f8f9fa] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:focus:ring-[#8ab4f8]/40 transition-all"
              />
            </div>

            {/* Barcode Input + Camera Scan Button + Live Preview */}
            <div className="space-y-3 p-4 rounded-2xl bg-slate-50/80 dark:bg-[#202123]/60 border border-slate-200/80 dark:border-[#26282a]">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-700 dark:text-[#e8eaed]">
                  Barcode Number
                </label>
                {onRequestScan && (
                  <button
                    type="button"
                    onClick={onRequestScan}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8ab4f8] hover:bg-blue-100 dark:hover:bg-blue-500/25 transition-colors cursor-pointer"
                  >
                    <ScanBarcode className="w-3.5 h-3.5" />
                    Scan Card
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                <div className="sm:col-span-3">
                  <input
                    type="text"
                    value={barcodeNumber}
                    onChange={(e) => setBarcodeNumber(e.target.value)}
                    placeholder="Enter digits or member code"
                    maxLength={256}
                    className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-sm font-mono text-slate-900 dark:text-[#f8f9fa] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>
                <div className="sm:col-span-2">
                  <select
                    value={barcodeFormat}
                    onChange={(e) => setBarcodeFormat(e.target.value as BarcodeFormat)}
                    className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-xs font-semibold text-slate-900 dark:text-[#f8f9fa] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    aria-label="Barcode format"
                  >
                    {BARCODE_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {barcodeNumber.trim().length > 0 && (
                <div className="pt-1">
                  <BarcodeDisplay value={barcodeNumber} format={barcodeFormat} />
                </div>
              )}
            </div>

            {/* Card Color */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-[#e8eaed] mb-2">
                Card Color
              </label>
              <div className="flex flex-wrap items-center gap-2">
                {CARD_COLORS.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => {
                      setColor(swatch);
                      setBanner(null);
                    }}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                      color === swatch && !banner
                        ? 'scale-110 ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-[#18191b]'
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch }}
                    aria-label={`Color ${swatch}`}
                  >
                    {color === swatch && !banner && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Card Banner (Upload or Default Preset) */}
            <BannerPicker value={banner} onChange={setBanner} />

            {/* Collapsible Optional Details */}
            <div className="border-t border-slate-100 dark:border-[#26282a] pt-3">
              <button
                type="button"
                onClick={() => setShowMoreOptions((prev) => !prev)}
                className="flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-[#8ab4f8] hover:underline cursor-pointer"
              >
                {showMoreOptions ? (
                  <>
                    <ChevronUp className="w-4 h-4" /> Hide optional details
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" /> Add tier, expiration, or notes
                  </>
                )}
              </button>

              {showMoreOptions && (
                <div className="mt-3 space-y-3 animate-slide-up">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] mb-1">
                        Tier / Subtitle
                      </label>
                      <input
                        type="text"
                        value={memberTier}
                        onChange={(e) => setMemberTier(e.target.value)}
                        placeholder="e.g., Executive, Gold"
                        maxLength={80}
                        className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm text-slate-900 dark:text-[#f8f9fa]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] mb-1">
                        Expiration Date
                      </label>
                      <input
                        type="date"
                        value={expirationDate}
                        onChange={(e) => setExpirationDate(e.target.value)}
                        className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm text-slate-900 dark:text-[#f8f9fa]"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] mb-1">
                      Notes
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="PIN, phone number linked, notes..."
                      maxLength={500}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm text-slate-900 dark:text-[#f8f9fa] resize-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions */}
            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-full text-sm font-semibold text-slate-600 dark:text-[#c4c7c5] hover:bg-slate-100 dark:hover:bg-[#202123] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-full text-sm font-semibold bg-[#2563EB] hover:bg-[#1D4ED8] text-white shadow-xs disabled:opacity-60 transition-all cursor-pointer google-btn-press"
              >
                {isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Save Card'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </ModalPortal>
  );
};
