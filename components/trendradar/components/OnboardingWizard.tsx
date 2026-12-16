import React, { useState } from 'react';
import {
  Sparkles,
  Check,
  ChevronRight,
  ChevronLeft,
  X,
  Globe,
  Radio,
  Layers,
  ArrowRight,
  Languages,
  Compass,
  Cpu,
  Code2,
  Briefcase,
  Rocket,
  TrendingUp,
  Megaphone,
  Palette,
  ShoppingBag,
  Car,
  Building2,
  Trophy,
  Film,
  Activity,
  GraduationCap,
  Gamepad2,
  ShieldCheck,
  Leaf,
  Atom,
  Landmark
} from 'lucide-react';
import { Geography, Industry, UserPreferences } from '../types/index';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Cpu,
  Code2,
  Briefcase,
  Rocket,
  TrendingUp,
  Megaphone,
  Palette,
  ShoppingBag,
  Car,
  Building2,
  Trophy,
  Film,
  Activity,
  GraduationCap,
  Gamepad2,
  ShieldCheck,
  Leaf,
  Atom,
  Compass,
  Landmark
};

interface OnboardingWizardProps {
  industries: Industry[];
  initialPreferences: UserPreferences;
  onComplete: (updatedPrefs: UserPreferences) => void;
  onSkip: () => void;
}

interface RegionOption {
  id: Geography;
  name: string;
  flag: string;
  description: string;
}

const REGION_OPTIONS: RegionOption[] = [
  { id: 'india', name: 'India', flag: '🇮🇳', description: 'NSE/BSE, Tier-1 Tech, IndiaAI Mission, DPI & Startups' },
  { id: 'global', name: 'Global Markets', flag: '🌐', description: 'Cross-border macro, multinational earnings & global tech' },
  { id: 'us', name: 'United States', flag: '🇺🇸', description: 'Silicon Valley, Wall Street, Fed Monetary Policy & VC' },
  { id: 'uk', name: 'United Kingdom & Europe', flag: '🇬🇧', description: 'EU AI Act, London FinTech, Clean Energy' },
  { id: 'sg', name: 'Singapore & ASEAN', flag: '🇸🇬', description: 'Southeast Asian trade hubs, tech unicorns & logistics' },
  { id: 'ae', name: 'UAE & Middle East', flag: '🇦🇪', description: 'Sovereign wealth capital, AI hubs & MENA expansion' },
  { id: 'de', name: 'Germany', flag: '🇩🇪', description: 'Precision engineering, automotive EVs & industry 4.0' },
  { id: 'jp', name: 'Japan', flag: '🇯🇵', description: 'Advanced robotics, Tokyo Exchange & semiconductor supply' }
];

interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'es', label: 'Spanish', nativeLabel: 'Español' },
  { code: 'de', label: 'German', nativeLabel: 'Deutsch' },
  { code: 'ja', label: 'Japanese', nativeLabel: '日本語' },
  { code: 'fr', label: 'French', nativeLabel: 'Français' }
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  industries,
  initialPreferences,
  onComplete,
  onSkip
}) => {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const totalSteps = 4;

  // Working state initialized from user preferences
  const [selectedIndustries, setSelectedIndustries] = useState<Set<string>>(
    new Set(initialPreferences.followedIndustries || ['ai', 'tech_software', 'business_economy', 'startups_vc'])
  );

  const [selectedRegions, setSelectedRegions] = useState<Set<Geography>>(
    new Set(initialPreferences.preferredRegions || [initialPreferences.geography || 'india', 'global'])
  );

  const [primaryGeography, setPrimaryGeography] = useState<Geography>(
    initialPreferences.geography || 'india'
  );

  const [selectedLanguages, setSelectedLanguages] = useState<Set<string>>(
    new Set(initialPreferences.preferredLanguages || ['en'])
  );

  const [readingSpeed, setReadingSpeed] = useState<number>(
    initialPreferences.readingSpeedMins || 3
  );

  // Industry Preset Bundles
  const applyIndustryPreset = (presetIds: string[]) => {
    setSelectedIndustries(new Set(presetIds));
  };

  const toggleIndustry = (id: string) => {
    setSelectedIndustries(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size > 1) next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleRegion = (id: Geography) => {
    setSelectedRegions(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size > 1) next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });

    if (id === 'india' || id === 'global' || id === 'us') {
      setPrimaryGeography(id);
    }
  };

  const toggleLanguage = (code: string) => {
    setSelectedLanguages(prev => {
      const next = new Set(prev);
      if (next.has(code)) {
        if (next.size > 1) next.delete(code);
      } else {
        next.add(code);
      }
      return next;
    });
  };

  const handleFinish = () => {
    const finalPrefs: UserPreferences = {
      ...initialPreferences,
      geography: primaryGeography,
      preferredRegions: Array.from(selectedRegions),
      followedIndustries: Array.from(selectedIndustries),
      preferredLanguages: Array.from(selectedLanguages),
      readingSpeedMins: readingSpeed,
      onboardingCompleted: true
    };
    onComplete(finalPrefs);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-md animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-3xl max-h-[92vh] overflow-hidden bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Progress & Skip Bar */}
        <div className="px-6 py-4 border-b border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-4 shrink-0 bg-neutral-50/50 dark:bg-neutral-900/50">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-xs">
              <Radio className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-xs font-bold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
                <span>Personalize TrendRadar AI</span>
                <span className="text-[10px] text-neutral-400 font-mono">
                  Step {currentStep} of {totalSteps}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Step Progress Dots */}
            <div className="hidden sm:flex items-center gap-1.5">
              {[1, 2, 3, 4].map(s => (
                <div
                  key={s}
                  className={`h-1.5 rounded-full transition-all ${
                    s === currentStep
                      ? 'w-6 bg-indigo-600'
                      : s < currentStep
                      ? 'w-2 bg-indigo-400 dark:bg-indigo-500'
                      : 'w-2 bg-neutral-200 dark:bg-neutral-800'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={onSkip}
              className="text-xs font-medium text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 transition-colors px-2 py-1"
            >
              Skip setup
            </button>
          </div>
        </div>

        {/* Wizard Step Body */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-7 space-y-6">
          {/* STEP 1: INDUSTRIES */}
          {currentStep === 1 && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">
                  Step 1 · Sector Intelligence
                </span>
                <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
                  Which industries would you like to track?
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Select at least one sector. TrendRadar AI will calibrate your daily morning briefing and trend momentum rankings accordingly.
                </p>
              </div>

              {/* Quick Preset Packs */}
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800/80 space-y-2">
                <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400 block">
                  Quick Industry Packs:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => applyIndustryPreset(['ai', 'tech_software', 'startups_vc', 'cybersecurity'])}
                    className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-indigo-400 text-neutral-700 dark:text-neutral-300 font-medium transition-colors"
                  >
                    Tech & Startups Pack
                  </button>
                  <button
                    type="button"
                    onClick={() => applyIndustryPreset(['finance_markets', 'business_economy', 'ecommerce_retail', 'real_estate_construction'])}
                    className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-indigo-400 text-neutral-700 dark:text-neutral-300 font-medium transition-colors"
                  >
                    Finance & Business Pack
                  </button>
                  <button
                    type="button"
                    onClick={() => applyIndustryPreset(['ai', 'science_research', 'climate_energy', 'healthcare'])}
                    className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 hover:border-indigo-400 text-neutral-700 dark:text-neutral-300 font-medium transition-colors"
                  >
                    Deep Tech & Climate Pack
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIndustries(new Set(industries.map(i => i.id)))}
                    className="px-2.5 py-1 text-xs rounded-lg bg-neutral-100 dark:bg-neutral-700/60 text-neutral-600 dark:text-neutral-300 font-medium hover:text-neutral-900 transition-colors"
                  >
                    Select All (20)
                  </button>
                </div>
              </div>

              {/* 20 Industries Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
                {industries.map((ind) => {
                  const Icon = ICON_MAP[ind.icon] || Layers;
                  const isSelected = selectedIndustries.has(ind.id);

                  return (
                    <div
                      key={ind.id}
                      onClick={() => toggleIndustry(ind.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-all flex items-start gap-3 select-none ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-600 shadow-2xs'
                          : 'bg-white dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                        isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400'
                      }`}>
                        <Icon className="w-4 h-4" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate">
                            {ind.name}
                          </h4>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 line-clamp-1 mt-0.5">
                          {ind.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-right text-xs text-neutral-400 tabular-nums">
                {selectedIndustries.size} of {industries.length} industries selected
              </div>
            </div>
          )}

          {/* STEP 2: GEOGRAPHIC REGIONS */}
          {currentStep === 2 && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">
                  Step 2 · Geographic Focus
                </span>
                <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
                  Select your primary news regions
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Follow specific regional desks to personalize your top headlines, breaking alerts, and macro commentary.
                </p>
              </div>

              {/* Primary Region Radio */}
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Default View on Startup:
                </span>
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setPrimaryGeography('india')}
                    className={`px-3 py-1 rounded-md font-medium transition-colors ${
                      primaryGeography === 'india'
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs font-bold'
                        : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                    }`}
                  >
                    🇮🇳 India Desk
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrimaryGeography('global')}
                    className={`px-3 py-1 rounded-md font-medium transition-colors ${
                      primaryGeography === 'global'
                        ? 'bg-white dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100 shadow-2xs font-bold'
                        : 'text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200'
                    }`}
                  >
                    🌐 Global Desk
                  </button>
                </div>
              </div>

              {/* Regions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {REGION_OPTIONS.map((region) => {
                  const isSelected = selectedRegions.has(region.id);

                  return (
                    <div
                      key={region.id}
                      onClick={() => toggleRegion(region.id)}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 select-none ${
                        isSelected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-600 shadow-2xs'
                          : 'bg-white dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700'
                      }`}
                    >
                      <span className="text-2xl mt-0.5">{region.flag}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-bold text-neutral-900 dark:text-neutral-100">
                            {region.name}
                          </h4>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5 leading-relaxed">
                          {region.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="text-right text-xs text-neutral-400 tabular-nums">
                {selectedRegions.size} of {REGION_OPTIONS.length} regional feeds enabled
              </div>
            </div>
          )}

          {/* STEP 3: LANGUAGES & INTELLIGENCE */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 block mb-1">
                  Step 3 · Languages & Delivery
                </span>
                <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
                  Preferred reading languages & delivery
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Configure language preferences and reading pacing for your executive summaries.
                </p>
              </div>

              {/* Language Options */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-2">
                  Select Languages for News & Summaries:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {LANGUAGE_OPTIONS.map((lang) => {
                    const isSelected = selectedLanguages.has(lang.code);

                    return (
                      <button
                        key={lang.code}
                        type="button"
                        onClick={() => toggleLanguage(lang.code)}
                        className={`p-3 rounded-xl border text-left flex items-center justify-between transition-all ${
                          isSelected
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-500 text-indigo-950 dark:text-indigo-200 font-semibold shadow-2xs'
                            : 'bg-white dark:bg-neutral-800/60 border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold">{lang.label}</div>
                          <div className="text-[11px] text-neutral-400">{lang.nativeLabel}</div>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reading Cadence Slider */}
              <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                  <span>Target Briefing Read Time:</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400">{readingSpeed} minutes</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="7"
                  value={readingSpeed}
                  onChange={(e) => setReadingSpeed(Number(e.target.value))}
                  className="w-full accent-indigo-600"
                />
                <p className="text-[11px] text-neutral-400">
                  Calibrates the density of your morning briefing and executive key point condensations.
                </p>
              </div>
            </div>
          )}

          {/* STEP 4: REVIEW & CONFIRMATION */}
          {currentStep === 4 && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
                  Step 4 · Confirmation
                </span>
                <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100 tracking-tight">
                  Your TrendRadar AI is calibrated!
                </h2>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                  Here is the profile we created based on your preferences. You can adjust this anytime in Settings.
                </p>
              </div>

              {/* Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                    Followed Sectors
                  </span>
                  <div className="text-xl font-bold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                    {selectedIndustries.size} Industries
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1 truncate">
                    {Array.from(selectedIndustries).slice(0, 3).map(id => industries.find(i => i.id === id)?.name).filter(Boolean).join(', ')}...
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                    Primary Geography
                  </span>
                  <div className="text-xl font-bold capitalize text-neutral-900 dark:text-neutral-100">
                    {primaryGeography === 'india' ? '🇮🇳 India Desk' : '🌐 Global Desk'}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1">
                    +{selectedRegions.size - 1} additional regions tracked
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-neutral-50 dark:bg-neutral-800/40 border border-neutral-200 dark:border-neutral-800">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400 block mb-1">
                    Languages & Pacing
                  </span>
                  <div className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
                    {Array.from(selectedLanguages).map(c => c.toUpperCase()).join(', ')}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-1">
                    ~{readingSpeed} min read pacing
                  </div>
                </div>
              </div>

              {/* What Happens Next Callout */}
              <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/50 space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  <Sparkles className="w-4 h-4" />
                  <span>Next: Automatic Feed Personalization</span>
                </div>
                <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">
                  When you launch your radar, your Daily Briefing will prioritize your chosen sectors and geography. You can explore explainable trend scores, draft social posts in Content Studio, and ask grounded AI questions anytime.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Navigation Buttons */}
        <div className="px-6 py-4 border-t border-neutral-100 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-900/50 flex items-center justify-between gap-3 shrink-0">
          <div>
            {currentStep > 1 && (
              <button
                type="button"
                onClick={() => setCurrentStep(prev => Math.max(1, prev - 1))}
                className="px-3.5 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors inline-flex items-center gap-1.5"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {currentStep < totalSteps ? (
              <button
                type="button"
                onClick={() => setCurrentStep(prev => Math.min(totalSteps, prev + 1))}
                className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors inline-flex items-center gap-1.5 shadow-2xs"
              >
                <span>Continue</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-6 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors inline-flex items-center gap-2 shadow-xs"
              >
                <span>Launch My TrendRadar</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
