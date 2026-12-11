"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  Contrast,
  Eye,
  Layers,
  RotateCcw,
  Settings,
  Type,
} from "lucide-react";
import { ColourGraph } from "./panels/ColourGraph";
import { ConfigPanel } from "./panels/ConfigPanel";
import { ExportPanel } from "./panels/ExportPanel";
import { HarmonyContrastPanel } from "./panels/HarmonyContrastPanel";
import { LivePreview } from "./panels/LivePreview";
import { SavedPalettesPanel } from "./panels/SavedPalettesPanel";
import { ShadesPanel } from "./panels/ShadesPanel";
import {
  ColourAdjustments,
  ColourFormat,
  GenerationMode,
  GeneratorSettings,
  PresetColour,
  SHADE_LEVELS,
  SavedPalette,
  ShadeEntry,
  ShadeLevel,
  TypographySettings,
  WorkspaceTab,
} from "./types/palette";
import {
  buildShadeEntry,
  generatePaletteScale,
  generateRandomColour,
  hexToOklch,
  oklchToHex,
} from "./utils/colorScience";
import { copyToClipboard, generateHexListExport } from "./utils/exporters";

const STORAGE_KEY_SAVED = "aivora_tailwind_saved_palettes_v1";
const STORAGE_KEY_RECENT = "aivora_tailwind_active_state_v1";

const DEFAULT_BASE_HEX = "#3B82F6";
const DEFAULT_ADJUSTMENTS: ColourAdjustments = {
  temperature: 0,
  saturation: 0,
  brightness: 0,
};

const FORMAT_OPTIONS: { id: ColourFormat; label: string }[] = [
  { id: "hex", label: "HEX" },
  { id: "rgb", label: "RGB" },
  { id: "hsl", label: "HSL" },
  { id: "oklch", label: "OKLCH" },
];

interface PersistedWorkspace {
  baseHex: string;
  colourName: string;
  paletteName: string;
  mode: GenerationMode;
  adjustments: ColourAdjustments;
}

