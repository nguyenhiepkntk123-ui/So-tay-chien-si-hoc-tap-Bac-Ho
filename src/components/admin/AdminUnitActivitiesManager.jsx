import { useState, useRef } from 'react';
import {
  Camera,
  Upload,
  Link2,
  PlusCircle,
  Pencil,
  Trash2,
  Save,
  X,
  ArrowUp,
  ArrowDown,
  Loader2,
  ImagePlus,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { api } from '../../services/api';

function optimizeImageFileToDataUrl(file, maxDim = 1600) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Không đọc được tệp ảnh từ máy tính.'));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || '');
      // Skip re-encoding GIFs so animations stay intact
      if (file.type === 'image/gif') {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (w <= maxDim && h <= maxDim && file.size <= 1.8 * 1024 * 1024) {
          resolve(rawDataUrl);
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(w, h));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, 0.88));
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function AdminUnitActivitiesManager({
  activities = [],
  onReloadDashboard,
  onContentChanged,
  showToast,
  compact = false,
}) {
  // Add new photo form
  const [sourceMode, setSourceMode] = useState('upload'); // 'upload' | 'url'
  const [newCaption, setNewCaption] = useState('');
  const [newImageBase64, setNewImageBase64] = useState('');
  const [newFileName, setNewFileName] = useState('');
  const [newImageUrl, setNewImageUrl] = useState('');
  const [adding, setAdding] = useState(false);
  const addFileInputRef = useRef(null);

  // Inline edit state for an existing photo
  const [editingId, setEditingId] = useState(null);
  const [editCaption, setEditCaption] = useState('');
  const [editImageBase64, setEditImageBase64] = useState('');
  const [editFileName, setEditFileName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const syncAll = async () => {
    if (onReloadDashboard) await onReloadDashboard();
    if (onContentChanged) await onContentChanged();
  };

  const handleSelectAddFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp hình ảnh (.jpg, .png, .webp).', 'error');
      return;
    }
    try {
      const optimized = await optimizeImageFileToDataUrl(file);
      setNewImageBase64(optimized);
      setNewFileName(file.name);
      if (!newCaption.trim()) {
        const cleanName = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        if (cleanName && !/^(img|dsc|z\d+|media|photo)/i.test(cleanName)) {
          setNewCaption(cleanName);
        }
      }
    } catch (err) {
      showToast(err?.message || 'Không đọc được tệp ảnh.', 'error');
    }
  };

  const handleAddActivity = async (e) => {
    e.preventDefault();
    if (!newCaption.trim()) {
      showToast('Vui lòng nhập nội dung chú thích phía dưới ảnh.', 'error');
      return;
    }
    if (sourceMode === 'upload' && !newImageBase64) {
      showToast('Vui lòng chọn 1 hình ảnh từ máy tính để tải lên.', 'error');
      return;
    }
    if (sourceMode === 'url' && !newImageUrl.trim()) {
      showToast('Vui lòng dán đường dẫn hình ảnh (https://...).', 'error');
      return;
    }

    setAdding(true);
    try {
      await api.addUnitActivity({
        caption: newCaption.trim(),
        imageBase64: sourceMode === 'upload' ? newImageBase64 : undefined,
        fileName: sourceMode === 'upload' ? newFileName : undefined,
        imageUrl: sourceMode === 'url' ? newImageUrl.trim() : undefined,
      });
      setNewCaption('');
      setNewImageBase64('');
      setNewFileName('');
      setNewImageUrl('');
      if (addFileInputRef.current) addFileInputRef.current.value = '';
      showToast('Đã bổ sung ảnh hoạt động mới lên băng truyền cuối trang!', 'success');
      await syncAll();
    } catch (err) {
      showToast(err?.message || 'Không thể bổ sung hình ảnh hoạt động.', 'error');
    } finally {
      setAdding(false);
    }
  };

  const startEdit = (item) => {
    setEditingId(item.id);
    setEditCaption(item.caption || '');
    setEditImageBase64('');
    setEditFileName('');
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditCaption('');
    setEditImageBase64('');
    setEditFileName('');
  };

  const handleSelectReplaceFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp hình ảnh hợp lệ.', 'error');
      return;
    }
    try {
      const optimized = await optimizeImageFileToDataUrl(file);
      setEditImageBase64(optimized);
      setEditFileName(file.name);
    } catch (err) {
      showToast(err?.message || 'Không đọc được tệp ảnh thay thế.', 'error');
    }
  };

  const handleSaveEdit = async (activityId) => {
    if (!editCaption.trim()) {
      showToast('Nội dung chú thích phía dưới ảnh không được để trống.', 'error');
      return;
    }
    setSavingEdit(true);
    try {
      await api.updateUnitActivity(activityId, {
        caption: editCaption.trim(),
        imageBase64: editImageBase64 || undefined,
        fileName: editFileName || undefined,
      });
      cancelEdit();
      showToast('Đã cập nhật nội dung ảnh hoạt động trên băng truyền!', 'success');
      await syncAll();
    } catch (err) {
      showToast(err?.message || 'Không lưu được chỉnh sửa.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleMove = async (activityId, direction) => {
    setBusyId(activityId);
    try {
      await api.updateUnitActivity(activityId, { direction });
      await syncAll();
    } catch (err) {
      showToast(err?.message || 'Không đổi được vị trí ảnh.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm(`Xóa ảnh hoạt động "${item.caption}" khỏi băng truyền cuối trang?`)) {
      return;
    }
    setBusyId(item.id);
    try {
      await api.deleteUnitActivity(item.id);
      if (editingId === item.id) cancelEdit();
      showToast('Đã xóa ảnh khỏi băng truyền hoạt động đơn vị.', 'info');
      await syncAll();
    } catch (err) {
      showToast(err?.message || 'Không xóa được ảnh.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. FORM BỔ SUNG ẢNH HOẠT ĐỘNG MỚI */}
      <form
        onSubmit={handleAddActivity}
        className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 border-t-4 border-t-flag-red space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-flag-red bg-red-50 border border-red-200 px-2.5 py-0.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" /> Quyền Quản trị • Bổ sung Ảnh Tuyên truyền
            </span>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base mt-1 flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-flag-red" />
              Thêm ảnh hoạt động mới vào băng truyền cuối trang
            </h3>
          </div>

          <div className="flex items-center gap-1 bg-amber-50 p-1 rounded-xl border border-amber-200">
            <button
              type="button"
              onClick={() => setSourceMode('upload')}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                sourceMode === 'upload'
                  ? 'bg-flag-red text-white shadow-xs'
                  : 'text-slate-600 hover:text-flag-dark'
              }`}
            >
              <Upload className="w-3.5 h-3.5" /> Tải ảnh từ máy
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('url')}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition ${
                sourceMode === 'url'
                  ? 'bg-flag-red text-white shadow-xs'
                  : 'text-slate-600 hover:text-flag-dark'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" /> Dán link ảnh
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Cột chọn/xem trước ảnh */}
          <div className="md:col-span-5 space-y-2">
            {sourceMode === 'upload' ? (
              <label className="block w-full rounded-xl border-2 border-dashed border-amber-300 hover:border-flag-red bg-amber-50/40 hover:bg-red-50/30 p-3 text-center cursor-pointer transition">
                <input
                  ref={addFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleSelectAddFile}
                  className="hidden"
                />
                {newImageBase64 ? (
                  <div className="space-y-1.5">
                    <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-amber-200 bg-slate-900">
                      <img
                        src={newImageBase64}
                        alt="Xem trước ảnh mới"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <p className="text-[11px] font-semibold text-emerald-700 truncate">
                      ✓ Đã chọn: {newFileName} (bấm để đổi ảnh khác)
                    </p>
                  </div>
                ) : (
                  <div className="py-5 flex flex-col items-center gap-1.5 text-slate-600">
                    <Upload className="w-6 h-6 text-flag-red" />
                    <span className="text-xs font-bold text-flag-dark">
                      Bấm để chọn ảnh từ máy tính
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Hỗ trợ JPG, PNG, WEBP (tự tối ưu dung lượng)
                    </span>
                  </div>
                )}
              </label>
            ) : (
              <div className="space-y-2">
                <input
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://.../anh-hoat-dong.jpg"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs outline-none focus:border-flag-red"
                />
                {newImageUrl.trim() && (
                  <div className="aspect-[4/3] w-full rounded-lg overflow-hidden border border-amber-200 bg-slate-900">
                    <img
                      src={newImageUrl.trim()}
                      alt="Xem trước từ link"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cột nhập nội dung chú thích phía dưới ảnh */}
          <div className="md:col-span-7 space-y-3">
            <div>
              <label className="text-xs font-bold text-slate-700 block mb-1">
                Nội dung tuyên truyền hiển thị phía dưới ảnh *
              </label>
              <textarea
                rows={3}
                required
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder='VD: "Lễ phát động phong trào thi đua Quyết thắng tại đơn vị..."'
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm outline-none focus:border-flag-red leading-relaxed"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Nội dung này sẽ hiện trực tiếp trên dải ảnh băng truyền ở cuối trang và trong khung phóng to.
              </p>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={adding}
                className="px-5 py-2.5 rounded-xl red-gradient text-white text-xs font-bold inline-flex items-center gap-2 shadow cursor-pointer disabled:opacity-60"
              >
                {adding ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlusCircle className="w-4 h-4" />
                )}
                Bổ sung ảnh lên băng truyền
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* 2. DANH SÁCH ẢNH HIỆN CÓ — CHỈNH SỬA NỘI DUNG PHÍA DƯỚI ẢNH / ĐỔI THỨ TỰ / XÓA */}
      <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
            <Camera className="w-4 h-4 text-flag-red" />
            Danh sách ảnh hoạt động đang chạy trên băng truyền ({activities.length} ảnh)
          </h4>
          <span className="text-[11px] text-slate-500">
            Bấm <strong>Sửa nội dung</strong> để cập nhật dòng chữ tuyên truyền phía dưới từng ảnh
          </span>
        </div>

        <div
          className={`space-y-2.5 ${
            compact ? 'max-h-[420px]' : 'max-h-[560px]'
          } overflow-y-auto pr-1`}
        >
          {activities.map((item, idx) => {
            const isEditing = editingId === item.id;
            const isBusy = busyId === item.id;

            return (
              <div
                key={item.id}
                className={`p-3 rounded-xl border transition ${
                  isEditing
                    ? 'bg-amber-50/70 border-flag-red/60 shadow-xs'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start gap-3">
                  {/* Hình thu nhỏ */}
                  <div className="relative w-full sm:w-36 aspect-[4/3] rounded-lg overflow-hidden border border-amber-200 bg-slate-900 flex-shrink-0">
                    <img
                      src={isEditing && editImageBase64 ? editImageBase64 : item.src}
                      alt={item.caption}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-flag-yellow text-[10px] font-extrabold tabular-nums">
                      #{idx + 1}
                    </span>
                  </div>

                  {/* Nội dung hoặc khung chỉnh sửa */}
                  <div className="flex-1 min-w-0 w-full space-y-2">
                    {isEditing ? (
                      <>
                        <div>
                          <label className="text-[11px] font-bold text-flag-dark block mb-1">
                            Chỉnh sửa nội dung phía dưới ảnh:
                          </label>
                          <textarea
                            rows={2}
                            value={editCaption}
                            onChange={(e) => setEditCaption(e.target.value)}
                            className="w-full px-3 py-2 rounded-lg border border-amber-300 bg-white text-xs sm:text-sm outline-none focus:border-flag-red"
                          />
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer">
                            <Upload className="w-3.5 h-3.5 text-flag-red" />
                            <span>
                              {editFileName
                                ? `Ảnh thay thế: ${editFileName}`
                                : 'Thay ảnh mới (không bắt buộc)'}
                            </span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp,image/gif"
                              onChange={handleSelectReplaceFile}
                              className="hidden"
                            />
                          </label>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={cancelEdit}
                              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" /> Hủy
                            </button>
                            <button
                              type="button"
                              disabled={savingEdit}
                              onClick={() => handleSaveEdit(item.id)}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              {savingEdit ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Save className="w-3.5 h-3.5" />
                              )}
                              Lưu thay đổi
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.isCustom ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Ảnh Quản trị bổ sung
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                              Ảnh hoạt động đơn vị
                            </span>
                          )}
                          {item.updatedBy && (
                            <span className="text-[10px] text-slate-400">
                              Đã sửa bởi {item.updatedBy}
                            </span>
                          )}
                        </div>

                        <p className="text-xs sm:text-[13px] font-semibold text-slate-800 leading-relaxed">
                          {item.caption}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                          >
                            <Pencil className="w-3 h-3" /> Sửa nội dung / ảnh
                          </button>
                          <button
                            type="button"
                            disabled={idx === 0 || isBusy}
                            onClick={() => handleMove(item.id, 'up')}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-slate-600 disabled:opacity-35 cursor-pointer"
                            title="Đưa lên trước"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activities.length - 1 || isBusy}
                            onClick={() => handleMove(item.id, 'down')}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-slate-600 disabled:opacity-35 cursor-pointer"
                            title="Đưa xuống sau"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={activities.length <= 1 || isBusy}
                            onClick={() => handleDelete(item)}
                            className="p-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 disabled:opacity-35 cursor-pointer ml-auto"
                            title="Xóa ảnh khỏi băng truyền"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
