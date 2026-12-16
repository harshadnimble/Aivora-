import React from 'react';
import { BookOpen, Check, TrendingUp, X } from 'lucide-react';
import { BrandProfile, FontPairing, Slide, StudioTheme } from '../types';

interface SlideRendererProps {
  slide: Slide;
  index: number;
  totalSlides: number;
  theme: StudioTheme;
  font: FontPairing;
  brand: BrandProfile;
  interactive?: boolean;
  exportId?: string;
  onUpdateField?: <K extends keyof Slide>(field: K, value: Slide[K]) => void;
}

function getInitials(name: string): string {
  const cleaned = (name || 'HM').trim();
  if (!cleaned) return 'HM';
  return cleaned
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export const SlideRenderer: React.FC<SlideRendererProps> = ({
  slide,
  index,
  totalSlides,
  theme,
  font,
  brand,
  interactive = false,
  exportId,
  onUpdateField,
}) => {
  const isPortrait = brand.aspectRatio === '4:5';
  const isCover = slide.type === 'cover';
  const isCta = slide.type === 'cta';
  const currentNum = String(index + 1).padStart(2, '0');
  const totalNum = String(totalSlides).padStart(2, '0');

  const sizeClasses = exportId
    ? isPortrait
      ? 'w-[432px] h-[540px]'
      : 'w-[432px] h-[432px]'
    : isPortrait
      ? 'w-[320px] sm:w-[390px] md:w-[416px] aspect-[4/5]'
      : 'w-[320px] sm:w-[410px] md:w-[440px] aspect-square';

  const gridStyle: React.CSSProperties = theme.hasGrid
    ? {
        backgroundImage:
          'linear-gradient(to right, rgba(148,163,184,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.16) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }
    : {};

  const headlineSize =
    font.id === 'editorial-serif'
      ? isCover
        ? 'text-[34px] sm:text-[40px] leading-[1.06]'
        : 'text-[28px] sm:text-[33px] leading-[1.08]'
      : isCover
        ? 'text-[25px] sm:text-[29px] leading-[1.16]'
        : 'text-[21px] sm:text-[24px] leading-[1.18]';

  const commitText = (field: keyof Slide, e: React.FocusEvent<HTMLElement>) => {
    if (!interactive || !onUpdateField) return;
    const text = e.currentTarget.innerText.trim();
    if (text !== (slide[field] ?? '')) {
      onUpdateField(field, text as Slide[typeof field]);
    }
  };

  const commitBullet = (bulletIdx: number, e: React.FocusEvent<HTMLElement>) => {
    if (!interactive || !onUpdateField || !slide.bullets) return;
    const text = e.currentTarget.innerText.trim();
    if (text !== slide.bullets[bulletIdx]) {
      const next = [...slide.bullets];
      next[bulletIdx] = text;
      onUpdateField('bullets', next);
    }
  };

  const defaultFooterNote = isCover
    ? 'COMPREHENSIVE GUIDE · SWIPE TO READ'
    : isCta
      ? 'SAVE & REPOST · THANK YOU FOR READING'
      : `SWIPE FOR SLIDE ${String(Math.min(index + 2, totalSlides)).padStart(2, '0')}`;

  return (
    <article
      id={exportId}
      style={{
        backgroundColor: theme.bg,
        color: theme.text,
        borderColor: theme.border,
        fontFamily: font.bodyFontFamily,
        ...gridStyle,
      }}
      className={`${sizeClasses} ${theme.isDark ? 'dark-slide' : ''} ${
        exportId ? 'rounded-none border-0' : 'rounded-2xl border shadow-[var(--shadow-slide)]'
      } p-6 sm:p-8 flex flex-col justify-between relative select-none transition-colors duration-200 overflow-hidden box-border`}
    >
      {/* Top Brand / Company Header Row */}
      <div className="flex items-center justify-between gap-2 shrink-0 min-h-[16px]">
        {brand.showCompanyHeader !== false ? (
          <div className="flex items-center gap-1.5 min-w-0">
            <span style={{ color: brand.accentColor }} className="flex items-center shrink-0">
              <TrendingUp className="w-3.5 h-3.5 stroke-[2.5]" />
            </span>
            <span
              style={{ color: brand.accentColor }}
              className="font-mono text-[10px] font-bold tracking-[0.1em] uppercase truncate"
            >
              {brand.companyName || brand.brandLogo || 'COMPANY'}
            </span>
          </div>
        ) : (
          <span />
        )}

        <span
          style={{ color: theme.subtext }}
          className="font-mono text-[9.5px] font-medium tracking-[0.08em] uppercase shrink-0"
        >
          {isCta ? 'FOLLOW + SAVE' : 'SWIPE →'}
        </span>
      </div>

      {/* Center Main Content Area */}
      <div className="my-auto py-3 space-y-3 min-h-0">
        {/* Category / Step Pill */}
        <div className="flex items-center gap-2 flex-wrap">
          <span
            key={`tag-${slide.id}-${slide.tag}`}
            contentEditable={interactive}
            suppressContentEditableWarning
            onBlur={(e) => commitText('tag', e)}
            style={{ backgroundColor: theme.pillBg, color: brand.accentColor }}
            className={`inline-block px-2.5 py-0.5 rounded-md font-mono text-[9.5px] font-bold tracking-[0.1em] uppercase ${
              interactive ? 'cursor-text' : ''
            }`}
          >
            {slide.tag || 'INSIGHT'}
          </span>
          {slide.step && (
            <span style={{ color: theme.subtext }} className="font-mono text-[10px] font-semibold">
              · POINT {slide.step}
            </span>
          )}
        </div>

        {/* Editable Headline */}
        <h2
          key={`title-${slide.id}-${slide.title}`}
          contentEditable={interactive}
          suppressContentEditableWarning
          onBlur={(e) => commitText('title', e)}
          style={{ fontFamily: font.headingFontFamily }}
          className={`${font.headingClass} ${headlineSize} text-balance ${
            interactive ? 'cursor-text' : ''
          }`}
        >
          {slide.title}
        </h2>

        {/* Editable Body / Subtitle Paragraph */}
        {(slide.subtitle || interactive) && (
          <p
            key={`subtitle-${slide.id}-${slide.subtitle ?? ''}`}
            contentEditable={interactive}
            suppressContentEditableWarning
            onBlur={(e) => commitText('subtitle', e)}
            style={{ color: theme.subtext }}
            className={`${font.bodyClass} text-[12px] sm:text-[13px] leading-[1.58] ${
              interactive ? 'cursor-text' : ''
            }`}
          >
            {slide.subtitle || ''}
          </p>
        )}

        {/* LAYOUT: BULLETS */}
        {slide.type === 'bullets' && slide.bullets && slide.bullets.length > 0 && (
          <ul className="space-y-2 pt-1">
            {slide.bullets.slice(0, 4).map((bullet, bIdx) => (
              <li key={`${slide.id}-b-${bIdx}`} className="flex items-start gap-2.5">
                <span
                  style={{
                    backgroundColor: theme.pillBg,
                    color: brand.accentColor,
                  }}
                  className="w-5 h-5 rounded-md font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums"
                >
                  {bIdx + 1}
                </span>
                <span
                  key={`btxt-${slide.id}-${bIdx}-${bullet}`}
                  contentEditable={interactive}
                  suppressContentEditableWarning
                  onBlur={(e) => commitBullet(bIdx, e)}
                  style={{ color: theme.text }}
                  className={`text-[11.5px] sm:text-[12px] leading-[1.45] flex-1 ${
                    interactive ? 'cursor-text' : ''
                  }`}
                >
                  {bullet}
                </span>
              </li>
            ))}
          </ul>
        )}

        {/* LAYOUT: COMPARISON */}
        {slide.type === 'comparison' && (
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div
              style={{
                borderColor: theme.border,
                backgroundColor: theme.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(17,24,39,0.02)',
              }}
              className="rounded-xl border p-3 space-y-2"
            >
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                  <X className="w-2.5 h-2.5 stroke-[3]" />
                </span>
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-wider truncate">
                  {slide.comparisonLeftTitle || 'Avoid'}
                </span>
              </div>
              <ul className="space-y-1.5">
                {(slide.comparisonLeftItems || []).slice(0, 3).map((item, idx) => (
                  <li
                    key={idx}
                    style={{ color: theme.subtext }}
                    className="text-[10.5px] leading-[1.35] flex items-start gap-1.5"
                  >
                    <span className="text-rose-400 shrink-0">–</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{
                borderColor: `${brand.accentColor}40`,
                backgroundColor: theme.pillBg,
              }}
              className="rounded-xl border p-3 space-y-2"
            >
              <div className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
                <span
                  style={{ color: brand.accentColor }}
                  className="font-mono text-[9.5px] font-bold uppercase tracking-wider truncate"
                >
                  {slide.comparisonRightTitle || 'Do This'}
                </span>
              </div>
              <ul className="space-y-1.5">
                {(slide.comparisonRightItems || []).slice(0, 3).map((item, idx) => (
                  <li
                    key={idx}
                    style={{ color: theme.text }}
                    className="text-[10.5px] leading-[1.35] font-medium flex items-start gap-1.5"
                  >
                    <span className="text-emerald-600 shrink-0">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* LAYOUT: STAT */}
        {slide.type === 'stat' && (
          <div
            style={{
              borderColor: theme.border,
              backgroundColor: theme.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(17,24,39,0.02)',
            }}
            className="rounded-xl border p-4 space-y-1.5 mt-1"
          >
            <div
              key={`stat-${slide.id}-${slide.statNumber ?? ''}`}
              contentEditable={interactive}
              suppressContentEditableWarning
              onBlur={(e) => commitText('statNumber', e)}
              style={{ color: brand.accentColor, fontFamily: font.headingFontFamily }}
              className={`text-[42px] sm:text-[48px] font-extrabold leading-none tracking-tight tabular-nums ${
                interactive ? 'cursor-text' : ''
              }`}
            >
              {slide.statNumber || '4.2x'}
            </div>
            {slide.statLabel && (
              <p
                key={`statlbl-${slide.id}-${slide.statLabel}`}
                contentEditable={interactive}
                suppressContentEditableWarning
                onBlur={(e) => commitText('statLabel', e)}
                style={{ color: theme.subtext }}
                className={`text-[11.5px] leading-[1.45] ${interactive ? 'cursor-text' : ''}`}
              >
                {slide.statLabel}
              </p>
            )}
          </div>
        )}

        {/* LAYOUT: QUOTE */}
        {slide.type === 'quote' && (
          <div
            style={{
              borderColor: theme.border,
              backgroundColor: theme.isDark ? 'rgba(255,255,255,0.03)' : 'rgba(17,24,39,0.02)',
            }}
            className="rounded-xl border p-4 space-y-2.5 mt-1"
          >
            <p
              key={`quote-${slide.id}-${slide.quoteContent ?? ''}`}
              contentEditable={interactive}
              suppressContentEditableWarning
              onBlur={(e) => commitText('quoteContent', e)}
              style={{ color: theme.text }}
              className={`text-[12.5px] sm:text-[13.5px] italic leading-[1.55] font-medium ${
                interactive ? 'cursor-text' : ''
              }`}
            >
              “{slide.quoteContent || 'Clarity is the ultimate competitive edge.'}”
            </p>
            {slide.quoteAuthor && (
              <div className="flex items-center gap-2">
                <span style={{ backgroundColor: brand.accentColor }} className="w-4 h-[2px] rounded-full" />
                <span
                  key={`qauth-${slide.id}-${slide.quoteAuthor}`}
                  contentEditable={interactive}
                  suppressContentEditableWarning
                  onBlur={(e) => commitText('quoteAuthor', e)}
                  style={{ color: brand.accentColor }}
                  className={`font-mono text-[10px] font-bold uppercase tracking-wider ${
                    interactive ? 'cursor-text' : ''
                  }`}
                >
                  {slide.quoteAuthor}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Accent Divider Bar */}
        <div style={{ backgroundColor: brand.accentColor }} className="w-9 h-[3px] rounded-full" />

        {/* Sub-caption / Guide Indicator */}
        <div className="flex items-center gap-2 pt-0.5">
          <span
            style={{ color: brand.accentColor, borderColor: `${brand.accentColor}40` }}
            className="w-4 h-4 rounded border flex items-center justify-center shrink-0"
          >
            <BookOpen className="w-2.5 h-2.5" />
          </span>
          <span
            key={`fnote-${slide.id}-${slide.footerNote ?? ''}`}
            contentEditable={interactive}
            suppressContentEditableWarning
            onBlur={(e) => commitText('footerNote', e)}
            style={{ color: theme.subtext }}
            className={`font-mono text-[9.5px] font-medium tracking-[0.07em] uppercase ${
              interactive ? 'cursor-text' : ''
            }`}
          >
            {slide.footerNote || defaultFooterNote}
          </span>
        </div>
      </div>

      {/* Bottom Author Signature Footer */}
      <div
        style={{ borderColor: theme.border }}
        className="pt-3.5 border-t flex items-center justify-between gap-2 shrink-0"
      >
        {brand.showAuthorFooter !== false ? (
          <div className="flex items-center gap-2.5 min-w-0">
            {brand.avatarUrl ? (
              <img
                src={brand.avatarUrl}
                alt={brand.name}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover shrink-0 border"
                style={{ borderColor: theme.border }}
              />
            ) : (
              <div
                style={{
                  backgroundColor: theme.isDark ? '#1E293B' : '#111827',
                  color: '#FFFFFF',
                }}
                className="w-7 h-7 rounded-full flex items-center justify-center font-mono text-[10px] font-bold shrink-0"
              >
                {getInitials(brand.name)}
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-bold leading-tight truncate">
                {brand.name || 'User Name'}
              </div>
              <div style={{ color: theme.subtext }} className="text-[9.5px] leading-tight truncate mt-0.5">
                {brand.handle || 'LinkedIn Creator'}
                {!brand.showCompanyHeader && brand.companyName ? ` · ${brand.companyName}` : ''}
              </div>
            </div>
          </div>
        ) : (
          <div className="text-[10px] font-mono uppercase tracking-wider truncate" style={{ color: theme.subtext }}>
            {brand.companyName || brand.brandLogo || ''}
          </div>
        )}

        <span
          style={{ color: theme.subtext }}
          className="font-mono text-[10px] font-semibold tabular-nums shrink-0"
        >
          {currentNum} / {totalNum}
        </span>
      </div>
    </article>
  );
};
