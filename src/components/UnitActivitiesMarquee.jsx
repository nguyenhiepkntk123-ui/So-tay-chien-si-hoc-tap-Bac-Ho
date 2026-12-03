import { useState, useEffect, useMemo } from 'react';
import {
  Camera,
  X,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  Settings2,
  Pencil,
  Save,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { DEFAULT_UNIT_ACTIVITY_PHOTOS } from '../data/unitActivities';
import { api } from '../services/api';
import { AdminUnitActivitiesManager } from './admin/AdminUnitActivitiesManager';

export function UnitActivitiesMarquee({
  photos,
  isAdmin = false,
  onContentChanged,
  showToast,
}) {
  const photosList = useMemo(
    () => (Array.isArray(photos) && photos.length > 0 ? photos : DEFAULT_UNIT_ACTIVITY_PHOTOS),
    [photos]
  );

  const [activeIndex, setActiveIndex] = useState(null);
  const [isManagerOpen, setIsManagerOpen] = useState(false);

  // Quick inline caption edit inside Lightbox (Admin only)
  const [editingLightboxCaption, setEditingLightboxCaption] = useState(false);
  const [captionDraft, setCaptionDraft] = useState('');
  const [savingCaption, setSavingCaption] = useState(false);

  // Keep activeIndex in range if photos list shrinks
  useEffect(() => {
    if (activeIndex !== null && activeIndex >= photosList.length) {
      setActiveIndex(photosList.length > 0 ? photosList.length - 1 : null);
    }
  }, [activeIndex, photosList.length]);

  useEffect(() => {
    setEditingLightboxCaption(false);
    setCaptionDraft('');
  }, [activeIndex]);

  useEffect(() => {
    if (activeIndex === null && !isManagerOpen) return undefined;
    const onKeyDown = (e) => {
      if (editingLightboxCaption) return;
      if (e.key === 'Escape') {
        if (isManagerOpen) setIsManagerOpen(false);
        else setActiveIndex(null);
      } else if (activeIndex !== null && !isManagerOpen) {
        if (e.key === 'ArrowRight') {
          setActiveIndex((prev) => (prev + 1) % photosList.length);
        } else if (e.key === 'ArrowLeft') {
          setActiveIndex((prev) => (prev - 1 + photosList.length) % photosList.length);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, isManagerOpen, editingLightboxCaption, photosList.length]);

  const activePhoto = activeIndex !== null ? photosList[activeIndex] : null;
  const marqueeDurationSeconds = Math.max(36, Math.round(photosList.length * 4.3));

  const handleSaveLightboxCaption = async () => {
    if (!activePhoto || !captionDraft.trim()) {
      showToast?.('Nội dung chú thích phía dưới ảnh không được để trống.', 'error');
      return;
    }
    setSavingCaption(true);
    try {
      await api.updateUnitActivity(activePhoto.id, { caption: captionDraft.trim() });
      setEditingLightboxCaption(false);
      showToast?.('Đã cập nhật nội dung tuyên truyền phía dưới ảnh!', 'success');
      await onContentChanged?.();
    } catch (err) {
      showToast?.(err?.message || 'Không lưu được chú thích ảnh.', 'error');
    } finally {
      setSavingCaption(false);
    }
  };

  const renderPhotoGroup = (groupKey) => (
    <div
      key={groupKey}
      className="flex items-stretch gap-3.5 pr-3.5 flex-shrink-0"
      aria-hidden={groupKey === 'clone' ? 'true' : undefined}
    >
      {photosList.map((photo, idx) => (
        <button
          key={`${groupKey}-${photo.id}`}
          type="button"
          onClick={() => setActiveIndex(idx)}
          className="group relative w-56 sm:w-64 md:w-72 aspect-[4/3] rounded-xl overflow-hidden border border-amber-300/70 bg-slate-900 shadow-sm hover:shadow-md hover:border-flag-gold transition-all duration-200 flex-shrink-0 cursor-pointer text-left"
          title={`Xem phóng to: ${photo.caption}`}
        >
          <img
            src={photo.src}
            alt={photo.caption}
            loading="lazy"
            decoding="async"
            className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-90 group-hover:opacity-100 transition-opacity" />
          <span className="absolute top-2 right-2 p-1.5 rounded-full bg-black/45 text-white opacity-0 group-hover:opacity-100 transition-opacity">
            <ZoomIn className="w-3.5 h-3.5" />
          </span>
          <p className="absolute bottom-2 left-2.5 right-2.5 text-[11px] font-semibold text-white leading-snug line-clamp-2 drop-shadow">
            {photo.caption}
          </p>
        </button>
      ))}
    </div>
  );

  return (
    <section
      aria-label="Hình ảnh hoạt động của đơn vị"
      className="w-full mt-8 border-t border-amber-200/80 bg-gradient-to-b from-[#FAF4E8] via-[#F6EEDC] to-[#FAF6EE] py-5"
    >
      <div className="max-w-5xl mx-auto px-4 mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg red-gradient text-flag-yellow shadow-xs">
            <Camera className="w-3.5 h-3.5" />
          </span>
          <div>
            <h2 className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-flag-dark">
              Hình ảnh hoạt động tiêu biểu của đơn vị
            </h2>
            <p className="text-[11px] text-slate-500">
              {photosList.length} khoảnh khắc huấn luyện, sinh hoạt và công tác • Di chuột để tạm dừng hoặc bấm vào ảnh để phóng to
            </p>
          </div>
        </div>

        {/* Nút quản lý & chỉnh sửa chỉ hiển thị cho tài khoản Admin */}
        {isAdmin && (
          <button
            type="button"
            onClick={() => setIsManagerOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-white hover:bg-red-50 text-flag-dark border border-amber-300 hover:border-flag-red text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5 text-flag-red" />
            <span>Thêm / Sửa ảnh (Admin)</span>
          </button>
        )}
      </div>

      {/* Băng truyền chạy liên tục không gián đoạn */}
      <div className="unit-marquee-viewport py-1">
        {/* Hiệu ứng mờ mềm hai bên mép băng truyền */}
        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 sm:w-20 bg-gradient-to-r from-[#F6EEDC] to-transparent z-10" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-10 sm:w-20 bg-gradient-to-l from-[#F6EEDC] to-transparent z-10" />

        <div
          className="unit-marquee-track"
          style={{ animationDuration: `${marqueeDurationSeconds}s` }}
        >
          {renderPhotoGroup('primary')}
          {renderPhotoGroup('clone')}
        </div>
      </div>

      {/* Modal phóng to ảnh khi người dùng bấm vào */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setActiveIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-slate-950 rounded-2xl overflow-hidden border border-flag-gold/50 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveIndex(null)}
              className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/60 hover:bg-black/85 text-white transition cursor-pointer"
              aria-label="Đóng ảnh"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + photosList.length) % photosList.length)
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white transition cursor-pointer"
              aria-label="Ảnh trước"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % photosList.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-black/55 hover:bg-black/80 text-white transition cursor-pointer"
              aria-label="Ảnh tiếp theo"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="bg-black flex items-center justify-center max-h-[72vh]">
              <img
                src={activePhoto.src}
                alt={activePhoto.caption}
                className="max-h-[72vh] w-auto max-w-full object-contain"
              />
            </div>

            <div className="px-4 py-3 bg-slate-900/95 border-t border-white/10 space-y-2 text-xs text-slate-200">
              {isAdmin && editingLightboxCaption ? (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={captionDraft}
                    onChange={(e) => setCaptionDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveLightboxCaption();
                      if (e.key === 'Escape') setEditingLightboxCaption(false);
                    }}
                    autoFocus
                    placeholder="Nhập nội dung tuyên truyền phía dưới ảnh..."
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-800 border border-amber-400/60 text-white text-xs sm:text-sm outline-none focus:border-flag-yellow"
                  />
                  <div className="flex items-center gap-1.5 justify-end">
                    <button
                      type="button"
                      onClick={() => setEditingLightboxCaption(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 font-bold cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      disabled={savingCaption}
                      onClick={handleSaveLightboxCaption}
                      className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      {savingCaption ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Lưu nội dung
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-white text-xs sm:text-sm">
                    {activePhoto.caption}
                  </p>
                  <div className="flex items-center gap-2">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setCaptionDraft(activePhoto.caption || '');
                          setEditingLightboxCaption(true);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 text-flag-yellow border border-flag-yellow/40 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                      >
                        <Pencil className="w-3 h-3" /> Sửa nội dung
                      </button>
                    )}
                    <span className="text-[11px] font-bold text-flag-yellow tabular-nums">
                      {activeIndex + 1} / {photosList.length}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Quản lý ảnh hoạt động dành riêng cho Admin */}
      {isAdmin && isManagerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-fade-in"
          onClick={() => setIsManagerOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] bg-[#FAF6EE] rounded-2xl border border-amber-300 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="army-gradient text-white px-5 py-3.5 flex items-center justify-between gap-2 border-b border-army-light/40">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-flag-yellow" />
                <h3 className="font-bold text-sm sm:text-base">
                  Quản lý Hình ảnh & Nội dung Tuyên truyền Hoạt động Đơn vị
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsManagerOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white transition cursor-pointer"
                aria-label="Đóng cửa sổ quản lý"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto flex-1">
              <AdminUnitActivitiesManager
                activities={photosList}
                onContentChanged={onContentChanged}
                showToast={showToast}
                compact
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
