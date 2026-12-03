import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Bot,
  Send,
  Settings,
  Sparkles,
  Volume2,
  Trash2,
  KeyRound,
  Wifi,
  WifiOff,
  Globe,
  User,
  BookMarked,
  Layers,
  FolderOpen,
  Link2,
  Upload,
  PlusCircle,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  CheckCircle2,
  FileText,
  Check,
  X,
  Loader2,
  Wand2,
  Edit3,
  Save,
} from 'lucide-react';
import { api } from '../../services/api';

const QUICK_PROMPTS = [
  'Bác Hồ sinh năm bao nhiêu và quê ở đâu?',
  'Bác Hồ ra đi tìm đường cứu nước ngày nào?',
  'Ý nghĩa của 4 đức tính Cần, Kiệm, Liêm, Chính?',
  'Bài học từ câu chuyện Nước nóng và nước nguội?',
  'Ngày thành lập Quân đội nhân dân Việt Nam là ngày nào?',
  'Lời Bác khen tặng Quân đội ta năm 1964?',
];

const INITIAL_MESSAGES = [
  {
    id: 'welcome',
    role: 'assistant',
    source: 'notebook-rag',
    title: 'Trợ Lý AI — Sổ Tay Chiến Sĩ Học Tập Bác Hồ',
    text: 'Chào đồng chí! Xin mời đồng chí đặt câu hỏi của mình hoặc chọn câu hỏi phía phần gợi ý',
    citations: [],
  },
];

