import React, { useRef, useState } from 'react';
import { Upload, Check, X } from 'lucide-react';
import { BANNER_PRESETS, isUploadedBanner } from '../utils/bannerPresets';
import { compressCardImage } from '../utils/imageUtils';

interface BannerPickerProps {
  value: string | null | undefined;
  onChange: (next: string | null) => void;
  compact?: boolean;
}

export const BannerPicker: React.FC<BannerPickerProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    setIsUploading(true);
    try {
      const compressed = await compressCardImage(file, 960, 0.78);
      onChange(compressed);
    } catch (err) {
      console.error('Banner image upload failed:', err);
    } finally {
      setIsUploading(false);
    }
  };

  const hasCustomImage = isUploadedBanner(value);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-slate-700 dark:text-[#e8eaed]">
          Card Banner <span className="font-normal text-slate-400">(optional)</span>
        </span>
        <div className="flex items-center gap-1.5">
          {value && (
            <button
              type="button"
              onClick={() => onChange(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold text-slate-500 dark:text-[#9aa0a6] hover:bg-slate-100 dark:hover:bg-[#202123] cursor-pointer"
            >
              <X className="w-3 h-3" /> Reset
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            type="button"
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-[#8ab4f8] hover:bg-blue-100 dark:hover:bg-blue-500/25 transition-colors cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            {isUploading ? 'Loading...' : hasCustomImage ? 'Change image' : 'Upload image'}
          </button>
        </div>
      </div>

      {/* Uploaded Custom Banner Preview */}
      {hasCustomImage && value && (
        <div className="relative h-14 w-full rounded-xl overflow-hidden border-2 border-blue-500 dark:border-[#8ab4f8]">
          <img
            src={value}
            alt="Custom card banner"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/25 flex items-center justify-between px-3">
            <span className="text-[11px] font-semibold text-white">Custom banner active</span>
            <Check className="w-4 h-4 text-white stroke-[2.8]" />
          </div>
        </div>
      )}

      {/* Default Banner Presets */}
      <div className={`grid ${compact ? 'grid-cols-4' : 'grid-cols-4 sm:grid-cols-8'} gap-1.5`}>
        {BANNER_PRESETS.map((preset) => {
          const selected = value === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onChange(selected ? null : preset.id)}
              title={preset.label}
              aria-label={`${preset.label} banner`}
              className={`relative h-9 rounded-xl overflow-hidden transition-all cursor-pointer flex items-center justify-center ${
                selected
                  ? 'ring-2 ring-offset-2 ring-blue-500 dark:ring-[#8ab4f8] dark:ring-offset-[#18191b] scale-[1.03]'
                  : 'opacity-90 hover:opacity-100 hover:scale-[1.03]'
              }`}
              style={{ background: preset.background }}
            >
              {selected && <Check className="w-4 h-4 text-white drop-shadow stroke-[3]" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