export default function TailwindShadeGeneratorRunner() {
  const skipNextRegenRef = useRef(false);
  const hasHydratedRef = useRef(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("shades");
  const [openMenu, setOpenMenu] = useState<"typography" | "settings" | null>(
    null,
  );

  const [baseHex, setBaseHex] = useState<string>(DEFAULT_BASE_HEX);
  const [colourName, setColourName] = useState<string>("primary");
  const [paletteName, setPaletteName] = useState<string>("Tailwind Blue");
  const [mode, setMode] = useState<GenerationMode>("classic");
  const [adjustments, setAdjustments] =
    useState<ColourAdjustments>(DEFAULT_ADJUSTMENTS);

  const [colourFormat, setColourFormat] = useState<ColourFormat>("hex");
  const [selectedLevel, setSelectedLevel] = useState<ShadeLevel>(500);

  const [typography, setTypography] = useState<TypographySettings>({
    codeFontSize: "md",
    uppercaseHex: true,
    compactRows: false,
  });

  const [settings, setSettings] = useState<GeneratorSettings>({
    anchorBaseAt500: true,
    gamutClamp: true,
    showContrastBadges: true,
  });

  const [shades, setShades] = useState<ShadeEntry[]>(() =>
    generatePaletteScale({
      baseHex: DEFAULT_BASE_HEX,
      mode: "classic",
      adjustments: DEFAULT_ADJUSTMENTS,
      anchorBaseAt500: true,
      gamutClamp: true,
    }),
  );

  const [savedPalettes, setSavedPalettes] = useState<SavedPalette[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  // Load saved state after mount so SSR and initial client render match cleanly
  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem(STORAGE_KEY_SAVED);
      if (rawSaved) {
        const parsedSaved = JSON.parse(rawSaved);
        if (Array.isArray(parsedSaved)) setSavedPalettes(parsedSaved);
      }

      const rawRecent = localStorage.getItem(STORAGE_KEY_RECENT);
      if (rawRecent) {
        const parsedRecent = JSON.parse(rawRecent) as Partial<PersistedWorkspace>;
        if (typeof parsedRecent.baseHex === "string") {
          setBaseHex(parsedRecent.baseHex);
          if (typeof parsedRecent.colourName === "string") {
            setColourName(parsedRecent.colourName);
          }
          if (typeof parsedRecent.paletteName === "string") {
            setPaletteName(parsedRecent.paletteName);
          }
          if (parsedRecent.mode) {
            setMode(parsedRecent.mode);
          }
          if (parsedRecent.adjustments) {
            setAdjustments(parsedRecent.adjustments);
          }
        }
      }
    } catch {
      // Ignore storage failures
    } finally {
      hasHydratedRef.current = true;
    }
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  // Regenerate non-locked shades whenever base colour, mode, adjustments, or settings change
  useEffect(() => {
    if (skipNextRegenRef.current) {
      skipNextRegenRef.current = false;
      return;
    }
    setShades((prev) =>
      generatePaletteScale({
        baseHex,
        mode,
        adjustments,
        anchorBaseAt500: settings.anchorBaseAt500,
        gamutClamp: settings.gamutClamp,
        existingShades: prev,
      }),
    );
  }, [
    baseHex,
    mode,
    adjustments,
    settings.anchorBaseAt500,
    settings.gamutClamp,
  ]);

  // Persist active workspace state in localStorage
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    try {
      const payload: PersistedWorkspace = {
        baseHex,
        colourName,
        paletteName,
        mode,
        adjustments,
      };
      localStorage.setItem(STORAGE_KEY_RECENT, JSON.stringify(payload));
    } catch {
      // Storage quota or restricted context
    }
  }, [baseHex, colourName, paletteName, mode, adjustments]);

  // Persist saved palettes list in localStorage
  useEffect(() => {
    if (!hasHydratedRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY_SAVED, JSON.stringify(savedPalettes));
    } catch {
      // Ignore storage failures
    }
  }, [savedPalettes]);

  const handleCopyText = useCallback(
    async (text: string, label: string) => {
      const ok = await copyToClipboard(text);
      showToast(ok ? `Copied ${label}` : `Unable to copy ${label}`);
    },
    [showToast],
  );

  const handleDragShadeLightness = useCallback(
    (level: ShadeLevel, targetLightness: number) => {
      setShades((prev) =>
        prev.map((entry) => {
          if (entry.level !== level || entry.locked) return entry;
          const baselineL = entry.oklch.l - entry.customLightnessOffset;
          const nextOffset = Math.max(
            -0.38,
            Math.min(0.38, targetLightness - baselineL),
          );
          const nextHex = oklchToHex(
            {
              l: targetLightness,
              c: entry.oklch.c,
              h: entry.oklch.h,
            },
            settings.gamutClamp,
          );
          return buildShadeEntry(level, nextHex, {
            locked: false,
            isEdited: true,
            customLightnessOffset: nextOffset,
          });
        }),
      );
    },
    [settings.gamutClamp],
  );

  const handleEditShadeHex = useCallback((level: ShadeLevel, hex: string) => {
    setShades((prev) =>
      prev.map((entry) => {
        if (entry.level !== level) return entry;
        const newOklch = hexToOklch(hex);
        const baselineL = entry.oklch.l - entry.customLightnessOffset;
        return buildShadeEntry(level, hex, {
          locked: true,
          isEdited: true,
          customLightnessOffset: newOklch.l - baselineL,
        });
      }),
    );
    setSelectedLevel(level);
  }, []);

  const handleToggleLock = useCallback((level: ShadeLevel) => {
    setShades((prev) =>
      prev.map((entry) =>
        entry.level === level ? { ...entry, locked: !entry.locked } : entry,
      ),
    );
  }, []);

  const handleResetShade = useCallback(
    (level: ShadeLevel) => {
      const fresh = generatePaletteScale({
        baseHex,
        mode,
        adjustments,
        anchorBaseAt500: settings.anchorBaseAt500,
        gamutClamp: settings.gamutClamp,
      });
      const target = fresh.find((s) => s.level === level);
      if (!target) return;
      setShades((prev) =>
        prev.map((entry) => (entry.level === level ? target : entry)),
      );
      showToast(`Reset shade ${level}`);
    },
    [
      baseHex,
      mode,
      adjustments,
      settings.anchorBaseAt500,
      settings.gamutClamp,
      showToast,
    ],
  );

  const handleResetAllEdits = useCallback(() => {
    setShades((prev) => {
      const clearedOffsets = prev.map((s) => ({
        ...s,
        locked: s.isEdited ? false : s.locked,
        isEdited: false,
        customLightnessOffset: 0,
      }));
      return generatePaletteScale({
        baseHex,
        mode,
        adjustments,
        anchorBaseAt500: settings.anchorBaseAt500,
        gamutClamp: settings.gamutClamp,
        existingShades: clearedOffsets,
      });
    });
    showToast("Reset curve & manual shade edits");
  }, [
    baseHex,
    mode,
    adjustments,
    settings.anchorBaseAt500,
    settings.gamutClamp,
    showToast,
  ]);

  const handleUnlockAll = useCallback(() => {
    setShades((prev) => {
      const unlocked = prev.map((s) => ({ ...s, locked: false }));
      return generatePaletteScale({
        baseHex,
        mode,
        adjustments,
        anchorBaseAt500: settings.anchorBaseAt500,
        gamutClamp: settings.gamutClamp,
        existingShades: unlocked,
      });
    });
    showToast("Unlocked all shades");
  }, [
    baseHex,
    mode,
    adjustments,
    settings.anchorBaseAt500,
    settings.gamutClamp,
    showToast,
  ]);

  const handleSelectPreset = useCallback(
    (preset: PresetColour) => {
      setBaseHex(preset.hex);
      setColourName(preset.slug);
      setPaletteName(`Tailwind ${preset.name}`);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setShades((prev) =>
        prev.map((s) => ({
          ...s,
          isEdited: false,
          customLightnessOffset: 0,
        })),
      );
      showToast(`Loaded ${preset.name} preset`);
    },
    [showToast],
  );

  const handleRandomize = useCallback(() => {
    const rand = generateRandomColour();
    setBaseHex(rand.hex);
    setColourName(rand.colourName);
    setPaletteName(rand.paletteName);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setShades((prev) =>
      prev.map((s) => ({
        ...s,
        isEdited: false,
        customLightnessOffset: 0,
      })),
    );
    showToast(`Generated ${rand.paletteName} (${rand.hex})`);
  }, [showToast]);

  const handleSavePalette = useCallback(() => {
    const shadeRecord = {} as Record<ShadeLevel, string>;
    for (const s of shades) {
      shadeRecord[s.level] = s.hex;
    }
    const newEntry: SavedPalette = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      paletteName: paletteName.trim() || "Untitled Palette",
      colourName: colourName.trim() || "primary",
      baseHex,
      mode,
      adjustments: { ...adjustments },
      shades: shadeRecord,
      savedAt: new Date().toISOString(),
    };
    setSavedPalettes((prev) => [newEntry, ...prev.slice(0, 29)]);
    showToast(`Saved "${newEntry.paletteName}"`);
  }, [shades, paletteName, colourName, baseHex, mode, adjustments, showToast]);

  const handleLoadSavedPalette = useCallback(
    (palette: SavedPalette) => {
      skipNextRegenRef.current = true;
      setBaseHex(palette.baseHex);
      setColourName(palette.colourName);
      setPaletteName(palette.paletteName);
      setMode(palette.mode);
      setAdjustments(palette.adjustments ?? DEFAULT_ADJUSTMENTS);
      setShades(
        SHADE_LEVELS.map((lvl) =>
          buildShadeEntry(lvl, palette.shades[lvl] ?? palette.baseHex),
        ),
      );
      setActiveTab("shades");
      showToast(`Loaded "${palette.paletteName}"`);
    },
    [showToast],
  );

  const handleDeleteSavedPalette = useCallback(
    (id: string) => {
      setSavedPalettes((prev) => prev.filter((p) => p.id !== id));
      showToast("Removed palette from library");
    },
    [showToast],
  );

  const handleResetWorkspace = useCallback(() => {
    setBaseHex(DEFAULT_BASE_HEX);
    setColourName("primary");
    setPaletteName("Tailwind Blue");
    setMode("classic");
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setSelectedLevel(500);
    setShades(
      generatePaletteScale({
        baseHex: DEFAULT_BASE_HEX,
        mode: "classic",
        adjustments: DEFAULT_ADJUSTMENTS,
        anchorBaseAt500: settings.anchorBaseAt500,
        gamutClamp: settings.gamutClamp,
      }),
    );
    showToast("Workspace reset to #3B82F6");
  }, [settings.anchorBaseAt500, settings.gamutClamp, showToast]);

  const handleCopyFullPalette = useCallback(() => {
    const text = generateHexListExport({
      paletteName,
      colourName,
      baseHex,
      mode,
      shades,
      uppercaseHex: typography.uppercaseHex,
    });
    handleCopyText(text, "Complete 50–950 Palette");
  }, [
    paletteName,
    colourName,
    baseHex,
    mode,
    shades,
    typography.uppercaseHex,
    handleCopyText,
  ]);

  const hasCustomOffsets = useMemo(
    () =>
      shades.some(
        (s) => s.isEdited || Math.abs(s.customLightnessOffset) > 0.001,
      ),
    [shades],
  );

  const WORKSPACE_TABS: {
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "shades", label: "Shades & Export", icon: Layers },
    { id: "preview", label: "Live UI Preview", icon: Eye },
    { id: "harmony", label: "Harmonies & Contrast", icon: Contrast },
    { id: "saved", label: `Saved (${savedPalettes.length})`, icon: Bookmark },
  ];

  return (
    <div className="space-y-5 text-[#171614]">
      {/* Studio Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E8E6DF] bg-[#FFFFFF] px-4 py-3 shadow-2xs">
        <div className="flex items-center gap-2 text-xs text-[#62605A]">
          <span
            className="h-3.5 w-3.5 rounded border border-black/10 shrink-0"
            style={{ backgroundColor: baseHex }}
          />
          <span className="font-medium text-[#171614]">{paletteName}</span>
          <span className="font-mono text-[#8C8980]">
            {typography.uppercaseHex
              ? baseHex.toUpperCase()
              : baseHex.toLowerCase()}
          </span>
        </div>

        <div
          ref={menuContainerRef}
          className="relative flex flex-wrap items-center gap-2"
        >
          <div
            role="group"
            aria-label="Colour notation mode"
            className="flex items-center rounded-lg border border-[#E5E3DC] bg-[#F5F4F0] p-0.5"
          >
            {FORMAT_OPTIONS.map((opt) => {
              const active = colourFormat === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setColourFormat(opt.id)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors whitespace-nowrap ${
                    active
                      ? "bg-[#181816] text-[#FFFFFF] font-semibold shadow-2xs"
                      : "text-[#62605A] hover:text-[#171614]"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) =>
                prev === "typography" ? null : "typography",
              )
            }
            aria-label="Typography display settings"
            aria-expanded={openMenu === "typography"}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              openMenu === "typography"
                ? "border-[#181816] bg-[#181816] text-[#FFFFFF]"
                : "border-[#E5E3DC] bg-[#FFFFFF] text-[#52504B] hover:bg-[#F7F6F2] hover:text-[#171614]"
            }`}
          >
            <Type className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() =>
              setOpenMenu((prev) => (prev === "settings" ? null : "settings"))
            }
            aria-label="Generator settings"
            aria-expanded={openMenu === "settings"}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
              openMenu === "settings"
                ? "border-[#181816] bg-[#181816] text-[#FFFFFF]"
                : "border-[#E5E3DC] bg-[#FFFFFF] text-[#52504B] hover:bg-[#F7F6F2] hover:text-[#171614]"
            }`}
          >
            <Settings className="h-3.5 w-3.5" />
          </button>

          {openMenu === "typography" && (
            <div className="absolute right-0 top-11 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-4 shadow-lg shadow-black/10">
              <h2 className="mb-3 text-xs font-semibold text-[#171614]">
                Typography &amp; Density
              </h2>
              <div className="space-y-3.5">
                <div>
                  <span className="mb-1.5 block text-[11px] text-[#62605A]">
                    Code &amp; HEX Font Size
                  </span>
                  <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#E5E3DC] bg-[#F5F4F0] p-0.5">
                    {(["sm", "md", "lg"] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() =>
                          setTypography({ ...typography, codeFontSize: sz })
                        }
                        className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                          typography.codeFontSize === sz
                            ? "bg-[#181816] font-semibold text-[#FFFFFF]"
                            : "text-[#62605A] hover:text-[#171614]"
                        }`}
                      >
                        {sz === "sm"
                          ? "Small"
                          : sz === "md"
                            ? "Medium"
                            : "Large"}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="text-xs text-[#2B2A26]">
                    Uppercase HEX codes
                  </span>
                  <input
                    type="checkbox"
                    checked={typography.uppercaseHex}
                    onChange={(e) =>
                      setTypography({
                        ...typography,
                        uppercaseHex: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded accent-[#181816]"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-3">
                  <span className="text-xs text-[#2B2A26]">
                    Compact shade rows
                  </span>
                  <input
                    type="checkbox"
                    checked={typography.compactRows}
                    onChange={(e) =>
                      setTypography({
                        ...typography,
                        compactRows: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded accent-[#181816]"
                  />
                </label>
              </div>
            </div>
          )}

          {openMenu === "settings" && (
            <div className="absolute right-0 top-11 z-50 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#E5E3DC] bg-[#FFFFFF] p-4 shadow-lg shadow-black/10">
              <h2 className="mb-3 text-xs font-semibold text-[#171614]">
                Engine Preferences
              </h2>
              <div className="space-y-3.5">
                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <span>
                    <span className="block text-xs font-medium text-[#171614]">
                      Anchor base colour at 500
                    </span>
                    <span className="block text-[11px] text-[#78756C]">
                      Keeps your exact input HEX on shade 500 in Classic mode
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.anchorBaseAt500}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        anchorBaseAt500: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#181816]"
                  />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <span>
                    <span className="block text-xs font-medium text-[#171614]">
                      sRGB gamut chroma clamping
                    </span>
                    <span className="block text-[11px] text-[#78756C]">
                      Prevents hue shift on bright highlights and deep tones
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.gamutClamp}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        gamutClamp: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#181816]"
                  />
                </label>

                <label className="flex cursor-pointer items-start justify-between gap-3">
                  <span>
                    <span className="block text-xs font-medium text-[#171614]">
                      Show WCAG contrast ratios
                    </span>
                    <span className="block text-[11px] text-[#78756C]">
                      Display contrast vs white and dark text on shade rows
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.showContrastBadges}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        showContrastBadges: e.target.checked,
                      })
                    }
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-[#181816]"
                  />
                </label>

                <div className="border-t border-[#EFECE5] pt-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      handleResetWorkspace();
                      setOpenMenu(null);
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E5E3DC] bg-[#F7F6F2] px-3 py-2 text-xs font-medium text-[#171614] transition-colors hover:bg-[#EFECE5]"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#52504B]" />
                    Reset to Default (#3B82F6)
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Section 1: Interactive Horizontal Colour Graph */}
      <ColourGraph
        shades={shades}
        selectedLevel={selectedLevel}
        onSelectLevel={setSelectedLevel}
        onDragShadeLightness={handleDragShadeLightness}
        onCopyText={handleCopyText}
        onResetCurve={handleResetAllEdits}
        onRandomize={handleRandomize}
        onSavePalette={handleSavePalette}
        colourFormat={colourFormat}
        uppercaseHex={typography.uppercaseHex}
        paletteName={paletteName}
        hasCustomOffsets={hasCustomOffsets}
      />

      {/* Section 2 & 3: Configuration Panel + Shades / Export / Preview / Harmonies */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[360px_minmax(0,1fr)]">
        <ConfigPanel
          baseHex={baseHex}
          onChangeBaseHex={setBaseHex}
          colourName={colourName}
          onChangeColourName={setColourName}
          paletteName={paletteName}
          onChangePaletteName={setPaletteName}
          mode={mode}
          onChangeMode={setMode}
          adjustments={adjustments}
          onChangeAdjustments={setAdjustments}
          onSelectPreset={handleSelectPreset}
          onCopyText={handleCopyText}
          uppercaseHex={typography.uppercaseHex}
        />

        <div className="min-w-0 space-y-4">
          <div
            role="tablist"
            aria-label="Palette studio sections"
            className="flex items-center gap-1 overflow-x-auto rounded-xl border border-[#E8E6DF] bg-[#FFFFFF] p-1 shadow-2xs"
          >
            {WORKSPACE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-1 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#181816] font-semibold text-[#FFFFFF]"
                      : "text-[#62605A] hover:bg-[#F5F4F0] hover:text-[#171614]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {activeTab === "shades" && (
            <div className="space-y-5">
              <ShadesPanel
                shades={shades}
                selectedLevel={selectedLevel}
                onSelectLevel={setSelectedLevel}
                onEditShadeHex={handleEditShadeHex}
                onToggleLock={handleToggleLock}
                onResetShade={handleResetShade}
                onResetAllEdits={handleResetAllEdits}
                onUnlockAll={handleUnlockAll}
                onCopyText={handleCopyText}
                onCopyFullPalette={handleCopyFullPalette}
                colourFormat={colourFormat}
                typography={typography}
                showContrastBadges={settings.showContrastBadges}
              />

              <ExportPanel
                paletteName={paletteName}
                colourName={colourName}
                baseHex={baseHex}
                mode={mode}
                shades={shades}
                typography={typography}
                onCopyText={handleCopyText}
              />
            </div>
          )}

          {activeTab === "preview" && (
            <LivePreview
              shades={shades}
              colourName={colourName}
              paletteName={paletteName}
            />
          )}

          {activeTab === "harmony" && (
            <HarmonyContrastPanel
              baseHex={baseHex}
              shades={shades}
              onApplyBaseHex={(hex, label) => {
                setBaseHex(hex);
                if (label && label !== "Base") {
                  setPaletteName(`${paletteName.split(" ")[0]} ${label}`);
                }
                showToast(`Applied ${hex} as base colour`);
              }}
              onCopyText={handleCopyText}
              uppercaseHex={typography.uppercaseHex}
            />
          )}

          {activeTab === "saved" && (
            <SavedPalettesPanel
              savedPalettes={savedPalettes}
              onLoadPalette={handleLoadSavedPalette}
              onDeletePalette={handleDeleteSavedPalette}
              onSaveCurrent={handleSavePalette}
              onCopyText={handleCopyText}
            />
          )}
        </div>
      </div>

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-[#181816] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] shadow-lg shadow-black/20"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#34D399]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
