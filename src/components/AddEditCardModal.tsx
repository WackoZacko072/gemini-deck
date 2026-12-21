import React, { useState, useRef } from 'react';
import {
  X,
  QrCode,
  Image as ImageIcon,
  Upload,
  Trash2,
  Sparkles,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  BARCODE_FORMATS,
  CARD_CATEGORIES,
  CARD_COLORS,
  POPULAR_BRANDS,
  type BarcodeFormat,
  type CardCategory,
  type CardDisplayMode,
  type MembershipCard,
} from '../types/card';
import { BarcodeDisplay } from './BarcodeDisplay';
import { ModalPortal } from './ModalPortal';
import { compressCardImage } from '../utils/imageUtils';
import { createCardId } from '../utils/cardService';

interface AddEditCardModalProps {
  existingCard?: MembershipCard | null;
  onSave: (card: MembershipCard) => Promise<void> | void;
  onClose: () => void;
}

export const AddEditCardModal: React.FC<AddEditCardModalProps> = ({
  existingCard,
  onSave,
  onClose,
}) => {
  const isEditing = Boolean(existingCard);

  const [name, setName] = useState(existingCard?.name || '');
  const [displayMode, setDisplayMode] = useState<CardDisplayMode>(
    existingCard?.displayMode || 'barcode'
  );
  const [barcodeNumber, setBarcodeNumber] = useState(existingCard?.barcodeNumber || '');
  const [barcodeFormat, setBarcodeFormat] = useState<BarcodeFormat>(
    existingCard?.barcodeFormat || 'AUTO'
  );
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(
    existingCard?.photoDataUrl ?? null
  );
  const [backPhotoDataUrl, setBackPhotoDataUrl] = useState<string | null>(
    existingCard?.backPhotoDataUrl ?? null
  );
  const [color, setColor] = useState(existingCard?.color || CARD_COLORS[0]);
  const [category, setCategory] = useState<CardCategory>(existingCard?.category || 'retail');
  const [memberTier, setMemberTier] = useState(existingCard?.memberTier || '');
  const [notes, setNotes] = useState(existingCard?.notes || '');
  const [expirationDate, setExpirationDate] = useState(existingCard?.expirationDate || '');
  const [showMoreOptions, setShowMoreOptions] = useState(
    Boolean(existingCard?.memberTier || existingCard?.notes || existingCard?.expirationDate || existingCard?.backPhotoDataUrl)
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const frontInputRef = useRef<HTMLInputElement>(null);
  const backInputRef = useRef<HTMLInputElement>(null);

  const handleApplyBrand = (brand: (typeof POPULAR_BRANDS)[number]) => {
    setName(brand.name);
    setColor(brand.color);
    setCategory(brand.category);
    setBarcodeFormat(brand.defaultFormat);
  };

  const handlePhotoUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    side: 'front' | 'back'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose an image file (JPG, PNG, WebP, or HEIC).');
      return;
    }

    setIsUploading(true);
    setError(null);
    try {
      const compressed = await compressCardImage(file);
      if (side === 'front') {
        setPhotoDataUrl(compressed);
        setDisplayMode('photo');
      } else {
        setBackPhotoDataUrl(compressed);
      }
    } catch {
      setError('Could not process that image. Please try another photo.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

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
    const effectiveMode: CardDisplayMode =
      displayMode === 'photo' && !photoDataUrl ? 'barcode' : displayMode;

    const card: MembershipCard = {
      id: existingCard?.id || createCardId(),
      name: trimmedName,
      displayMode: effectiveMode,
      barcodeNumber: barcodeNumber.trim(),
      barcodeFormat,
      photoDataUrl: photoDataUrl || null,
      backPhotoDataUrl: backPhotoDataUrl || null,
      color,
      category,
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
          className="w-full max-w-xl max-h-[92vh] bg-white dark:bg-[#18191b] rounded-3xl border border-slate-200/90 dark:border-[#26282a] shadow-2xl flex flex-col overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="px-6 py-4 border-b border-slate-100 dark:border-[#26282a] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-[#f8f9fa]">
                {isEditing ? 'Edit Membership Card' : 'Add Membership Card'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-[#8e9196] mt-0.5">
                Just give it a name and save — or add a scannable barcode or card photo.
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

          {/* Scrollable Form Body */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {error && (
              <div className="px-4 py-3 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/40 text-red-700 dark:text-red-300 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Quick Brand Presets (only when creating a new card) */}
            {!isEditing && (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8e9196] mb-2">
                  <Sparkles className="w-3.5 h-3.5 text-blue-500 dark:text-[#8ab4f8]" />
                  Quick Presets
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {POPULAR_BRANDS.map((brand) => (
                    <button
                      key={brand.name}
                      type="button"
                      onClick={() => handleApplyBrand(brand)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-[#202123] hover:bg-slate-200/80 dark:hover:bg-[#26282a] text-slate-700 dark:text-[#e8eaed] transition-colors cursor-pointer"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: brand.color }}
                      />
                      {brand.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Card Name (Required) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-[#e8eaed] mb-1.5">
                Card Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Costco, Public Library, Planet Fitness..."
                autoFocus
                maxLength={120}
                className="w-full h-11 px-4 rounded-2xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm text-slate-900 dark:text-[#f8f9fa] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 dark:focus:ring-[#8ab4f8]/40 transition-all"
              />
            </div>

            {/* Main Card Mode Switcher: Barcode vs Photo */}
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-[#e8eaed] mb-2">
                Main Card Display
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 dark:bg-[#202123] border border-slate-200/80 dark:border-[#26282a]">
                <button
                  type="button"
                  onClick={() => setDisplayMode('barcode')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    displayMode === 'barcode'
                      ? 'bg-white dark:bg-[#26282a] text-blue-600 dark:text-[#8ab4f8] shadow-xs'
                      : 'text-slate-600 dark:text-[#9aa0a6] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  Generate Barcode
                </button>
                <button
                  type="button"
                  onClick={() => setDisplayMode('photo')}
                  className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    displayMode === 'photo'
                      ? 'bg-white dark:bg-[#26282a] text-blue-600 dark:text-[#8ab4f8] shadow-xs'
                      : 'text-slate-600 dark:text-[#9aa0a6] hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  Use Card Photo
                </button>
              </div>
            </div>

            {/* Barcode Input + Live Scannable Preview */}
            {displayMode === 'barcode' ? (
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50/80 dark:bg-[#202123]/60 border border-slate-200/80 dark:border-[#26282a]">
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] mb-1">
                      Barcode / Member Number
                    </label>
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
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] mb-1">
                      Format
                    </label>
                    <select
                      value={barcodeFormat}
                      onChange={(e) => setBarcodeFormat(e.target.value as BarcodeFormat)}
                      className="w-full h-10 px-3 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-xs font-semibold text-slate-900 dark:text-[#f8f9fa] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    >
                      {BARCODE_FORMATS.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Live Generated Barcode Preview */}
                {barcodeNumber.trim().length > 0 && (
                  <div className="pt-1">
                    <BarcodeDisplay value={barcodeNumber} format={barcodeFormat} />
                  </div>
                )}
              </div>
            ) : (
              /* Photo Upload Section */
              <div className="space-y-3 p-4 rounded-2xl bg-slate-50/80 dark:bg-[#202123]/60 border border-slate-200/80 dark:border-[#26282a]">
                <input
                  ref={frontInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload(e, 'front')}
                  className="hidden"
                />

                {photoDataUrl ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 dark:border-[#383a3d] bg-white">
                    <img
                      src={photoDataUrl}
                      alt="Main card preview"
                      className="w-full max-h-52 object-contain bg-slate-100 dark:bg-[#0f0f10]"
                    />
                    <div className="absolute top-2 right-2 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => frontInputRef.current?.click()}
                        className="px-2.5 py-1.5 rounded-xl bg-black/65 hover:bg-black/80 text-white text-xs font-semibold backdrop-blur-xs cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={() => setPhotoDataUrl(null)}
                        className="p-1.5 rounded-xl bg-red-600/85 hover:bg-red-600 text-white backdrop-blur-xs cursor-pointer"
                        title="Remove photo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => frontInputRef.current?.click()}
                    disabled={isUploading}
                    className="w-full py-8 px-4 rounded-2xl border-2 border-dashed border-slate-300 dark:border-[#383a3d] hover:border-blue-500 dark:hover:border-[#8ab4f8] bg-white dark:bg-[#18191b] flex flex-col items-center justify-center gap-2 text-slate-600 dark:text-[#c4c7c5] transition-colors cursor-pointer"
                  >
                    <div className="w-11 h-11 rounded-2xl bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8ab4f8] flex items-center justify-center">
                      <Upload className="w-5 h-5" />
                    </div>
                    <span className="text-sm font-semibold">
                      {isUploading ? 'Processing photo...' : 'Upload or take a photo of your card'}
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-[#8e9196]">
                      Auto-compressed for fast cloud sync
                    </span>
                  </button>
                )}

                {/* Optional backup barcode number even in photo mode */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] mb-1">
                    Card Number (Optional — also lets you flip to a generated barcode)
                  </label>
                  <input
                    type="text"
                    value={barcodeNumber}
                    onChange={(e) => setBarcodeNumber(e.target.value)}
                    placeholder="Optional member/barcode number"
                    maxLength={256}
                    className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#18191b] border border-slate-200 dark:border-[#383a3d] text-sm font-mono text-slate-900 dark:text-[#f8f9fa] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>
              </div>
            )}

            {/* Category & Card Color */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-[#e8eaed] mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CardCategory)}
                  className="w-full h-10 px-3.5 rounded-xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm font-medium text-slate-900 dark:text-[#f8f9fa] focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                >
                  {CARD_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-[#e8eaed] mb-1.5">
                  Card Color
                </label>
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {CARD_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setColor(swatch)}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        color === swatch ? 'scale-110 ring-2 ring-offset-2 ring-blue-500 dark:ring-offset-[#18191b]' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: swatch }}
                      aria-label={`Color ${swatch}`}
                    >
                      {color === swatch && <Check className="w-3.5 h-3.5 text-white stroke-[3]" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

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
                    <ChevronDown className="w-4 h-4" /> Add tier, expiration, notes, or back photo
                  </>
                )}
              </button>

              {showMoreOptions && (
                <div className="mt-3 space-y-3 animate-slide-up">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5] mb-1">
                        Membership Tier / Subtitle
                      </label>
                      <input
                        type="text"
                        value={memberTier}
                        onChange={(e) => setMemberTier(e.target.value)}
                        placeholder="e.g., Executive, Gold, VIP"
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
                      placeholder="PIN, rewards balance reminder, phone number linked..."
                      maxLength={500}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#202123] border border-slate-200 dark:border-[#383a3d] text-sm text-slate-900 dark:text-[#f8f9fa] resize-none"
                    />
                  </div>

                  {/* Optional Back Photo */}
                  <div>
                    <input
                      ref={backInputRef}
                      type="file"
                      accept="image/*"
                      onChange={(e) => handlePhotoUpload(e, 'back')}
                      className="hidden"
                    />
                    <div className="flex items-center justify-between">
                      <label className="text-[11px] font-bold text-slate-600 dark:text-[#c4c7c5]">
                        Back of Card Photo (Optional)
                      </label>
                      {backPhotoDataUrl && (
                        <button
                          type="button"
                          onClick={() => setBackPhotoDataUrl(null)}
                          className="text-[11px] font-semibold text-red-500 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    {backPhotoDataUrl ? (
                      <img
                        src={backPhotoDataUrl}
                        alt="Back of card"
                        className="mt-1.5 w-full max-h-36 object-contain rounded-xl border border-slate-200 dark:border-[#383a3d] bg-slate-100 dark:bg-[#0f0f10]"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => backInputRef.current?.click()}
                        className="mt-1.5 w-full py-3 rounded-xl border border-dashed border-slate-300 dark:border-[#383a3d] text-xs font-semibold text-slate-500 dark:text-[#9aa0a6] hover:border-blue-500 hover:text-blue-600 dark:hover:text-[#8ab4f8] transition-colors cursor-pointer"
                      >
                        + Upload back of card photo
                      </button>
                    )}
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
                disabled={isSaving || isUploading}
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
