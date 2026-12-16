import React, { useCallback, useEffect, useRef, useState } from 'react';
import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  FileDown,
  HelpCircle,
  Images,
  Layers,
  LayoutTemplate,
  Loader2,
  Palette,
  Plus,
  Redo2,
  RotateCcw,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  ACCENT_SWATCHES,
  AI_TEMPLATE_OPTIONS,
  CAROUSEL_TEMPLATES,
  DEFAULT_BRAND,
  DEFAULT_SLIDES,
  FONT_PAIRINGS,
  QUICK_TOPIC_PRESETS,
  SAMPLE_CONCEPTS,
  STUDIO_THEMES,
} from './constants';
import { SlideRenderer } from './SlideRenderer';
import { BrandProfile, Slide, SlideType, StudioSnapshot } from './types';
import { getApiKey } from '@/lib/apiKey';

type LeftTab = 'draft' | 'templates' | 'slides' | 'branding';

const STORAGE_KEYS = {
  slides: 'lcs_v2_slides',
  themeId: 'lcs_v2_theme',
  fontId: 'lcs_v2_font',
  brand: 'lcs_v2_brand',
};

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Core studio state
  const [slides, setSlides] = useState<Slide[]>(() =>
    safeReadStorage<Slide[]>(STORAGE_KEYS.slides, DEFAULT_SLIDES)
  );
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [themeId, setThemeId] = useState<string>(() =>
    safeReadStorage<string>(STORAGE_KEYS.themeId, STUDIO_THEMES[0].id)
  );
  const [fontId, setFontId] = useState<string>(() =>
    safeReadStorage<string>(STORAGE_KEYS.fontId, FONT_PAIRINGS[0].id)
  );
  const [brand, setBrand] = useState<BrandProfile>(() => {
    const saved = safeReadStorage<Partial<BrandProfile>>(STORAGE_KEYS.brand, DEFAULT_BRAND);
    return {
      ...DEFAULT_BRAND,
      ...saved,
      companyName: saved.companyName ?? saved.brandLogo ?? DEFAULT_BRAND.companyName,
      brandLogo: saved.brandLogo ?? saved.companyName ?? DEFAULT_BRAND.brandLogo,
      showCompanyHeader: saved.showCompanyHeader ?? true,
      showAuthorFooter: saved.showAuthorFooter ?? true,
    };
  });

  // Undo / redo history stacks
  const [historyStack, setHistoryStack] = useState<StudioSnapshot[]>([]);
  const [redoStack, setRedoStack] = useState<StudioSnapshot[]>([]);

  // Inspector UI state
  const [leftTab, setLeftTab] = useState<LeftTab>('draft');
  const [templateCategory, setTemplateCategory] = useState<string>('All');
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(null);

  // AI Draft form state
  const [rawText, setRawText] = useState('');
  const [aiTone, setAiTone] = useState('Professional');
  const [aiNumSlides, setAiNumSlides] = useState(6);
  const [aiTemplate, setAiTemplate] = useState<string>(AI_TEMPLATE_OPTIONS[0].id);
  const [aiInstructions, setAiInstructions] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Export & Toast state
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  // Active derived theme & font
  const activeTheme = STUDIO_THEMES.find((t) => t.id === themeId) || STUDIO_THEMES[0];
  const activeFont = FONT_PAIRINGS.find((f) => f.id === fontId) || FONT_PAIRINGS[0];
  const safeActiveIndex = Math.min(activeSlideIndex, Math.max(0, slides.length - 1));
  const activeSlide = slides[safeActiveIndex] || slides[0];

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.slides, JSON.stringify(slides));
    } catch {
      // Ignore storage quota errors
    }
  }, [slides]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.themeId, JSON.stringify(themeId));
    } catch {
      // Ignore
    }
  }, [themeId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.fontId, JSON.stringify(fontId));
    } catch {
      // Ignore
    }
  }, [fontId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.brand, JSON.stringify(brand));
    } catch {
      // Ignore
    }
  }, [brand]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Snapshot helpers for Undo/Redo
  const createSnapshot = useCallback(
    (): StudioSnapshot => ({
      slides: JSON.parse(JSON.stringify(slides)),
      activeSlideIndex: safeActiveIndex,
      themeId,
      fontId,
      brand: { ...brand },
    }),
    [slides, safeActiveIndex, themeId, fontId, brand]
  );

  const pushHistory = useCallback(() => {
    const snap = createSnapshot();
    setHistoryStack((prev) => [...prev.slice(-24), snap]);
    setRedoStack([]);
  }, [createSnapshot]);

  const undoHistory = useCallback(() => {
    setHistoryStack((prev) => {
      if (prev.length === 0) return prev;
      const previous = prev[prev.length - 1];
      const current = createSnapshot();
      setRedoStack((r) => [...r, current]);
      setSlides(previous.slides);
      setActiveSlideIndex(previous.activeSlideIndex);
      setThemeId(previous.themeId);
      setFontId(previous.fontId);
      setBrand(previous.brand);
      return prev.slice(0, -1);
    });
  }, [createSnapshot]);

  const redoHistory = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      const current = createSnapshot();
      setHistoryStack((h) => [...h, current]);
      setSlides(next.slides);
      setActiveSlideIndex(next.activeSlideIndex);
      setThemeId(next.themeId);
      setFontId(next.fontId);
      setBrand(next.brand);
      return prev.slice(0, -1);
    });
  }, [createSnapshot]);

  // Slide navigation
  const goToSlide = useCallback(
    (index: number) => {
      if (index < 0 || index >= slides.length) return;
      setActiveSlideIndex(index);
    },
    [slides.length]
  );

  const prevSlide = useCallback(() => {
    setActiveSlideIndex((i) => Math.max(0, i - 1));
  }, []);

  const nextSlide = useCallback(() => {
    setActiveSlideIndex((i) => Math.min(slides.length - 1, i + 1));
  }, [slides.length]);

  // Keyboard shortcuts (Arrows + Ctrl/Cmd+Z/Y)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.metaKey || e.ctrlKey) && !isEditing) {
        if (e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) redoHistory();
          else undoHistory();
          return;
        }
        if (e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redoHistory();
          return;
        }
      }

      if (!isEditing) {
        if (e.key === 'ArrowLeft') prevSlide();
        if (e.key === 'ArrowRight') nextSlide();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [prevSlide, nextSlide, undoHistory, redoHistory]);

  // Slide mutations
  const updateSlideField = <K extends keyof Slide>(
    index: number,
    field: K,
    value: Slide[K],
    recordHistory = true
  ) => {
    if (recordHistory) pushHistory();
    setSlides((prev) =>
      prev.map((s, i) => (i === index ? { ...s, [field]: value } : s))
    );
  };

  const updateActiveSlideField = (field: PropertyKey, value: unknown) => {
    updateSlideField(safeActiveIndex, field as keyof Slide, value as never, true);
  };

  const changeSlideType = (index: number, newType: SlideType) => {
    pushHistory();
    setSlides((prev) =>
      prev.map((s, i) => {
        if (i !== index) return s;
        return {
          ...s,
          type: newType,
          bullets:
            newType === 'bullets' && (!s.bullets || s.bullets.length === 0)
              ? ['Lead with a clear takeaway', 'Keep mobile copy crisp and scannable']
              : s.bullets,
          comparisonLeftTitle:
            newType === 'comparison' ? s.comparisonLeftTitle || 'The Old Way' : s.comparisonLeftTitle,
          comparisonLeftItems:
            newType === 'comparison' && (!s.comparisonLeftItems || s.comparisonLeftItems.length === 0)
              ? ['Dense text blocks', 'Weak visual focus']
              : s.comparisonLeftItems,
          comparisonRightTitle:
            newType === 'comparison' ? s.comparisonRightTitle || 'The Studio Way' : s.comparisonRightTitle,
          comparisonRightItems:
            newType === 'comparison' && (!s.comparisonRightItems || s.comparisonRightItems.length === 0)
              ? ['Bold punchy headlines', 'Clean visual hierarchy']
              : s.comparisonRightItems,
          statNumber: newType === 'stat' ? s.statNumber || '3.8x' : s.statNumber,
          statLabel:
            newType === 'stat'
              ? s.statLabel || 'Higher retention compared to single-image posts.'
              : s.statLabel,
          quoteContent:
            newType === 'quote'
              ? s.quoteContent || 'Clarity is the ultimate form of creative authority.'
              : s.quoteContent,
          quoteAuthor: newType === 'quote' ? s.quoteAuthor || brand.name : s.quoteAuthor,
        };
      })
    );
  };

  const addNewSlide = () => {
    pushHistory();
    const insertIdx = slides.length > 1 ? slides.length - 1 : slides.length;
    const stepNum = String(insertIdx).padStart(2, '0');
    const newSlide: Slide = {
      id: `slide-${Date.now()}`,
      type: 'bullets',
      step: stepNum,
      tag: 'KEY INSIGHT',
      title: 'Add a clear, punchy takeaway headline',
      subtitle: 'Click directly on any text element inside this slide to customize your message.',
      bullets: [
        'Anchor one memorable insight per slide',
        'Use concise language built for mobile scanning',
      ],
      footerNote: 'SWIPE TO CONTINUE',
    };
    const next = [...slides];
    next.splice(insertIdx, 0, newSlide);
    setSlides(next);
    setActiveSlideIndex(insertIdx);
    showToast('Added new slide to carousel');
  };

  const duplicateSlide = (index: number) => {
    pushHistory();
    const copy: Slide = {
      ...JSON.parse(JSON.stringify(slides[index])),
      id: `slide-${Date.now()}`,
    };
    const next = [...slides];
    next.splice(index + 1, 0, copy);
    setSlides(next);
    setActiveSlideIndex(index + 1);
    showToast('Duplicated slide');
  };

  const deleteSlide = (index: number) => {
    if (slides.length <= 2) {
      showToast('Keep at least 2 slides in a carousel');
      return;
    }
    pushHistory();
    const next = slides.filter((_, i) => i !== index);
    setSlides(next);
    setActiveSlideIndex(Math.min(index, next.length - 1));
    showToast('Slide removed');
  };

  const moveSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    pushHistory();
    const next = [...slides];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setSlides(next);
    setActiveSlideIndex(target);
  };

  // Styling & branding mutators
  const selectTheme = (id: string) => {
    if (id === themeId) return;
    pushHistory();
    setThemeId(id);
  };

  const selectFont = (id: string) => {
    if (id === fontId) return;
    pushHistory();
    setFontId(id);
  };

  const updateBrand = <K extends keyof BrandProfile>(
    key: K,
    value: BrandProfile[K],
    recordHistory = false
  ) => {
    if (recordHistory) pushHistory();
    setBrand((prev) => ({ ...prev, [key]: value }));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      updateBrand('avatarUrl', reader.result as string, true);
      showToast('Creator avatar updated');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const resetTemplate = () => {
    pushHistory();
    setSlides(JSON.parse(JSON.stringify(DEFAULT_SLIDES)));
    setActiveSlideIndex(0);
    setThemeId(STUDIO_THEMES[0].id);
    setFontId(FONT_PAIRINGS[0].id);
    setBrand((prev) => ({
      ...prev,
      accentColor: '#2563EB',
      aspectRatio: '4:5',
    }));
    showToast('Template reset to default (Undo available)');
  };

  const applyStarterDeck = (deckId: string) => {
    const deck = CAROUSEL_TEMPLATES.find((t) => t.id === deckId);
    if (!deck) return;
    pushHistory();
    setSlides(JSON.parse(JSON.stringify(deck.slides)));
    setActiveSlideIndex(0);
    showToast(`Applied "${deck.name}" deck`);
  };

  // Real Gemini Backend Generation
  const draftSlidesWithGemini = async (overridePrompt?: string, overrideTone?: string) => {
    const promptToSend = (overridePrompt ?? rawText).trim();
    const toneToSend = overrideTone ?? aiTone;

    if (!promptToSend) {
      setAiError('Paste your post ideas, rough notes, or pick a topic prompt below.');
      return;
    }

    setIsGenerating(true);
    setAiError(null);

    try {
      const selectedTemplateOpt = AI_TEMPLATE_OPTIONS.find((t) => t.id === aiTemplate);
      const response = await fetch('/api/linkedin-carousel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-ai-key': getApiKey() },
        body: JSON.stringify({
          prompt: promptToSend,
          tone: toneToSend,
          numSlides: aiNumSlides,
          templateStyle: selectedTemplateOpt ? `${selectedTemplateOpt.label}: ${selectedTemplateOpt.guidance}` : undefined,
          userName: brand.name,
          companyName: brand.companyName,
          customInstructions: aiInstructions.trim(),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate slides.');
      }

      if (!data.slides || !Array.isArray(data.slides) || data.slides.length === 0) {
        throw new Error('The AI returned an unexpected slide structure. Please try again.');
      }

      pushHistory();

      const validTypes: SlideType[] = ['cover', 'bullets', 'comparison', 'quote', 'stat', 'cta'];
      const parsedSlides: Slide[] = data.slides.map((s: Record<string, unknown>, idx: number) => {
        const rawType = typeof s.type === 'string' ? s.type.toLowerCase() : 'bullets';
        const slideType: SlideType = validTypes.includes(rawType as SlideType)
          ? (rawType as SlideType)
          : idx === 0
            ? 'cover'
            : idx === data.slides.length - 1
              ? 'cta'
              : 'bullets';

        return {
          id: `gen-${Date.now()}-${idx}`,
          type: slideType,
          step: idx > 0 && idx < data.slides.length - 1 ? String(idx).padStart(2, '0') : undefined,
          tag: typeof s.tag === 'string' && s.tag.trim() ? s.tag.trim() : 'INSIGHT',
          title: typeof s.title === 'string' && s.title.trim() ? s.title.trim() : 'Slide Title',
          subtitle: typeof s.subtitle === 'string' ? s.subtitle.trim() : '',
          bullets: Array.isArray(s.bullets)
            ? s.bullets.map((b) => String(b))
            : slideType === 'bullets'
              ? ['Actionable point one', 'Actionable point two']
              : undefined,
          comparisonLeftTitle:
            typeof s.comparisonLeftTitle === 'string'
              ? s.comparisonLeftTitle
              : slideType === 'comparison'
                ? 'Avoid'
                : undefined,
          comparisonLeftItems: Array.isArray(s.comparisonLeftItems)
            ? s.comparisonLeftItems.map((b) => String(b))
            : undefined,
          comparisonRightTitle:
            typeof s.comparisonRightTitle === 'string'
              ? s.comparisonRightTitle
              : slideType === 'comparison'
                ? 'Do This'
                : undefined,
          comparisonRightItems: Array.isArray(s.comparisonRightItems)
            ? s.comparisonRightItems.map((b) => String(b))
            : undefined,
          statNumber:
            typeof s.statNumber === 'string'
              ? s.statNumber
              : slideType === 'stat'
                ? '3.5x'
                : undefined,
          statLabel: typeof s.statLabel === 'string' ? s.statLabel : undefined,
          quoteContent: typeof s.quoteContent === 'string' ? s.quoteContent : undefined,
          quoteAuthor: typeof s.quoteAuthor === 'string' ? s.quoteAuthor : undefined,
          footerNote:
            slideType === 'cover'
              ? 'COMPREHENSIVE GUIDE · SWIPE TO READ'
              : slideType === 'cta'
                ? 'SAVE & REPOST · FOLLOW FOR MORE'
                : `SWIPE FOR SLIDE ${String(Math.min(idx + 2, data.slides.length)).padStart(2, '0')}`,
        };
      });

      setSlides(parsedSlides);
      setActiveSlideIndex(0);
      showToast(`Drafted ${parsedSlides.length} slides in "${toneToSend}" tone`);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected error while generating slides.';
      setAiError(message);
    } finally {
      setIsGenerating(false);
    }
  };

  const applyQuickTopic = (topic: string, tone: string) => {
    setRawText(topic);
    setAiTone(tone);
    void draftSlidesWithGemini(topic, tone);
  };

  // High-Res 1080px Export Handlers (PDF & PNG)
  const exportCarousel = async (format: 'pdf' | 'png') => {
    setIsExporting(true);
    setExportProgress(`Preparing ${slides.length} slides at 1080px...`);

    await new Promise((r) => window.setTimeout(r, 150));

    const isPortrait = brand.aspectRatio === '4:5';
    const captureW = 432;
    const captureH = isPortrait ? 540 : 432;
    const exportW = 1080;
    const exportH = isPortrait ? 1350 : 1080;

    try {
      if (format === 'pdf') {
        const pdf = new jsPDF({
          orientation: isPortrait ? 'portrait' : 'landscape',
          unit: 'px',
          format: [exportW, exportH],
          compress: true,
        });

        for (let i = 0; i < slides.length; i++) {
          setExportProgress(`Rendering slide ${i + 1} of ${slides.length}...`);
          const el = document.getElementById(`export-slide-${i}`);
          if (!el) continue;

          const dataUrl = await toPng(el, {
            width: captureW,
            height: captureH,
            pixelRatio: 2.5, // 432 * 2.5 = 1080px exact
            cacheBust: true,
          });

          if (i > 0) pdf.addPage([exportW, exportH], isPortrait ? 'portrait' : 'landscape');
          pdf.addImage(dataUrl, 'PNG', 0, 0, exportW, exportH, undefined, 'FAST');
        }

        setExportProgress('Compiling LinkedIn PDF Carousel...');
        pdf.save(`linkedin-carousel-${slides.length}-slides.pdf`);
        showToast(`Downloaded ${slides.length}-slide LinkedIn PDF Carousel`);
      } else {
        for (let i = 0; i < slides.length; i++) {
          setExportProgress(`Exporting PNG ${i + 1} of ${slides.length}...`);
          const el = document.getElementById(`export-slide-${i}`);
          if (!el) continue;

          const dataUrl = await toPng(el, {
            width: captureW,
            height: captureH,
            pixelRatio: 2.5,
            cacheBust: true,
          });

          const link = document.createElement('a');
          link.download = `linkedin-slide-${String(i + 1).padStart(2, '0')}.png`;
          link.href = dataUrl;
          link.click();
          await new Promise((r) => window.setTimeout(r, 240));
        }
        showToast(`Downloaded ${slides.length} high-res PNG slide images`);
      }
    } catch (err) {
      console.error('Export failed:', err);
      showToast('Export failed — please retry once fonts finish loading');
    } finally {
      setIsExporting(false);
      setExportProgress('');
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden flex flex-col bg-[#F4F5F7] text-[#111827]">
      {/* ===================================================================== */}
      {/* TOP STUDIO HEADER BAR (56px Height)                                   */}
      {/* ===================================================================== */}
      <header className="h-14 shrink-0 bg-white border-b border-[#E5E7EB] px-4 lg:px-5 flex items-center justify-between gap-3 z-30">
        {/* Left Brand Mark & Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-xs shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-[14px] font-bold tracking-[-0.015em] text-[#111827] truncate">
                LinkedIn Carousel Studio
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-mono font-medium bg-blue-50 text-blue-700 border border-blue-200/80 whitespace-nowrap shrink-0">
                Gemini Studio
              </span>
            </div>
            <p className="text-[11px] text-[#6B7280] truncate hidden sm:block">
              Create high-impact scroll-stopping slides with Gemini
            </p>
          </div>
        </div>

        {/* Right Quick Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center border border-[#E5E7EB] rounded-lg bg-gray-50/70 p-0.5 mr-1">
            <button
              type="button"
              onClick={undoHistory}
              disabled={historyStack.length === 0}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="p-1.5 rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-white disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={redoHistory}
              disabled={redoStack.length === 0}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className="p-1.5 rounded-md text-[#4B5563] hover:text-[#111827] hover:bg-white disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={resetTemplate}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-[#E5E7EB] text-[12px] font-medium text-[#4B5563] hover:text-[#111827] hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Template</span>
          </button>

          <a
            href="https://www.linkedin.com/feed/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-white border border-[#E5E7EB] text-[12px] font-semibold text-[#111827] hover:bg-gray-50 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open LinkedIn</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-[#6B7280]" />
          </a>
        </div>
      </header>

      {/* ===================================================================== */}
      {/* THREE-PANE WORKSPACE BODY                                             */}
      {/* ===================================================================== */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-y-auto lg:overflow-hidden">
        {/* =================================================================== */}
        {/* PANE 1: LEFT INSPECTOR PANEL (340px)                                */}
        {/* =================================================================== */}
        <aside className="w-full lg:w-[340px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col lg:h-full">
          {/* Segmented Tab Navigation */}
          <div className="grid grid-cols-4 border-b border-[#E5E7EB] bg-gray-50/60 shrink-0">
            {(
              [
                { id: 'draft', label: 'AI Draft', Icon: Sparkles },
                { id: 'templates', label: 'Templates', Icon: LayoutTemplate },
                { id: 'slides', label: 'Slides', Icon: Layers },
                { id: 'branding', label: 'Branding', Icon: Palette },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = leftTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLeftTab(id)}
                  className={`py-2.5 px-1 flex flex-col items-center justify-center gap-1 text-[11px] border-b-2 transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'font-semibold text-[#2563EB] border-[#2563EB] bg-white'
                      : 'font-medium text-[#6B7280] hover:text-[#111827] border-transparent'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Content Scroll Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            {/* TAB 1: AI DRAFT */}
            {leftTab === 'draft' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase text-[#2563EB]">
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Convert Text to Carousel</span>
                  </div>
                  <p className="text-[12px] text-[#6B7280] leading-relaxed">
                    Paste your raw thoughts, LinkedIn posts, or rough notes and Gemini will structure them into swipeable visual slides.
                  </p>
                </div>

                {/* Source Textarea */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="ai-source-input" className="text-[11.5px] font-semibold text-[#111827]">
                      Paste Social Post Data / Concepts:
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setRawText(SAMPLE_CONCEPTS);
                        setAiError(null);
                      }}
                      className="text-[11px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Use sample
                    </button>
                  </div>
                  <textarea
                    id="ai-source-input"
                    rows={6}
                    value={rawText}
                    onChange={(e) => {
                      setRawText(e.target.value);
                      if (aiError) setAiError(null);
                    }}
                    placeholder={
                      'Example: Here are 3 productivity hacks to save 10 hours a week:\n1. Time blocking: Plan your entire calendar the night before.\n2. The 2-minute rule: If a task takes under 2 minutes, do it now.\n3. No meeting mornings: Keep deep work hours protected...'
                    }
                    className="w-full rounded-xl border border-[#E5E7EB] bg-gray-50/50 p-3 text-[12px] font-mono leading-relaxed text-[#111827] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-[#2563EB] focus:ring-3 focus:ring-blue-500/10 transition-all resize-none"
                  />
                </div>

                {/* Template Selector */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="ai-template-select" className="text-[11.5px] font-semibold text-[#111827]">
                      Carousel Template:
                    </label>
                    <button
                      type="button"
                      onClick={() => setLeftTab('templates')}
                      className="text-[11px] font-medium text-[#2563EB] hover:underline cursor-pointer"
                    >
                      Browse decks
                    </button>
                  </div>
                  <div className="relative">
                    <select
                      id="ai-template-select"
                      value={aiTemplate}
                      onChange={(e) => setAiTemplate(e.target.value)}
                      className="w-full h-9 pl-3 pr-7 rounded-lg border border-[#E5E7EB] bg-white text-[12px] font-medium text-[#111827] appearance-none focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/10"
                    >
                      {AI_TEMPLATE_OPTIONS.map((tpl) => (
                        <option key={tpl.id} value={tpl.id}>
                          {tpl.label}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                {/* Tone & Slide Count Row */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <label htmlFor="ai-tone-select" className="block text-[11.5px] font-semibold text-[#111827]">
                      Tone of Voice:
                    </label>
                    <div className="relative">
                      <select
                        id="ai-tone-select"
                        value={aiTone}
                        onChange={(e) => setAiTone(e.target.value)}
                        className="w-full h-9 pl-3 pr-7 rounded-lg border border-[#E5E7EB] bg-white text-[12px] font-medium text-[#111827] appearance-none focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/10"
                      >
                        <option value="Professional">Professional</option>
                        <option value="Bold & Contrarian">Bold &amp; Contrarian</option>
                        <option value="Storytelling">Storytelling</option>
                        <option value="Actionable Tactical">Actionable Tactical</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="ai-slides-select" className="block text-[11.5px] font-semibold text-[#111827]">
                      Total Slides:
                    </label>
                    <div className="relative">
                      <select
                        id="ai-slides-select"
                        value={aiNumSlides}
                        onChange={(e) => setAiNumSlides(Number(e.target.value))}
                        className="w-full h-9 pl-3 pr-7 rounded-lg border border-[#E5E7EB] bg-white text-[12px] font-medium text-[#111827] appearance-none focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/10"
                      >
                        <option value={4}>4 Slides</option>
                        <option value={5}>5 Slides</option>
                        <option value={6}>6 Slides</option>
                        <option value={8}>8 Slides</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-[#6B7280] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>
                </div>

                {/* User Name & Company Name Quick Attribution */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1.5">
                    <label htmlFor="draft-user-name" className="block text-[11.5px] font-semibold text-[#111827]">
                      User Name:
                    </label>
                    <input
                      id="draft-user-name"
                      type="text"
                      value={brand.name}
                      onChange={(e) => updateBrand('name', e.target.value)}
                      placeholder="Your name"
                      className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[12px] text-[#111827] placeholder:text-gray-400 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/10 transition-all"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="draft-company-name" className="block text-[11.5px] font-semibold text-[#111827]">
                      Company Name:
                    </label>
                    <input
                      id="draft-company-name"
                      type="text"
                      value={brand.companyName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBrand((prev) => ({ ...prev, companyName: val, brandLogo: val }));
                      }}
                      placeholder="Company / Brand"
                      className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[12px] text-[#111827] placeholder:text-gray-400 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/10 transition-all"
                    />
                  </div>
                </div>

                {/* Custom Brand Instructions */}
                <div className="space-y-1.5">
                  <label htmlFor="ai-custom-prompt" className="block text-[11.5px] font-semibold text-[#111827] leading-tight">
                    Custom Prompt / Brand Instructions <span className="text-[#6B7280] font-normal">(Optional)</span>:
                  </label>
                  <input
                    id="ai-custom-prompt"
                    type="text"
                    value={aiInstructions}
                    onChange={(e) => setAiInstructions(e.target.value)}
                    placeholder="e.g. Keep it technical, focus on actionable rules"
                    className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] bg-white text-[12px] text-[#111827] placeholder:text-gray-400 focus:outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-500/10 transition-all"
                  />
                </div>

                {/* Inline AI Error Banner */}
                {aiError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-[11.5px] text-rose-700 flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <span className="leading-snug">{aiError}</span>
                  </div>
                )}

                {/* Generate Slides CTA */}
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={() => void draftSlidesWithGemini()}
                  className="w-full h-10 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-70 active:scale-[0.99] text-white text-[12.5px] font-semibold shadow-sm shadow-blue-600/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Gemini is structuring {aiNumSlides} slides...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Draft Slides with Gemini</span>
                    </>
                  )}
                </button>

                {/* Quick Topic Presets */}
                <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                  <span className="block text-[10.5px] font-mono uppercase tracking-wider text-[#6B7280]">
                    One-Click Topic Prompts
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TOPIC_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        disabled={isGenerating}
                        onClick={() => applyQuickTopic(preset.topic, preset.tone)}
                        className="px-2.5 py-1 rounded-md bg-gray-100 hover:bg-gray-200/80 disabled:opacity-50 text-[11px] font-medium text-[#4B5563] transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: TEMPLATES, VISUAL THEMES & TYPOGRAPHY */}
            {leftTab === 'templates' && (
              <div className="space-y-5">
                {/* Carousel Deck Templates Section (Front & Center) */}
                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#2563EB]">
                      Carousel Templates
                    </div>
                    <p className="text-[12px] text-[#6B7280]">
                      Load a ready-made LinkedIn deck structure and customize with your User &amp; Company Name.
                    </p>
                  </div>

                  {/* Category Filter Tabs */}
                  <div className="flex flex-wrap gap-1">
                    {['All', 'Educational', 'Contrarian', 'Storytelling', 'Growth', 'Reference'].map(
                      (cat) => {
                        const active = templateCategory === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setTemplateCategory(cat)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#111827] text-white'
                                : 'bg-gray-100 text-[#4B5563] hover:bg-gray-200/70'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      }
                    )}
                  </div>

                  <div className="space-y-2">
                    {CAROUSEL_TEMPLATES.filter(
                      (deck) => templateCategory === 'All' || deck.category === templateCategory
                    ).map((deck) => {
                      const isApplied = activeTemplateId === deck.id;
                      return (
                        <button
                          key={deck.id}
                          type="button"
                          onClick={() => {
                            applyStarterDeck(deck.id);
                            setActiveTemplateId(deck.id);
                          }}
                          className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            isApplied
                              ? 'border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]'
                              : 'border-[#E5E7EB] bg-white hover:border-[#2563EB] hover:bg-blue-50/20'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12px] font-bold text-[#111827]">{deck.name}</span>
                            <span className="font-mono text-[10px] text-[#6B7280] tabular-nums shrink-0">
                              {deck.category} · {deck.slides.length} slides
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6B7280] leading-snug mt-0.5">{deck.description}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slide Visual Themes */}
                <div className="pt-4 border-t border-[#E5E7EB] space-y-2.5">
                  <div className="space-y-0.5">
                    <div className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#111827]">
                      Slide Visual Themes
                    </div>
                    <p className="text-[11.5px] text-[#6B7280]">
                      Restyle surfaces, borders, and contrast across every slide.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2">
                    {STUDIO_THEMES.map((t) => {
                      const selected = t.id === themeId;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => selectTheme(t.id)}
                          className={`p-2.5 rounded-xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                            selected
                              ? 'border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]'
                              : 'border-[#E5E7EB] bg-white hover:bg-gray-50'
                          }`}
                        >
                          <div
                            style={{ backgroundColor: t.bg, borderColor: t.border }}
                            className="w-9 h-11 rounded-lg border shrink-0 flex flex-col justify-between p-1.5 shadow-2xs"
                          >
                            <span style={{ backgroundColor: brand.accentColor }} className="w-4 h-1 rounded-full" />
                            <span style={{ backgroundColor: t.text }} className="w-full h-1 rounded-full opacity-80" />
                            <span style={{ backgroundColor: t.subtext }} className="w-2/3 h-1 rounded-full opacity-50" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[12px] font-bold text-[#111827] truncate">{t.name}</span>
                              {selected && (
                                <span className="font-mono text-[9.5px] text-[#2563EB] font-semibold shrink-0">
                                  ACTIVE
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#6B7280] leading-snug mt-0.5">{t.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slide Typography Pairing */}
                <div className="pt-4 border-t border-[#E5E7EB] space-y-2.5">
                  <div className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#111827]">
                    Slide Typography Pairing
                  </div>
                  <div className="space-y-2">
                    {FONT_PAIRINGS.map((f) => {
                      const selected = f.id === fontId;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => selectFont(f.id)}
                          className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                            selected
                              ? 'border-[#2563EB] bg-blue-50/40 ring-1 ring-[#2563EB]'
                              : 'border-[#E5E7EB] bg-white hover:bg-gray-50'
                          }`}
                        >
                          <div>
                            <div
                              style={{ fontFamily: f.headingFontFamily }}
                              className={`${f.headingClass} text-[14px] text-[#111827]`}
                            >
                              {f.name}
                            </div>
                            <div className="text-[11px] text-[#6B7280]">{f.desc}</div>
                          </div>
                          {selected && <Check className="w-4 h-4 text-[#2563EB] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: SLIDES OUTLINE EDITOR */}
            {leftTab === 'slides' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#2563EB]">
                      Slide Deck Outline
                    </div>
                    <p className="text-[11.5px] text-[#6B7280]">Edit text, layouts, or reorder your cards.</p>
                  </div>
                  <button
                    type="button"
                    onClick={addNewSlide}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#2563EB] hover:bg-blue-100 text-[11.5px] font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Slide</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {slides.map((s, i) => {
                    const isSelected = i === safeActiveIndex;
                    return (
                      <div
                        key={s.id}
                        className={`p-3 rounded-xl border space-y-2 transition-colors ${
                          isSelected
                            ? 'border-[#2563EB] bg-blue-50/20'
                            : 'border-[#E5E7EB] bg-gray-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <button
                            type="button"
                            onClick={() => goToSlide(i)}
                            className="font-mono text-[10.5px] font-bold text-[#2563EB] hover:underline tabular-nums cursor-pointer"
                          >
                            SLIDE {String(i + 1).padStart(2, '0')} · {s.type.toUpperCase()}
                          </button>

                          <div className="flex items-center gap-0.5">
                            <button
                              type="button"
                              onClick={() => moveSlide(i, -1)}
                              disabled={i === 0}
                              title="Move up"
                              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 text-[#4B5563] cursor-pointer"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSlide(i, 1)}
                              disabled={i === slides.length - 1}
                              title="Move down"
                              className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 text-[#4B5563] cursor-pointer"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => duplicateSlide(i)}
                              title="Duplicate slide"
                              className="p-1 rounded hover:bg-gray-200 text-[#4B5563] cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteSlide(i)}
                              disabled={slides.length <= 2}
                              title="Delete slide"
                              className="p-1 rounded hover:bg-rose-100 text-rose-600 disabled:opacity-30 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>

                        <input
                          type="text"
                          value={s.title}
                          onFocus={() => goToSlide(i)}
                          onChange={(e) => updateSlideField(i, 'title', e.target.value, false)}
                          placeholder="Slide headline"
                          className="w-full h-8 px-2.5 rounded-lg border border-[#E5E7EB] bg-white text-[12px] font-semibold text-[#111827] focus:outline-none focus:border-[#2563EB]"
                        />

                        <textarea
                          rows={2}
                          value={s.subtitle || ''}
                          onFocus={() => goToSlide(i)}
                          onChange={(e) => updateSlideField(i, 'subtitle', e.target.value, false)}
                          placeholder="Supporting copy..."
                          className="w-full p-2 rounded-lg border border-[#E5E7EB] bg-white text-[11.5px] text-[#4B5563] focus:outline-none focus:border-[#2563EB] resize-none"
                        />

                        {/* Expanded Layout Controls for Selected Slide */}
                        {isSelected && (
                          <div className="pt-2 border-t border-[#E5E7EB]/80 space-y-2">
                            <div className="grid grid-cols-2 gap-2">
                              <div>
                                <label className="block text-[10px] font-mono uppercase text-[#6B7280] mb-1">
                                  Layout
                                </label>
                                <select
                                  value={s.type}
                                  onChange={(e) => changeSlideType(i, e.target.value as SlideType)}
                                  className="w-full h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] font-medium text-[#111827] focus:outline-none focus:border-[#2563EB]"
                                >
                                  <option value="cover">Cover</option>
                                  <option value="bullets">Bullets</option>
                                  <option value="comparison">Comparison</option>
                                  <option value="stat">Key Metric</option>
                                  <option value="quote">Quote</option>
                                  <option value="cta">Call to Action</option>
                                </select>
                              </div>
                              <div>
                                <label className="block text-[10px] font-mono uppercase text-[#6B7280] mb-1">
                                  Tag Badge
                                </label>
                                <input
                                  type="text"
                                  value={s.tag}
                                  onChange={(e) => updateSlideField(i, 'tag', e.target.value, false)}
                                  className="w-full h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] font-mono uppercase text-[#111827] focus:outline-none focus:border-[#2563EB]"
                                />
                              </div>
                            </div>

                            {s.type === 'bullets' && (
                              <div className="space-y-1.5">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-mono uppercase text-[#6B7280]">
                                    Bullet Points
                                  </span>
                                  {(s.bullets?.length || 0) < 4 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateSlideField(i, 'bullets', [
                                          ...(s.bullets || []),
                                          'New key takeaway point',
                                        ])
                                      }
                                      className="text-[10.5px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
                                    >
                                      + Add bullet
                                    </button>
                                  )}
                                </div>
                                {(s.bullets || []).map((b, bIdx) => (
                                  <div key={bIdx} className="flex items-center gap-1">
                                    <input
                                      type="text"
                                      value={b}
                                      onChange={(e) => {
                                        const next = [...(s.bullets || [])];
                                        next[bIdx] = e.target.value;
                                        updateSlideField(i, 'bullets', next, false);
                                      }}
                                      className="flex-1 h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] text-[#111827] focus:outline-none focus:border-[#2563EB]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = (s.bullets || []).filter((_, idx) => idx !== bIdx);
                                        updateSlideField(i, 'bullets', next);
                                      }}
                                      className="p-1 text-[#6B7280] hover:text-rose-600 cursor-pointer"
                                      title="Remove bullet"
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}

                            {s.type === 'stat' && (
                              <div className="grid grid-cols-3 gap-2">
                                <div>
                                  <label className="block text-[10px] font-mono uppercase text-[#6B7280] mb-1">
                                    Metric
                                  </label>
                                  <input
                                    type="text"
                                    value={s.statNumber || ''}
                                    onChange={(e) => updateSlideField(i, 'statNumber', e.target.value, false)}
                                    className="w-full h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] font-mono font-bold text-[#111827] focus:outline-none focus:border-[#2563EB]"
                                  />
                                </div>
                                <div className="col-span-2">
                                  <label className="block text-[10px] font-mono uppercase text-[#6B7280] mb-1">
                                    Caption
                                  </label>
                                  <input
                                    type="text"
                                    value={s.statLabel || ''}
                                    onChange={(e) => updateSlideField(i, 'statLabel', e.target.value, false)}
                                    className="w-full h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] text-[#111827] focus:outline-none focus:border-[#2563EB]"
                                  />
                                </div>
                              </div>
                            )}

                            {s.type === 'quote' && (
                              <div className="space-y-1.5">
                                <textarea
                                  rows={2}
                                  value={s.quoteContent || ''}
                                  onChange={(e) => updateSlideField(i, 'quoteContent', e.target.value, false)}
                                  placeholder="Quote text..."
                                  className="w-full p-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] text-[#111827] focus:outline-none focus:border-[#2563EB] resize-none"
                                />
                                <input
                                  type="text"
                                  value={s.quoteAuthor || ''}
                                  onChange={(e) => updateSlideField(i, 'quoteAuthor', e.target.value, false)}
                                  placeholder="Author attribution"
                                  className="w-full h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] text-[#111827] focus:outline-none focus:border-[#2563EB]"
                                />
                              </div>
                            )}

                            {s.type === 'comparison' && (
                              <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                  <input
                                    type="text"
                                    value={s.comparisonLeftTitle || ''}
                                    onChange={(e) =>
                                      updateSlideField(i, 'comparisonLeftTitle', e.target.value, false)
                                    }
                                    placeholder="Left title"
                                    className="w-full h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] font-semibold focus:outline-none focus:border-[#2563EB]"
                                  />
                                  <textarea
                                    rows={3}
                                    value={(s.comparisonLeftItems || []).join('\n')}
                                    onChange={(e) =>
                                      updateSlideField(
                                        i,
                                        'comparisonLeftItems',
                                        e.target.value.split('\n'),
                                        false
                                      )
                                    }
                                    placeholder="One point per line"
                                    className="w-full p-1.5 rounded-md border border-[#E5E7EB] bg-white text-[10.5px] focus:outline-none focus:border-[#2563EB] resize-none"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <input
                                    type="text"
                                    value={s.comparisonRightTitle || ''}
                                    onChange={(e) =>
                                      updateSlideField(i, 'comparisonRightTitle', e.target.value, false)
                                    }
                                    placeholder="Right title"
                                    className="w-full h-7 px-2 rounded-md border border-[#E5E7EB] bg-white text-[11px] font-semibold focus:outline-none focus:border-[#2563EB]"
                                  />
                                  <textarea
                                    rows={3}
                                    value={(s.comparisonRightItems || []).join('\n')}
                                    onChange={(e) =>
                                      updateSlideField(
                                        i,
                                        'comparisonRightItems',
                                        e.target.value.split('\n'),
                                        false
                                      )
                                    }
                                    placeholder="One point per line"
                                    className="w-full p-1.5 rounded-md border border-[#E5E7EB] bg-white text-[10.5px] focus:outline-none focus:border-[#2563EB] resize-none"
                                  />
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 4: BRANDING & IDENTITY */}
            {leftTab === 'branding' && (
              <div className="space-y-4">
                <div className="space-y-1">
                  <div className="text-[11px] font-bold tracking-[0.06em] uppercase text-[#2563EB]">
                    User &amp; Company Identity
                  </div>
                  <p className="text-[12px] text-[#6B7280]">
                    Set your User Name, Company Name, and brand colors across all slides.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="brand-name-input" className="block text-[11.5px] font-semibold text-[#111827]">
                        User Name
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6B7280] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={brand.showAuthorFooter !== false}
                          onChange={(e) => updateBrand('showAuthorFooter', e.target.checked, true)}
                          className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB]"
                        />
                        <span>Show on slides</span>
                      </label>
                    </div>
                    <input
                      id="brand-name-input"
                      type="text"
                      value={brand.name}
                      onChange={(e) => updateBrand('name', e.target.value)}
                      placeholder="Enter your name"
                      className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] text-[12.5px] font-medium text-[#111827] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="brand-company-input" className="block text-[11.5px] font-semibold text-[#111827]">
                        Company Name
                      </label>
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#6B7280] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={brand.showCompanyHeader !== false}
                          onChange={(e) => updateBrand('showCompanyHeader', e.target.checked, true)}
                          className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB]"
                        />
                        <span>Show in header</span>
                      </label>
                    </div>
                    <input
                      id="brand-company-input"
                      type="text"
                      value={brand.companyName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setBrand((prev) => ({ ...prev, companyName: val, brandLogo: val }));
                      }}
                      placeholder="Enter company or studio name"
                      className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] text-[12px] font-mono uppercase text-[#111827] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  <div>
                    <label htmlFor="brand-handle-input" className="block text-[11.5px] font-semibold text-[#111827] mb-1">
                      Role / Handle Subtitle
                    </label>
                    <input
                      id="brand-handle-input"
                      type="text"
                      value={brand.handle}
                      onChange={(e) => updateBrand('handle', e.target.value)}
                      placeholder="e.g. Founder & CEO · @handle"
                      className="w-full h-9 px-3 rounded-lg border border-[#E5E7EB] text-[12.5px] text-[#4B5563] focus:outline-none focus:border-[#2563EB]"
                    />
                  </div>

                  {/* Avatar Photo Upload */}
                  <div>
                    <span className="block text-[11.5px] font-semibold text-[#111827] mb-1.5">
                      Profile Avatar <span className="text-[#6B7280] font-normal">(Optional)</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        ref={avatarInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => avatarInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E5E7EB] bg-white hover:bg-gray-50 text-[11.5px] font-medium text-[#111827] transition-colors cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5 text-[#6B7280]" />
                        <span>{brand.avatarUrl ? 'Replace Photo' : 'Upload Photo'}</span>
                      </button>
                      {brand.avatarUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            updateBrand('avatarUrl', '', true);
                            showToast('Reverted to initials avatar');
                          }}
                          className="h-8 px-2.5 rounded-lg text-[11.5px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Accent Color Swatches */}
                <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                  <label className="block text-[11.5px] font-semibold text-[#111827]">Brand Accent Color</label>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    {ACCENT_SWATCHES.map((swatch) => {
                      const active = swatch.hex.toLowerCase() === brand.accentColor.toLowerCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() => updateBrand('accentColor', swatch.hex, true)}
                          style={{ backgroundColor: swatch.hex }}
                          title={swatch.name}
                          aria-label={swatch.name}
                          className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                            active ? 'scale-110 ring-2 ring-offset-2 ring-[#111827]' : 'hover:scale-105'
                          }`}
                        />
                      );
                    })}
                    <label
                      title="Custom accent color"
                      className="w-7 h-7 rounded-full border border-dashed border-gray-400 flex items-center justify-center text-[10px] font-mono text-[#6B7280] hover:border-[#111827] cursor-pointer overflow-hidden relative"
                    >
                      <input
                        type="color"
                        value={brand.accentColor}
                        onChange={(e) => updateBrand('accentColor', e.target.value)}
                        className="opacity-0 absolute inset-0 cursor-pointer"
                      />
                      <Plus className="w-3.5 h-3.5" />
                    </label>
                  </div>
                </div>

                {/* Aspect Ratio Selector */}
                <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                  <label className="block text-[11.5px] font-semibold text-[#111827]">Slide Aspect Ratio</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => updateBrand('aspectRatio', '4:5', true)}
                      className={`p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                        brand.aspectRatio === '4:5'
                          ? 'border-2 border-[#2563EB] bg-blue-50/40'
                          : 'border border-[#E5E7EB] bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="text-[12px] font-bold text-[#111827]">4:5 Portrait</div>
                      <div className="font-mono text-[10.5px] text-[#6B7280] tabular-nums">1080 × 1350 px</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => updateBrand('aspectRatio', '1:1', true)}
                      className={`p-2.5 rounded-xl text-left transition-all cursor-pointer ${
                        brand.aspectRatio === '1:1'
                          ? 'border-2 border-[#2563EB] bg-blue-50/40'
                          : 'border border-[#E5E7EB] bg-white hover:bg-gray-50'
                      }`}
                    >
                      <div className="text-[12px] font-bold text-[#111827]">1:1 Square</div>
                      <div className="font-mono text-[10.5px] text-[#6B7280] tabular-nums">1080 × 1080 px</div>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* =================================================================== */}
        {/* PANE 2: CENTER STAGE CANVAS (Dot-Grid Studio)                       */}
        {/* =================================================================== */}
        <main className="flex-1 canvas-dot-grid flex flex-col justify-between min-w-0 relative overflow-y-auto lg:overflow-hidden">
          {/* Top Floating Slide Controls Bar */}
          <div className="pt-4 px-4 flex justify-center shrink-0 z-20">
            <div className="bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-[var(--shadow-floating)] rounded-full px-4 py-1.5 flex items-center gap-3 sm:gap-4">
              <span className="hidden sm:inline font-mono text-[10.5px] font-semibold tracking-[0.08em] uppercase text-[#6B7280]">
                Slide Controls:
              </span>

              {/* Prev / Next Buttons */}
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevSlide}
                  disabled={safeActiveIndex === 0}
                  title="Previous Slide (←)"
                  aria-label="Previous slide"
                  className="w-7 h-7 rounded-full border border-[#E5E7EB] bg-white hover:bg-gray-50 disabled:opacity-35 flex items-center justify-center text-[#111827] transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={nextSlide}
                  disabled={safeActiveIndex === slides.length - 1}
                  title="Next Slide (→)"
                  aria-label="Next slide"
                  className="w-7 h-7 rounded-full border border-[#E5E7EB] bg-white hover:bg-gray-50 disabled:opacity-35 flex items-center justify-center text-[#111827] transition-colors cursor-pointer"
                >
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Pagination Dots */}
              <div className="flex items-center gap-1.5 px-1">
                {slides.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToSlide(i)}
                    aria-label={`Go to slide ${i + 1}`}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      i === safeActiveIndex ? 'w-5 bg-[#2563EB]' : 'w-2 bg-gray-300 hover:bg-gray-400'
                    }`}
                  />
                ))}
              </div>

              {/* Monospace Slide Counter */}
              <div className="pl-2 border-l border-[#E5E7EB] flex items-center gap-2">
                <span className="font-mono text-[12px] font-semibold text-[#111827] tabular-nums">
                  {String(safeActiveIndex + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
                </span>
                <span className="hidden md:inline-block font-mono text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-[#6B7280] tabular-nums">
                  {brand.aspectRatio}
                </span>
              </div>
            </div>
          </div>

          {/* Center Active LinkedIn Slide Stage */}
          <div className="flex-1 flex items-center justify-center px-4 sm:px-10 py-4 min-h-0 relative">
            {/* Left Floating Stage Chevron */}
            <button
              type="button"
              onClick={prevSlide}
              disabled={safeActiveIndex === 0}
              aria-label="Previous slide"
              className="hidden sm:flex w-10 h-10 rounded-full bg-white/95 border border-[#E5E7EB] shadow-[var(--shadow-floating)] items-center justify-center text-[#4B5563] hover:text-[#111827] hover:scale-105 disabled:opacity-30 disabled:pointer-events-none transition-all mr-4 lg:mr-8 shrink-0 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Active Slide Card Container */}
            <div className="relative flex items-center justify-center">
              {activeSlide && (
                <SlideRenderer
                  slide={activeSlide}
                  index={safeActiveIndex}
                  totalSlides={slides.length}
                  theme={activeTheme}
                  font={activeFont}
                  brand={brand}
                  interactive
                  onUpdateField={updateActiveSlideField}
                />
              )}
            </div>

            {/* Right Floating Stage Chevron */}
            <button
              type="button"
              onClick={nextSlide}
              disabled={safeActiveIndex === slides.length - 1}
              aria-label="Next slide"
              className="hidden sm:flex w-10 h-10 rounded-full bg-white/95 border border-[#E5E7EB] shadow-[var(--shadow-floating)] items-center justify-center text-[#4B5563] hover:text-[#111827] hover:scale-105 disabled:opacity-30 disabled:pointer-events-none transition-all ml-4 lg:ml-8 shrink-0 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Carousel Timeline Filmstrip */}
          <div className="pb-4 px-4 flex justify-center shrink-0 z-20">
            <div className="bg-white/95 backdrop-blur-md border border-[#E5E7EB] shadow-[var(--shadow-floating)] rounded-2xl p-3 max-w-full">
              <div className="flex items-center justify-between gap-4 mb-2 px-1">
                <span className="font-mono text-[10px] font-semibold tracking-[0.08em] uppercase text-[#6B7280]">
                  Carousel Timeline Strip:
                </span>
                <span className="text-[10.5px] text-[#6B7280] hidden sm:inline">
                  Click any text on the slide to edit inline
                </span>
              </div>

              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 px-0.5">
                {slides.map((s, i) => {
                  const isActive = i === safeActiveIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => goToSlide(i)}
                      style={{
                        backgroundColor: activeTheme.bg,
                        color: activeTheme.text,
                        borderColor: isActive ? '#2563EB' : activeTheme.border,
                      }}
                      className={`group relative ${
                        brand.aspectRatio === '4:5' ? 'w-[76px] h-[94px]' : 'w-[82px] h-[82px]'
                      } rounded-xl border-2 p-2 text-left flex flex-col justify-between shrink-0 transition-all cursor-pointer ${
                        isActive
                          ? 'ring-2 ring-blue-500/20 -translate-y-0.5 shadow-sm'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div>
                        <div
                          style={{ color: brand.accentColor }}
                          className="font-mono text-[6px] font-bold uppercase truncate mb-1"
                        >
                          {s.tag}
                        </div>
                        <div className="text-[7.5px] font-bold leading-[1.2] line-clamp-3">
                          {s.title}
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span
                          style={{ backgroundColor: brand.accentColor }}
                          className="w-3 h-0.5 rounded-full"
                        />
                        <span className="w-4 h-4 rounded-full bg-[#111827] text-white font-mono text-[8px] font-bold flex items-center justify-center tabular-nums">
                          {i + 1}
                        </span>
                      </div>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={addNewSlide}
                  title="Add Slide"
                  className={`${
                    brand.aspectRatio === '4:5' ? 'w-[68px] h-[94px]' : 'w-[74px] h-[82px]'
                  } rounded-xl border border-dashed border-gray-300 hover:border-[#2563EB] hover:bg-blue-50/40 text-[#6B7280] hover:text-[#2563EB] flex flex-col items-center justify-center gap-1 shrink-0 transition-colors cursor-pointer`}
                >
                  <Plus className="w-4 h-4" />
                  <span className="text-[9.5px] font-semibold">Add</span>
                </button>
              </div>
            </div>
          </div>
        </main>

        {/* =================================================================== */}
        {/* PANE 3: RIGHT EXPORT & PUBLISHING SIDEBAR (290px)                   */}
        {/* =================================================================== */}
        <aside className="w-full lg:w-[290px] shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-[#E5E7EB] p-5 flex flex-col justify-between lg:h-full overflow-y-auto">
          <div className="space-y-5">
            {/* Export Deck Header */}
            <div className="space-y-1">
              <div className="text-[11px] font-bold tracking-[0.08em] uppercase text-[#2563EB]">
                Export Deck
              </div>
              <p className="text-[12px] text-[#6B7280] leading-relaxed">
                Download your compiled slide set in LinkedIn-native or high-res image formats.
              </p>
            </div>

            {/* Export Action Buttons */}
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => void exportCarousel('pdf')}
                className="w-full py-2.5 px-4 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-65 active:scale-[0.99] text-white shadow-sm shadow-blue-600/20 flex flex-col items-center justify-center transition-all cursor-pointer"
              >
                <span className="flex items-center gap-2 text-[13px] font-semibold">
                  <FileDown className="w-4 h-4" />
                  <span>Download PDF Carousel</span>
                </span>
                <span className="text-[10px] text-blue-100 mt-0.5">
                  Standard format for LinkedIn sideways swipe
                </span>
              </button>

              <button
                type="button"
                disabled={isExporting}
                onClick={() => void exportCarousel('png')}
                className="w-full h-10 px-4 rounded-xl bg-white hover:bg-gray-50 disabled:opacity-65 border border-[#E5E7EB] text-[12.5px] font-semibold text-[#111827] flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Images className="w-4 h-4 text-[#4B5563]" />
                <span>Download Slide Images</span>
              </button>
            </div>

            {/* Posting Instructions Card */}
            <div className="rounded-xl bg-gray-50/90 border border-[#E5E7EB] p-4 space-y-3">
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-[#111827]">
                <HelpCircle className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>Posting Instructions:</span>
              </div>

              <ol className="space-y-2.5 text-[11.5px] text-[#4B5563] leading-[1.55]">
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-[#6B7280] tabular-nums">1.</span>
                  <span>
                    Generate and download your slides in{' '}
                    <strong className="font-semibold text-[#111827]">PDF format</strong>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-[#6B7280] tabular-nums">2.</span>
                  <span>
                    Go to LinkedIn and click{' '}
                    <strong className="font-semibold text-[#111827]">“Create a post”</strong>.
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-[#6B7280] tabular-nums">3.</span>
                  <span>
                    Select the <strong className="font-semibold text-[#111827]">“Document”</strong> icon
                    (third icon in the bottom menu).
                  </span>
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-[#6B7280] tabular-nums">4.</span>
                  <span>Upload your downloaded PDF and write a catchy description.</span>
                </li>
                <li className="flex gap-2">
                  <span className="font-mono font-semibold text-[#6B7280] tabular-nums">5.</span>
                  <span>Your carousel is ready! Readers can swipe left natively.</span>
                </li>
              </ol>
            </div>
          </div>

          {/* Subtle Bottom Footer */}
          <div className="pt-5 mt-6 border-t border-[#E5E7EB] text-center space-y-1">
            <p className="text-[11px] text-[#6B7280]">
              Designed for professional creator performance.
            </p>
            <p className="font-mono text-[10px] text-gray-400">
              Powered by Gemini · 1080px Vector Layout
            </p>
          </div>
        </aside>
      </div>

      {/* Off-Screen High-Res Export Stage (Captured at 2.5x = exact 1080px) */}
      <div
        aria-hidden="true"
        className="fixed -left-[10000px] top-0 pointer-events-none flex flex-col gap-4"
      >
        {slides.map((slide, idx) => (
          <SlideRenderer
            key={`export-${slide.id}-${idx}`}
            slide={slide}
            index={idx}
            totalSlides={slides.length}
            theme={activeTheme}
            font={activeFont}
            brand={brand}
            exportId={`export-slide-${idx}`}
          />
        ))}
      </div>

      {/* Export Progress Overlay */}
      {isExporting && (
        <div className="fixed inset-0 bg-gray-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E5E7EB] rounded-2xl p-6 max-w-xs w-full shadow-2xl text-center space-y-3">
            <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto">
              <Loader2 className="w-5 h-5 animate-spin" />
            </div>
            <div className="space-y-1">
              <h3 className="text-[14px] font-bold text-[#111827]">Exporting High-Res Deck</h3>
              <p className="text-[12px] text-[#6B7280] font-mono">{exportProgress}</p>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback Banner */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#111827] text-white px-4 py-2.5 rounded-xl shadow-xl text-[12.5px] font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