export function AiAssistantTab({ state, isAdmin, onSaveApiKey, speech, showToast }) {
  const [subTab, setSubTab] = useState('chat'); // 'chat' | 'flashcards' | ('sources' for admin only)
  const [sources, setSources] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [loadingOverview, setLoadingOverview] = useState(true);

  // Chat state
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [expandedCitationKey, setExpandedCitationKey] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState(state.geminiApiKey || '');
  const endRef = useRef(null);

  // Flashcards state
  const [cardFilter, setCardFilter] = useState('Tất cả');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState([]);
  const [shuffledOrder, setShuffledOrder] = useState(null);
  const [genSourceId, setGenSourceId] = useState('');
  const [generatingCards, setGeneratingCards] = useState(false);
  const [showAddCardForm, setShowAddCardForm] = useState(false);
  const [newCard, setNewCard] = useState({
    front: '',
    back: '',
    category: 'Thẻ ghi nhớ',
    sourceTitle: 'Quản lý điều hành biên soạn',
  });

  // Admin Sources add & edit state
  const [gdocsUrl, setGdocsUrl] = useState('');
  const [importingSource, setImportingSource] = useState(false);
  const [savingSource, setSavingSource] = useState(false);
  const [autoGenCardsOnSave, setAutoGenCardsOnSave] = useState(true);
  const [sourceDraft, setSourceDraft] = useState({
    title: '',
    category: 'Tài liệu đơn vị',
    content: '',
    sourceType: 'manual',
    sourceUrl: '',
    sourceFileName: '',
  });
  const [editingSourceId, setEditingSourceId] = useState(null);
  const [editForm, setEditForm] = useState({ title: '', category: '', content: '' });
  const [updatingSource, setUpdatingSource] = useState(false);

  // Prevent non-admin from ever viewing sources tab
  useEffect(() => {
    if (!isAdmin && subTab === 'sources') {
      setSubTab('chat');
    }
  }, [isAdmin, subTab]);

  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const data = await api.getNotebookOverview();
      setSources(isAdmin ? data.sources || [] : []);
      setFlashcards(data.flashcards || []);
      if (isAdmin && !genSourceId && (data.sources || []).length > 0) {
        const firstGen = data.sources.find((s) => s.sourceType !== 'system');
        if (firstGen) setGenSourceId(firstGen.id);
      }
    } catch (err) {
      showToast?.(err?.message || 'Không tải được dữ liệu Trợ Lý AI.', 'error');
    } finally {
      setLoadingOverview(false);
    }
  }, [isAdmin, genSourceId, showToast]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (subTab === 'chat') {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isAsking, subTab]);

  const isOnlineGemini = Boolean(state.geminiApiKey && state.geminiApiKey.trim());
  const activeSourcesCount = useMemo(
    () => sources.filter((s) => s.enabled).length,
    [sources]
  );

  // ==================== CHAT HANDLERS ====================
  const handleSend = async (customText) => {
    const question = (customText ?? input).trim();
    if (!question || isAsking) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: question,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsAsking(true);

    try {
      const clientOffline =
        typeof navigator !== 'undefined' && navigator.onLine === false;

      const reply = await api.askNotebookAi({
        question,
        history: nextHistory.slice(-6),
        enabledSourceIds: isAdmin
          ? sources.filter((s) => s.enabled).map((s) => s.id)
          : null,
        apiKey: state.geminiApiKey || '',
        clientOffline,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          source: reply.source,
          model: reply.model,
          requiresInternet: Boolean(reply.requiresInternet),
          savedToLocalSource: Boolean(reply.savedToLocalSource),
          title: reply.title,
          text: reply.text,
          citations: isAdmin ? reply.citations || [] : [],
        },
      ]);

      // Refresh Admin's sources list right away if a new Internet source file was auto-saved
      if (isAdmin && reply.savedToLocalSource) {
        loadOverview();
      }
    } catch (err) {
      const offline =
        (typeof navigator !== 'undefined' && navigator.onLine === false) ||
        String(err?.message || '').toLowerCase().includes('failed to fetch');

      setMessages((prev) => [
        ...prev,
        {
          id: `a-err-${Date.now()}`,
          role: 'assistant',
          source: offline ? 'offline-required' : 'error',
          requiresInternet: offline,
          title: offline ? 'Vui lòng kết nối Internet' : 'Lỗi kết nối Trợ Lý AI',
          text: offline
            ? 'Vui lòng kết nối Internet'
            : err?.message || 'Không thể tra cứu lúc này. Vui lòng thử lại.',
          citations: [],
        },
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  // ==================== FLASHCARDS HANDLERS ====================
  const cardCategories = useMemo(() => {
    const cats = Array.from(new Set(flashcards.map((c) => c.category).filter(Boolean)));
    return ['Tất cả', ...cats];
  }, [flashcards]);

  const displayedCards = useMemo(() => {
    const base =
      cardFilter === 'Tất cả'
        ? flashcards
        : flashcards.filter((c) => c.category === cardFilter);
    if (!shuffledOrder) return base;
    const map = new Map(base.map((c) => [c.id, c]));
    const ordered = shuffledOrder.map((id) => map.get(id)).filter(Boolean);
    const missing = base.filter((c) => !shuffledOrder.includes(c.id));
    return [...ordered, ...missing];
  }, [flashcards, cardFilter, shuffledOrder]);

  const safeCardIdx = Math.min(cardIndex, Math.max(0, displayedCards.length - 1));
  const activeCard = displayedCards[safeCardIdx] || null;

  const handleShuffleCards = () => {
    const ids = displayedCards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledOrder(ids);
    setCardIndex(0);
    setIsFlipped(false);
  };

  const handleGenerateCards = async () => {
    if (!isAdmin || !genSourceId) return;
    setGeneratingCards(true);
    try {
      const res = await api.generateFlashcardsForSource(genSourceId, 4);
      const count = res.cards?.length || 0;
      showToast?.(
        count > 0
          ? `Đã tự động tạo thêm ${count} Flashcards từ nguồn đã chọn!`
          : 'Các Flashcard từ nguồn này đã tồn tại sẵn trong bộ thẻ.',
        count > 0 ? 'success' : 'info'
      );
      await loadOverview();
      setCardFilter('Tất cả');
      setCardIndex(0);
      setIsFlipped(false);
    } catch (err) {
      showToast?.(err?.message || 'Không thể sinh Flashcard.', 'error');
    } finally {
      setGeneratingCards(false);
    }
  };

  const handleAddManualCard = async (e) => {
    e.preventDefault();
    if (!isAdmin || !newCard.front.trim() || !newCard.back.trim()) return;
    try {
      await api.addFlashcard(newCard);
      showToast?.('Đã thêm Flashcard mới vào bộ thẻ học tập!', 'success');
      setNewCard({
        front: '',
        back: '',
        category: 'Thẻ ghi nhớ',
        sourceTitle: 'Quản lý điều hành biên soạn',
      });
      setShowAddCardForm(false);
      await loadOverview();
      setCardIndex(0);
      setIsFlipped(false);
    } catch (err) {
      showToast?.(err?.message || 'Không thể thêm thẻ.', 'error');
    }
  };

  const handleDeleteCard = async (cardId) => {
    if (!isAdmin) return;
    try {
      await api.deleteFlashcard(cardId);
      showToast?.('Đã xóa Flashcard.', 'info');
      await loadOverview();
      setIsFlipped(false);
    } catch (err) {
      showToast?.(err?.message || 'Không xóa được thẻ.', 'error');
    }
  };

  // ==================== ADMIN SOURCES HANDLERS ====================
  const handleImportGoogleDocSource = async (e) => {
    e.preventDefault();
    if (!isAdmin || !gdocsUrl.trim()) return;
    setImportingSource(true);
    try {
      const res = await api.importNotebookGoogleDoc(gdocsUrl.trim());
      setSourceDraft(res.source);
      showToast?.('Đã tải xong tài liệu từ Google Docs! Kiểm tra lại rồi nhấn Lưu.', 'success');
    } catch (err) {
      showToast?.(err?.message || 'Không đọc được link Google Docs.', 'error');
    } finally {
      setImportingSource(false);
    }
  };

  const handleUploadSourceFile = async (e) => {
    if (!isAdmin) return;
    const file = e.target.files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.docx') && !lower.endsWith('.txt') && !lower.endsWith('.md')) {
      showToast?.('Hỗ trợ các tệp .docx, .txt hoặc .md.', 'error');
      return;
    }
    setImportingSource(true);
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Không đọc được tệp.'));
        reader.readAsDataURL(file);
      });
      const res = await api.importNotebookFile(base64, file.name);
      setSourceDraft(res.source);
      showToast?.(`Đã trích xuất nội dung từ "${file.name}"!`, 'success');
    } catch (err) {
      showToast?.(err?.message || 'Lỗi đọc tệp tài liệu.', 'error');
    } finally {
      setImportingSource(false);
      e.target.value = '';
    }
  };

  const handleSaveSource = async (e) => {
    e.preventDefault();
    if (!isAdmin || !sourceDraft.title.trim() || !sourceDraft.content.trim()) return;
    setSavingSource(true);
    try {
      const res = await api.saveNotebookSource(sourceDraft, autoGenCardsOnSave);
      showToast?.(
        `Đã nạp tài liệu "${res.source.title}" cho AI đọc${
          res.createdCards?.length
            ? ` và tự động tạo ${res.createdCards.length} Flashcards!`
            : '!'
        }`,
        'success'
      );
      setSourceDraft({
        title: '',
        category: 'Tài liệu đơn vị',
        content: '',
        sourceType: 'manual',
        sourceUrl: '',
        sourceFileName: '',
      });
      setGdocsUrl('');
      await loadOverview();
    } catch (err) {
      showToast?.(err?.message || 'Không lưu được tài liệu nguồn.', 'error');
    } finally {
      setSavingSource(false);
    }
  };

  const handleStartEditSource = (src) => {
    setEditingSourceId(src.id);
    setEditForm({
      title: src.title || '',
      category: src.category || 'Tài liệu đơn vị',
      content: src.content || '',
    });
  };

  const handleUpdateSource = async (e) => {
    e.preventDefault();
    if (!isAdmin || !editingSourceId) return;
    if (!editForm.title.trim() || !editForm.content.trim()) {
      showToast?.('Tiêu đề và nội dung nguồn không được để trống.', 'error');
      return;
    }
    setUpdatingSource(true);
    try {
      await api.updateNotebookSource(editingSourceId, editForm);
      showToast?.('Đã cập nhật nội dung tài liệu nguồn thành công!', 'success');
      setEditingSourceId(null);
      await loadOverview();
    } catch (err) {
      showToast?.(err?.message || 'Không thể sửa tài liệu nguồn.', 'error');
    } finally {
      setUpdatingSource(false);
    }
  };

  const handleToggleSourcePersistent = async (src) => {
    if (!isAdmin) return;
    const nextEnabled = !src.enabled;
    // Optimistic update
    setSources((prev) =>
      prev.map((item) => (item.id === src.id ? { ...item, enabled: nextEnabled } : item))
    );
    try {
      await api.toggleNotebookSource(src.id, nextEnabled);
      showToast?.(
        nextEnabled
          ? `Đã BẬT nguồn "${src.title}" cho toàn hệ thống AI.`
          : `Đã TẮT nguồn "${src.title}" khỏi phạm vi trả lời của AI.`,
        'info'
      );
    } catch (err) {
      showToast?.(err?.message || 'Không thể thay đổi trạng thái nguồn.', 'error');
      await loadOverview();
    }
  };

  const handleDeleteSource = async (sourceId) => {
    if (!isAdmin) return;
    try {
      await api.deleteNotebookSource(sourceId);
      if (editingSourceId === sourceId) setEditingSourceId(null);
      showToast?.('Đã xóa tài liệu nguồn.', 'info');
      await loadOverview();
    } catch (err) {
      showToast?.(err?.message || 'Không xóa được tài liệu nguồn.', 'error');
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Thanh tiêu đề Trợ Lý AI */}
      <div className="ceremonial-card rounded-2xl p-4 border border-amber-200/90 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl red-gradient text-flag-yellow flex items-center justify-center shadow flex-shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-sm sm:text-base text-flag-dark flex items-center gap-1.5">
                Trợ Lý AI — Sổ Tay Chiến Sĩ Học Tập Bác Hồ
              </h2>
              <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                <BookMarked className="w-3.5 h-3.5 text-army-green flex-shrink-0" />
                {isAdmin
                  ? `Quản trị NotebookLM • Đang bật ${activeSourcesCount}/${sources.length} nguồn • ${flashcards.length} Flashcards`
                  : `Hỏi đáp kiến thức học tập Bác Hồ & Ôn tập ${flashcards.length} thẻ Flashcards`}
                {isAdmin && isOnlineGemini && (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold ml-1">
                    <Wifi className="w-3 h-3" /> + Gemini AI
                  </span>
                )}
              </p>
            </div>
          </div>

          {isAdmin && (
            <button
              onClick={() => {
                setApiKeyDraft(state.geminiApiKey || '');
                setShowSettings((v) => !v);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1 cursor-pointer ${
                showSettings
                  ? 'bg-flag-red text-white border-flag-red'
                  : 'bg-amber-50 text-flag-dark border-amber-200 hover:bg-amber-100'
              }`}
            >
              <Settings className="w-3.5 h-3.5" /> Cài đặt Gemini
            </button>
          )}
        </div>

        {/* Ngăn cấu hình Gemini API Key (Chỉ Admin) */}
        {isAdmin && showSettings && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveApiKey(apiKeyDraft);
              setShowSettings(false);
            }}
            className="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 space-y-2 animate-fade-in"
          >
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-flag-dark flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-flag-red" />
                Kết nối thêm Google Gemini API (tùy chọn nâng cao)
              </label>
              <button
                type="button"
                onClick={() => setShowSettings(false)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-600 leading-relaxed">
              Không cần API Key, Trợ Lý AI vẫn tự động tra cứu từ toàn bộ Kho Nguồn đã bật. Nhập thêm Gemini API Key nếu muốn AI tổng hợp diễn đạt chuyên sâu hơn.
            </p>
            <div className="flex gap-2">
              <input
                type="password"
                value={apiKeyDraft}
                onChange={(e) => setApiKeyDraft(e.target.value)}
                placeholder="AIzaSy..."
                className="flex-1 px-3 py-2 text-xs bg-white rounded-lg border border-amber-300 focus:outline-none focus:border-flag-red"
              />
              <button
                type="submit"
                className="px-3.5 py-2 red-gradient text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Lưu
              </button>
            </div>
          </form>
        )}

        {/* Thanh Sub-tabs: Admin thấy 3 mục (gồm Kho Nguồn), Người dùng chỉ thấy 2 mục */}
        <div
          className={`grid gap-1.5 bg-amber-50/80 p-1 rounded-xl border border-amber-200/70 ${
            isAdmin ? 'grid-cols-3' : 'grid-cols-2'
          }`}
        >
          <button
            onClick={() => {
              speech.stop();
              setSubTab('chat');
            }}
            className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              subTab === 'chat'
                ? 'bg-white text-flag-red shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bot className="w-3.5 h-3.5" /> Hỏi Đáp AI
          </button>
          <button
            onClick={() => {
              speech.stop();
              setSubTab('flashcards');
            }}
            className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
              subTab === 'flashcards'
                ? 'bg-white text-flag-red shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Layers className="w-3.5 h-3.5" /> Flashcards ({flashcards.length})
          </button>
          {isAdmin && (
            <button
              onClick={() => {
                speech.stop();
                setSubTab('sources');
              }}
              className={`py-2 px-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                subTab === 'sources'
                  ? 'bg-white text-army-green shadow-xs'
                  : 'text-army-olive/80 hover:text-army-olive'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" /> Kho Nguồn ({sources.length})
            </button>
          )}
        </div>
      </div>

      {/* ================= SUB-TAB 1: HỎI ĐÁP AI ================= */}
      {subTab === 'chat' && (
        <div className="ceremonial-card rounded-2xl border border-amber-200/80 flex flex-col h-[560px] overflow-hidden">
          <div className="px-4 py-2.5 bg-amber-50/50 border-b border-amber-100 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-semibold text-amber-900">
              {isAdmin
                ? `Admin Mode: AI đang trả lời dựa trên ${activeSourcesCount}/${sources.length} nguồn được bật`
                : 'Hỏi đáp học tập lời Bác, câu chuyện và nội dung huấn luyện chính trị'}
            </span>
            <button
              onClick={() => setMessages(INITIAL_MESSAGES)}
              className="text-slate-500 hover:text-flag-red inline-flex items-center gap-1 font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Xóa chat
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#FFFCF7]">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  {!isUser && (
                    <div className="w-7 h-7 rounded-full bg-red-100 text-flag-red flex-shrink-0 flex items-center justify-center font-bold text-[10px] border border-red-200 mt-0.5">
                      AI
                    </div>
                  )}

                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-xs ${
                      isUser
                        ? 'red-gradient text-white rounded-tr-sm'
                        : 'bg-white border border-amber-200/80 text-slate-800 rounded-tl-sm'
                    }`}
                  >
                    {msg.requiresInternet ? (
                      <div className="flex items-center gap-2 text-red-700 font-bold py-0.5">
                        <WifiOff className="w-4 h-4 flex-shrink-0" />
                        <span>Vui lòng kết nối Internet</span>
                      </div>
                    ) : (
                      <>
                        {msg.title && (
                          <p className="font-bold text-flag-dark mb-1 flex items-center gap-1 text-xs">
                            {msg.source === 'internet-auto-saved' ? (
                              <Globe className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5 text-flag-gold flex-shrink-0" />
                            )}{' '}
                            {msg.title}
                          </p>
                        )}
                        <p className="whitespace-pre-line break-words">{msg.text}</p>
                        {isAdmin && msg.savedToLocalSource && (
                          <p className="mt-2 text-[10px] font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-2 py-1">
                            ✓ Đã tự động lưu thành file nguồn mới trong Kho Nguồn để người dùng sau tra cứu không cần mạng.
                          </p>
                        )}
                      </>
                    )}

                    {/* Trích dẫn nguồn chỉ hiển thị cho Admin */}
                    {isAdmin &&
                      !isUser &&
                      Array.isArray(msg.citations) &&
                      msg.citations.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-amber-100 space-y-1.5">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Trích dẫn nguồn (chỉ hiển thị với Quản lý):
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.citations.map((cit) => {
                              const citKey = `${msg.id}-${cit.index}`;
                              const isOpen = expandedCitationKey === citKey;
                              return (
                                <button
                                  key={citKey}
                                  type="button"
                                  onClick={() =>
                                    setExpandedCitationKey(isOpen ? null : citKey)
                                  }
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                                    isOpen
                                      ? 'bg-flag-red text-white border-flag-red'
                                      : 'bg-amber-50 text-flag-dark border-amber-300 hover:bg-amber-100'
                                  }`}
                                >
                                  [{cit.index}] {cit.sourceTitle}
                                </button>
                              );
                            })}
                          </div>
                          {msg.citations.map((cit) => {
                            const citKey = `${msg.id}-${cit.index}`;
                            if (expandedCitationKey !== citKey) return null;
                            return (
                              <div
                                key={`exp-${citKey}`}
                                className="p-2.5 rounded-lg bg-amber-50/80 border border-amber-200 text-[11px] text-slate-700 animate-fade-in"
                              >
                                <p className="font-bold text-flag-dark mb-0.5">
                                  Nguồn {cit.index}: {cit.sourceTitle} ({cit.sourceType})
                                </p>
                                <p className="italic">“{cit.excerpt}”</p>
                              </div>
                            );
                          })}
                        </div>
                      )}

                    {!isUser && (
                      <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between gap-2 text-[10px] text-slate-400">
                        <span>Trợ Lý AI Sổ Tay Chiến Sĩ</span>
                        <button
                          onClick={() => {
                            const chatAudioId = `chat-${msg.id}`;
                            if (speech.status === 'playing' && speech.activeId === chatAudioId) {
                              speech.stop();
                            } else {
                              speech.speak(msg.text, chatAudioId);
                            }
                          }}
                          className="inline-flex items-center gap-1 text-slate-500 hover:text-flag-red font-medium cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />{' '}
                          {speech.status === 'playing' && speech.activeId === `chat-${msg.id}`
                            ? 'Dừng đọc'
                            : `Nghe đọc (${speech.selectedVoice.shortLabel})`}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isAsking && (
              <div className="flex gap-2.5 items-center">
                <div className="w-7 h-7 rounded-full bg-red-100 text-flag-red flex items-center justify-center font-bold text-[10px]">
                  AI
                </div>
                <div className="bg-white border border-amber-200 rounded-2xl rounded-tl-sm px-4 py-2.5 text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-flag-red" />
                  Đang tra cứu kiến thức...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="px-3 pt-2 pb-1.5 bg-white border-t border-amber-100 flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                onClick={() => handleSend(q)}
                disabled={isAsking}
                className="px-2.5 py-1 rounded-full bg-amber-50 hover:bg-amber-100 text-[11px] font-medium text-flag-dark border border-amber-200/80 whitespace-nowrap transition cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white border-t border-slate-100 flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi bất kỳ điều gì về Bác Hồ, câu chuyện hoặc bài học..."
              className="flex-1 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-flag-red/20 focus:border-flag-red"
            />
            <button
              type="submit"
              disabled={isAsking || !input.trim()}
              className="px-4 py-2.5 red-gradient text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow hover:opacity-95 disabled:opacity-50 transition cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" /> Gửi
            </button>
          </form>
        </div>
      )}

      {/* ================= SUB-TAB 2: STUDIO FLASHCARDS ================= */}
      {subTab === 'flashcards' && (
        <div className="space-y-4">
          {isAdmin && (
            <div className="ceremonial-card rounded-2xl p-4 border border-emerald-300/80 bg-emerald-50/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-army-olive flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4 text-army-green" />
                  Studio Tạo Flashcards (Chỉ dành cho Quản lý)
                </p>
                <button
                  type="button"
                  onClick={() => setShowAddCardForm((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-emerald-300 text-xs font-bold text-army-olive hover:bg-emerald-100 cursor-pointer flex items-center gap-1"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> Thêm thẻ thủ công
                </button>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={genSourceId}
                  onChange={(e) => setGenSourceId(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-white rounded-xl border border-emerald-300 focus:outline-none focus:border-army-green"
                >
                  {sources
                    .filter((s) => s.sourceType !== 'system')
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} ({s.category})
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  onClick={handleGenerateCards}
                  disabled={generatingCards || !genSourceId}
                  className="px-4 py-2 army-gradient text-flag-yellow font-bold text-xs rounded-xl shadow hover:opacity-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {generatingCards ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  Tự động tạo Flashcards từ nguồn này
                </button>
              </div>

              {showAddCardForm && (
                <form
                  onSubmit={handleAddManualCard}
                  className="p-3.5 rounded-xl bg-white border border-emerald-200 space-y-2.5 animate-fade-in"
                >
                  <input
                    type="text"
                    value={newCard.front}
                    onChange={(e) => setNewCard({ ...newCard, front: e.target.value })}
                    required
                    placeholder="Mặt trước (Câu hỏi / Khái niệm / Mốc lịch sử)..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-flag-red"
                  />
                  <textarea
                    rows={2}
                    value={newCard.back}
                    onChange={(e) => setNewCard({ ...newCard, back: e.target.value })}
                    required
                    placeholder="Mặt sau (Đáp án / Bài học / Nội dung cần ghi nhớ)..."
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-flag-red"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={newCard.category}
                      onChange={(e) => setNewCard({ ...newCard, category: e.target.value })}
                      placeholder="Chủ đề thẻ..."
                      className="px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                    <input
                      type="text"
                      value={newCard.sourceTitle}
                      onChange={(e) => setNewCard({ ...newCard, sourceTitle: e.target.value })}
                      placeholder="Tên tài liệu nguồn..."
                      className="px-3 py-1.5 text-xs rounded-lg border border-slate-200"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddCardForm(false)}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 red-gradient text-white text-xs font-bold rounded-lg cursor-pointer"
                    >
                      Lưu Flashcard
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {cardCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setCardFilter(cat);
                      setCardIndex(0);
                      setIsFlipped(false);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap border transition cursor-pointer ${
                      cardFilter === cat
                        ? 'bg-flag-red text-white border-flag-red'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-flag-gold'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
                Đã thuộc: {masteredIds.length}/{flashcards.length}
              </span>
            </div>

            {activeCard ? (
              <>
                <div
                  onClick={() => setIsFlipped((v) => !v)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setIsFlipped((v) => !v);
                    }
                  }}
                  className={`min-h-[240px] rounded-2xl p-6 sm:p-8 border-2 transition-all duration-300 cursor-pointer flex flex-col justify-between shadow-md select-none ${
                    isFlipped
                      ? 'bg-gradient-to-br from-emerald-50 to-amber-50 border-army-green'
                      : 'bg-gradient-to-br from-white to-amber-50/70 border-flag-gold'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isFlipped
                          ? 'bg-army-green text-flag-yellow'
                          : 'bg-red-50 text-flag-red border border-red-200'
                      }`}
                    >
                      {isFlipped ? 'Mặt sau • Đáp án & Kiến thức' : 'Mặt trước • Câu hỏi ôn tập'}
                    </span>
                    <span className="text-xs font-bold text-slate-500 tabular-nums">
                      Thẻ {safeCardIdx + 1}/{displayedCards.length}
                    </span>
                  </div>

                  <div className="my-5 text-center">
                    <p
                      className={`font-serif leading-relaxed ${
                        isFlipped
                          ? 'text-sm sm:text-base text-slate-800'
                          : 'text-base sm:text-lg font-bold text-slate-900'
                      }`}
                    >
                      {isFlipped ? activeCard.back : activeCard.front}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-amber-200/70 text-[11px] text-slate-500">
                    <span className="truncate">
                      {isAdmin ? `Nguồn: ${activeCard.sourceTitle}` : `Chủ đề: ${activeCard.category}`}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-flag-dark">
                      <RotateCw className="w-3.5 h-3.5" /> Nhấn vào thẻ để lật
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setCardIndex(
                          (safeCardIdx - 1 + displayedCards.length) % displayedCards.length
                        );
                        setIsFlipped(false);
                      }}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-flag-gold text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Trước
                    </button>
                    <button
                      onClick={() => setIsFlipped((v) => !v)}
                      className="px-4 py-2 rounded-xl red-gradient text-white text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5" /> Lật thẻ
                    </button>
                    <button
                      onClick={() => {
                        setCardIndex((safeCardIdx + 1) % displayedCards.length);
                        setIsFlipped(false);
                      }}
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-flag-gold text-xs font-bold text-slate-700 flex items-center gap-1 cursor-pointer"
                    >
                      Tiếp <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() =>
                        speech.speak(
                          isFlipped ? activeCard.back : activeCard.front,
                          `fc-${activeCard.id}-${isFlipped ? 'b' : 'f'}`
                        )
                      }
                      className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-300 text-flag-dark text-xs font-semibold hover:bg-amber-100 flex items-center gap-1 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5 text-flag-red" /> Nghe đọc
                    </button>

                    <button
                      onClick={handleShuffleCards}
                      className="p-2 rounded-xl bg-white border border-slate-200 text-slate-600 hover:text-flag-red cursor-pointer"
                      title="Trộn ngẫu nhiên thứ tự thẻ"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() =>
                        setMasteredIds((prev) =>
                          prev.includes(activeCard.id)
                            ? prev.filter((id) => id !== activeCard.id)
                            : [...prev, activeCard.id]
                        )
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-bold border flex items-center gap-1 transition cursor-pointer ${
                        masteredIds.includes(activeCard.id)
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-emerald-800 border-emerald-300 hover:bg-emerald-50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {masteredIds.includes(activeCard.id) ? 'Đã thuộc' : 'Đánh dấu thuộc'}
                    </button>

                    {isAdmin && (
                      <button
                        onClick={() => handleDeleteCard(activeCard.id)}
                        className="p-2 rounded-xl bg-white border border-red-200 text-red-500 hover:bg-red-50 cursor-pointer"
                        title="Xóa thẻ này"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <p className="text-center py-8 text-xs text-slate-500">
                Chưa có Flashcard nào trong chuyên mục này.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ================= SUB-TAB 3: KHO TÀI LIỆU NGUỒN (CHỈ ADMIN) ================= */}
      {isAdmin && subTab === 'sources' && (
        <div className="space-y-4">
          <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/90 space-y-4">
            <div>
              <h3 className="font-bold text-flag-dark text-sm sm:text-base flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-flag-red" /> Quản Lý Kho Tài Liệu Nguồn AI (Chỉ riêng Admin)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Chỉ tài khoản Quản lý mới xem, thêm, sửa, bật/tắt hoặc xóa nguồn dữ liệu cho Trợ Lý AI. Người dùng thường không thấy mục này.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <form
                onSubmit={handleImportGoogleDocSource}
                className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2"
              >
                <label className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                  <Link2 className="w-3.5 h-3.5" /> Nhập từ link Google Docs
                </label>
                <input
                  type="url"
                  value={gdocsUrl}
                  onChange={(e) => setGdocsUrl(e.target.value)}
                  placeholder="https://docs.google.com/document/d/..."
                  className="w-full px-3 py-1.5 text-xs bg-white rounded-lg border border-blue-200 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={importingSource || !gdocsUrl.trim()}
                  className="w-full py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  {importingSource ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Link2 className="w-3.5 h-3.5" />
                  )}
                  Tải tài liệu từ Google Docs
                </button>
              </form>

              <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 flex flex-col justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-flag-dark flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-flag-red" /> Tải lên tệp .docx / .txt / .md
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Trích xuất trực tiếp nội dung văn bản từ máy tính để đưa vào bộ nhớ AI.
                  </p>
                </div>
                <label className="w-full py-1.5 red-gradient text-white text-xs font-bold rounded-lg flex items-center justify-center gap-1.5 cursor-pointer hover:opacity-95">
                  <Upload className="w-3.5 h-3.5" /> Chọn tệp tài liệu nguồn
                  <input
                    type="file"
                    accept=".docx,.txt,.md"
                    onChange={handleUploadSourceFile}
                    disabled={importingSource}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <form onSubmit={handleSaveSource} className="space-y-2.5 pt-2 border-t border-amber-100">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={sourceDraft.title}
                  onChange={(e) => setSourceDraft({ ...sourceDraft, title: e.target.value })}
                  required
                  placeholder="Tiêu đề tài liệu nguồn mới *"
                  className="sm:col-span-2 px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                />
                <input
                  type="text"
                  value={sourceDraft.category}
                  onChange={(e) => setSourceDraft({ ...sourceDraft, category: e.target.value })}
                  placeholder="Chuyên mục..."
                  className="px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
                />
              </div>

              <textarea
                rows={4}
                value={sourceDraft.content}
                onChange={(e) => setSourceDraft({ ...sourceDraft, content: e.target.value })}
                required
                placeholder="Dán hoặc chỉnh sửa nội dung văn bản nguồn cho Trợ Lý AI đọc tại đây..."
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-flag-red"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoGenCardsOnSave}
                    onChange={(e) => setAutoGenCardsOnSave(e.target.checked)}
                    className="w-4 h-4 accent-flag-red rounded"
                  />
                  Tự động sinh bộ Flashcards từ tài liệu này ngay khi lưu
                </label>
                <button
                  type="submit"
                  disabled={savingSource}
                  className="px-5 py-2 red-gradient text-white text-xs font-bold rounded-xl shadow hover:opacity-95 flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {savingSource ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <PlusCircle className="w-3.5 h-3.5" />
                  )}
                  Thêm vào Kho Nguồn AI
                </button>
              </div>
            </form>
          </div>

          {/* Danh sách điều hành nguồn (Bật/Tắt toàn hệ thống + Sửa + Xóa) */}
          <div className="ceremonial-card rounded-2xl p-5 border border-amber-200/80 space-y-3">
            <div>
              <h3 className="font-bold text-slate-900 text-sm">
                Danh sách Nguồn Tri Thức Toàn Hệ Thống ({activeSourcesCount}/{sources.length} đang bật)
              </h3>
              <p className="text-[11px] text-slate-500">
                Tích chọn để bật/tắt nguồn cho toàn bộ chiến sĩ khi hỏi AI. Nhấn nút <strong>Sửa</strong> để cập nhật trực tiếp nội dung nguồn.
              </p>
            </div>

            {loadingOverview ? (
              <div className="py-8 text-center text-xs text-slate-500">Đang tải danh sách nguồn...</div>
            ) : (
              <div className="space-y-2.5">
                {sources.map((src) => {
                  const isEditing = editingSourceId === src.id;

                  return (
                    <div
                      key={src.id}
                      className={`p-3.5 rounded-xl border transition ${
                        src.enabled
                          ? 'bg-white border-amber-300 shadow-2xs'
                          : 'bg-slate-50/70 border-slate-200 opacity-75'
                      }`}
                    >
                      {isEditing ? (
                        <form onSubmit={handleUpdateSource} className="space-y-2.5 animate-fade-in">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-flag-red flex items-center gap-1">
                              <Edit3 className="w-3.5 h-3.5" /> Đang chỉnh sửa tài liệu nguồn
                            </span>
                            <button
                              type="button"
                              onClick={() => setEditingSourceId(null)}
                              className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                            <input
                              type="text"
                              value={editForm.title}
                              onChange={(e) =>
                                setEditForm({ ...editForm, title: e.target.value })
                              }
                              required
                              className="sm:col-span-2 px-3 py-2 text-xs rounded-lg border border-amber-300 focus:outline-none focus:border-flag-red"
                            />
                            <input
                              type="text"
                              value={editForm.category}
                              onChange={(e) =>
                                setEditForm({ ...editForm, category: e.target.value })
                              }
                              className="px-3 py-2 text-xs rounded-lg border border-amber-300 focus:outline-none focus:border-flag-red"
                            />
                          </div>
                          <textarea
                            rows={6}
                            value={editForm.content}
                            onChange={(e) =>
                              setEditForm({ ...editForm, content: e.target.value })
                            }
                            required
                            className="w-full px-3 py-2 text-xs rounded-lg border border-amber-300 focus:outline-none focus:border-flag-red"
                          />
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingSourceId(null)}
                              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="submit"
                              disabled={updatingSource}
                              className="px-4 py-1.5 red-gradient text-white text-xs font-bold rounded-lg flex items-center gap-1 cursor-pointer disabled:opacity-60"
                            >
                              {updatingSource ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Save className="w-3.5 h-3.5" />
                              )}
                              Lưu thay đổi
                            </button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex items-start justify-between gap-3">
                          <label className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={src.enabled}
                              onChange={() => handleToggleSourcePersistent(src)}
                              className="mt-1 w-4 h-4 accent-flag-red rounded cursor-pointer flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {src.sourceType === 'internet-auto' ? (
                                  <Globe className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5 text-flag-red flex-shrink-0" />
                                )}
                                <p className="font-bold text-xs sm:text-sm text-slate-900">
                                  {src.title}
                                </p>
                                <span
                                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                                    src.sourceType === 'internet-auto'
                                      ? 'bg-blue-50 text-blue-800 border-blue-200'
                                      : 'bg-amber-50 text-amber-900 border-amber-200'
                                  }`}
                                >
                                  {src.category}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  ~{src.wordCount} từ
                                </span>
                              </div>
                              {src.sourceType === 'internet-auto' && (
                                <div className="mt-1.5 p-2 rounded-lg bg-blue-50/70 border border-blue-200/80 text-[11px] text-blue-950 space-y-0.5">
                                  {src.askedBy && (
                                    <p className="flex items-center gap-1 font-semibold">
                                      <User className="w-3 h-3 text-blue-700 flex-shrink-0" />
                                      Người hỏi: {src.askedBy.rank} {src.askedBy.name} (@{src.askedBy.username})
                                      {src.askedBy.unit ? ` — ${src.askedBy.unit}` : ''}
                                    </p>
                                  )}
                                  {src.originalQuestion && (
                                    <p>
                                      <strong>Câu hỏi:</strong> “{src.originalQuestion}”
                                    </p>
                                  )}
                                  {src.sourceFileName && (
                                    <p className="text-[10px] text-blue-800 font-mono">
                                      File nguồn ngoại tuyến: {src.sourceFileName}
                                    </p>
                                  )}
                                </div>
                              )}
                              <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                                {src.preview}
                              </p>
                            </div>
                          </label>

                          <div className="flex items-center gap-1 flex-shrink-0">
                            {src.editable && (
                              <button
                                type="button"
                                onClick={() => handleStartEditSource(src)}
                                className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-flag-dark border border-amber-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                                title="Sửa nội dung nguồn này"
                              >
                                <Edit3 className="w-3.5 h-3.5" /> Sửa
                              </button>
                            )}
                            {src.deletable && (
                              <button
                                type="button"
                                onClick={() => handleDeleteSource(src.id)}
                                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                                title="Xóa tài liệu nguồn"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
