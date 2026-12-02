import { useEffect, useState } from 'react';
import {
  Activity,
  BookmarkCheck,
  Check,
  Layout,
  Moon,
  Palette,
  Plus,
  RotateCcw,
  Save,
  Sliders,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Wand2,
  Zap,
} from 'lucide-react';
import type {
  CampaignFontId,
  CampaignLayoutStyle,
  CampaignTheme,
  ColorFilterPreset,
  SavedThemePreset,
  SceneEffects,
} from '../types/vtt';
import {
  buildThemeFromBaseMode,
  CAMPAIGN_FONTS,
  CAMPAIGN_LAYOUT_STYLES,
  DEFAULT_SCENE_EFFECTS,
  deleteUserThemePreset,
  getSceneEffects,
  loadSavedThemePresets,
  saveLobbyPreferredTheme,
  saveUserThemePreset,
  SCENE_FX_PRESETS,
  subscribeSavedThemePresets,
} from '../lib/themes';

interface ThemePanelProps {
  theme: CampaignTheme;
  onChangeTheme: (theme: CampaignTheme) => void;
  onTriggerShakePulse?: () => void;
}

const COLOR_FILTERS: Array<{ id: ColorFilterPreset; label: string }> = [
  { id: 'none', label: 'Original' },
  { id: 'sepia', label: 'Sépia' },
  { id: 'noir', label: 'Noir (P&B)' },
  { id: 'cold', label: 'Frio / Noturno' },
  { id: 'warm', label: 'Quente / Tocha' },
  { id: 'high_contrast', label: 'Alto Contraste' },
];

const QUICK_ACCENT_SWATCHES = [
  '#c93b3b',
  '#e11d48',
  '#c8963e',
  '#0ea5e9',
  '#10b981',
  '#8b5cf6',
  '#f97316',
  '#e4e4e7',
];

export function ThemePanel({
  theme,
  onChangeTheme,
  onTriggerShakePulse,
}: ThemePanelProps) {
  const [tab, setTab] = useState<'look' | 'presets' | 'manual'>('look');
  const [savedPresets, setSavedPresets] = useState<SavedThemePreset[]>(() =>
    loadSavedThemePresets()
  );
  const [newPresetName, setNewPresetName] = useState('');
  const [justSavedId, setJustSavedId] = useState<string | null>(null);

  const effects = getSceneEffects(theme);
  const activeLayout: CampaignLayoutStyle = theme.layoutStyle || 'default';

  useEffect(() => {
    return subscribeSavedThemePresets(() => {
      setSavedPresets(loadSavedThemePresets());
    });
  }, []);

  function emitTheme(next: CampaignTheme) {
    onChangeTheme(next);
    saveLobbyPreferredTheme(next);
  }

  function updateField<K extends keyof CampaignTheme>(key: K, val: CampaignTheme[K]) {
    emitTheme({
      ...theme,
      preset:
        key === 'fontFamily' || key === 'effects' || key === 'layoutStyle'
          ? theme.preset
          : 'custom',
      [key]: val,
    });
  }

  function handleSelectLayout(
    layoutId: CampaignLayoutStyle,
    applySuggestedColorsAndFont = false
  ) {
    const def =
      CAMPAIGN_LAYOUT_STYLES.find((l) => l.id === layoutId) || CAMPAIGN_LAYOUT_STYLES[0];
    if (applySuggestedColorsAndFont) {
      const base = buildThemeFromBaseMode(theme, theme.isDark, layoutId);
      emitTheme({
        ...base,
        preset: 'custom',
        layoutStyle: layoutId,
        fontFamily: def.recommendedFont,
        accentColor: def.suggestedBase.accentColor,
        effects,
      });
      return;
    }
    emitTheme({
      ...theme,
      layoutStyle: layoutId,
    });
  }

  function handleToggleDarkMode(nextDark: boolean) {
    const adapted = buildThemeFromBaseMode(theme, nextDark, activeLayout);
    emitTheme({
      ...adapted,
      preset: 'custom',
      effects,
    });
  }

  function updateFont(fontFamily: CampaignFontId) {
    emitTheme({
      ...theme,
      fontFamily,
    });
  }

  function handleApplySavedPreset(preset: SavedThemePreset) {
    emitTheme({
      ...preset.theme,
      preset: preset.id,
      effects,
    });
  }

  function handleSaveCurrentAsPreset(e: React.FormEvent) {
    e.preventDefault();
    const label = newPresetName.trim();
    if (!label) return;
    const saved = saveUserThemePreset({
      name: label,
      theme: { ...theme, effects },
    });
    setNewPresetName('');
    setSavedPresets(loadSavedThemePresets());
    emitTheme({
      ...saved.theme,
      effects,
    });
    setJustSavedId(saved.id);
    window.setTimeout(() => setJustSavedId(null), 1800);
  }

  function handleOverwriteSavedPreset(preset: SavedThemePreset) {
    const saved = saveUserThemePreset({
      name: preset.name,
      theme: { ...theme, effects },
      overwriteId: preset.id,
    });
    setSavedPresets(loadSavedThemePresets());
    emitTheme({
      ...saved.theme,
      effects,
    });
    setJustSavedId(saved.id);
    window.setTimeout(() => setJustSavedId(null), 1800);
  }

  function handleDeletePreset(id: string) {
    const next = deleteUserThemePreset(id);
    setSavedPresets(next);
  }

  function updateEffects(patch: Partial<SceneEffects>, presetName = 'custom') {
    emitTheme({
      ...theme,
      effects: {
        ...effects,
        ...patch,
        preset: presetName,
      },
    });
  }

  const activeFxCount = [
    effects.crt > 0,
    effects.noise > 0,
    effects.glitch > 0,
    effects.bloodDanger > 0,
    effects.shake > 0,
    effects.vignette > 0,
    effects.colorFilter !== 'none',
    effects.saturation !== 100,
    effects.contrast !== 100,
  ].filter(Boolean).length;

  return (
    <div className="h-full flex flex-col">
      {/* 3-Tab Intuitive Customization Studio */}
      <div className="p-3 border-b vtt-border flex items-center gap-1 vtt-subtle">
        {(
          [
            ['look', 'Layout & Tema', Palette],
            ['presets', 'FX de Cena', Sparkles],
            ['manual', 'FX Manual', Sliders],
          ] as const
        ).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`flex-1 py-2 px-1.5 text-[11px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap shrink-0 transition-colors ${
              tab === id ? 'vtt-accent-btn' : 'vtt-muted hover:opacity-100'
            }`}
          >
            <Icon className="w-3.5 h-3.5 shrink-0" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* TAB 1: LAYOUT, USER PRESETS, COLORS & FONTS */}
        {tab === 'look' && (
          <>
            {/* 1. Saved User Theme Presets + Create New Preset */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <BookmarkCheck className="w-3.5 h-3.5 vtt-accent-text" />
                  <p className="text-xs font-bold font-typewriter">Seus Presets de Tema</p>
                </div>
                <span className="text-[11px] vtt-muted tabular-nums">
                  {savedPresets.length} {savedPresets.length === 1 ? 'salvo' : 'salvos'}
                </span>
              </div>

              <form onSubmit={handleSaveCurrentAsPreset} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={newPresetName}
                  onChange={(e) => setNewPresetName(e.target.value)}
                  maxLength={48}
                  placeholder="Nome para salvar o tema atual..."
                  aria-label="Nome do novo preset de tema"
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border vtt-border vtt-canvas"
                />
                <button
                  type="submit"
                  disabled={!newPresetName.trim()}
                  className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn flex items-center gap-1 whitespace-nowrap shrink-0 disabled:opacity-45"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Salvar Preset</span>
                </button>
              </form>

              {savedPresets.length === 0 ? (
                <div className="p-3 border vtt-border vtt-canvas text-[11px] vtt-muted leading-relaxed">
                  Configure abaixo o layout, as cores e a fonte da sua mesa e salve como preset para
                  alternar com um clique sempre que quiser.
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2">
                  {savedPresets.map((preset) => {
                    const active = theme.preset === preset.id;
                    const layoutLabel =
                      CAMPAIGN_LAYOUT_STYLES.find(
                        (l) => l.id === (preset.theme.layoutStyle || 'default')
                      )?.name || 'Padrão';
                    return (
                      <div
                        key={preset.id}
                        className={`p-2.5 border transition-colors flex items-center justify-between gap-2 ${
                          active ? 'ring-1' : ''
                        }`}
                        style={{
                          backgroundColor: preset.theme.bgSurface,
                          color: preset.theme.textPrimary,
                          borderColor: active
                            ? preset.theme.accentColor
                            : preset.theme.borderColor,
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => handleApplySavedPreset(preset)}
                          className="flex-1 min-w-0 text-left flex items-center gap-2.5"
                        >
                          <div className="flex items-center gap-0.5 shrink-0">
                            <span
                              className="w-3.5 h-6 border"
                              style={{
                                backgroundColor: preset.theme.bgCanvas,
                                borderColor: preset.theme.borderColor,
                              }}
                            />
                            <span
                              className="w-3.5 h-6 border"
                              style={{
                                backgroundColor: preset.theme.accentColor,
                                borderColor: preset.theme.borderColor,
                              }}
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold font-typewriter truncate">
                              {preset.name}
                            </p>
                            <p className="text-[10px] opacity-75 truncate">
                              {layoutLabel} · {preset.theme.isDark ? 'Escuro' : 'Claro'}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleOverwriteSavedPreset(preset)}
                            title="Atualizar este preset com as cores e layout atuais"
                            className="p-1.5 border text-[10px] hover:opacity-100 opacity-80"
                            style={{ borderColor: preset.theme.borderColor }}
                            aria-label={`Atualizar preset ${preset.name}`}
                          >
                            {justSavedId === preset.id ? (
                              <Check className="w-3.5 h-3.5" />
                            ) : (
                              <Save className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeletePreset(preset.id)}
                            title="Excluir preset"
                            className="p-1.5 border text-[10px] hover:text-red-400 opacity-80"
                            style={{ borderColor: preset.theme.borderColor }}
                            aria-label={`Excluir preset ${preset.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 2. Interface Layout Architecture (Default, Medieval, Futuristic, Persona) */}
            <section className="space-y-2.5 border-t vtt-border pt-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Layout className="w-3.5 h-3.5 vtt-accent-text" />
                  <p className="text-xs font-bold font-typewriter">Estilo de Layout da Mesa</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {CAMPAIGN_LAYOUT_STYLES.map((style) => {
                  const active = activeLayout === style.id;
                  return (
                    <div
                      key={style.id}
                      className={`p-3 border transition-colors ${
                        active
                          ? 'vtt-subtle border-current ring-1'
                          : 'vtt-canvas vtt-border hover:vtt-subtle'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectLayout(style.id, false)}
                          className="flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold font-typewriter">{style.name}</span>
                            <span className="text-[10px] vtt-muted">· {style.tag}</span>
                          </div>
                          <p className="text-[11px] vtt-muted mt-1 leading-relaxed">
                            {style.description}
                          </p>
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2.5 pt-2 border-t vtt-border">
                        <button
                          type="button"
                          onClick={() => handleSelectLayout(style.id, false)}
                          className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
                            active
                              ? 'vtt-accent-btn border-transparent'
                              : 'vtt-border vtt-surface hover:vtt-subtle'
                          }`}
                        >
                          {active ? 'Layout ativo' : 'Usar estrutura'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectLayout(style.id, true)}
                          className="px-2 py-1 text-[11px] vtt-muted hover:opacity-100 flex items-center gap-1 whitespace-nowrap"
                          title="Aplicar também a base de cores e fonte sugeridas para este layout"
                        >
                          <Wand2 className="w-3 h-3 vtt-accent-text" />
                          <span>Aplicar com base sugerida</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 3. Simplified Color & Contrast Studio */}
            <section className="space-y-3 border-t vtt-border pt-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold font-typewriter">Cores & Contraste</p>
                <div className="flex items-center border vtt-border vtt-canvas p-0.5">
                  <button
                    type="button"
                    onClick={() => handleToggleDarkMode(true)}
                    className={`px-2 py-1 text-[11px] flex items-center gap-1 ${
                      theme.isDark ? 'vtt-accent-btn font-semibold' : 'vtt-muted'
                    }`}
                  >
                    <Moon className="w-3 h-3" />
                    <span>Escuro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleDarkMode(false)}
                    className={`px-2 py-1 text-[11px] flex items-center gap-1 ${
                      !theme.isDark ? 'vtt-accent-btn font-semibold' : 'vtt-muted'
                    }`}
                  >
                    <Sun className="w-3 h-3" />
                    <span>Claro</span>
                  </button>
                </div>
              </div>

              {/* Quick Accent Swatches */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="vtt-muted">Cor de destaque rápida</span>
                  <span className="tabular-nums uppercase vtt-muted">{theme.accentColor}</span>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {QUICK_ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => updateField('accentColor', hex)}
                      className={`w-6 h-6 border transition-transform ${
                        theme.accentColor.toLowerCase() === hex.toLowerCase()
                          ? 'scale-110 ring-2 ring-current'
                          : 'vtt-border hover:scale-105'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Escolher cor de destaque ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={theme.accentColor}
                    onChange={(e) => updateField('accentColor', e.target.value)}
                    aria-label="Seletor livre de cor de destaque"
                    className="w-6 h-6 border vtt-border bg-transparent cursor-pointer"
                  />
                </div>
              </div>

              {/* 7 Direct Color Variables */}
              <div className="space-y-1.5 pt-1">
                {(
                  [
                    ['bgCanvas', 'Fundo principal (Mesa)'],
                    ['bgSurface', 'Painéis e cartões'],
                    ['bgSubtle', 'Fundo secundário'],
                    ['textPrimary', 'Texto principal'],
                    ['textMuted', 'Texto secundário'],
                    ['borderColor', 'Linhas e molduras'],
                    ['accentColor', 'Cor de acento (CTAs)'],
                  ] as const
                ).map(([field, label]) => (
                  <label
                    key={field}
                    className="flex items-center justify-between gap-3 text-xs border vtt-border px-2.5 py-1.5 vtt-canvas"
                  >
                    <span>{label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] vtt-muted uppercase tabular-nums">
                        {theme[field]}
                      </span>
                      <input
                        type="color"
                        value={theme[field]}
                        onChange={(e) => updateField(field, e.target.value)}
                        className="w-6 h-6 border-0 bg-transparent cursor-pointer"
                      />
                    </div>
                  </label>
                ))}
              </div>
            </section>

            {/* 4. Font Picker with Live Typographic Preview */}
            <section className="space-y-2.5 border-t vtt-border pt-4">
              <div className="flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 vtt-accent-text" />
                <p className="text-xs font-bold font-typewriter">Tipografia da Campanha</p>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {CAMPAIGN_FONTS.map((font) => {
                  const active = (theme.fontFamily || 'modern') === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => updateFont(font.id)}
                      className={`p-3 border text-left transition-colors ${
                        active
                          ? 'vtt-subtle border-current ring-1'
                          : 'vtt-canvas vtt-border hover:vtt-subtle'
                      }`}
                    >
                      <p
                        className="text-sm font-bold leading-snug"
                        style={{ fontFamily: font.display }}
                      >
                        {font.name}
                      </p>
                      <p
                        className="text-[11px] vtt-muted mt-0.5"
                        style={{ fontFamily: font.body }}
                      >
                        {font.hint}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* TAB 2: SCENE FX PRESETS + 1-CLICK IMPACT */}
        {tab === 'presets' && (
          <>
            <div className="space-y-1.5 border-b vtt-border pb-3">
              <p className="text-xs font-bold font-typewriter">Efeitos Visuais da Cena & Duelo 3D</p>
              <p className="text-[11px] vtt-muted leading-relaxed">
                Atmosferas (CRT, Ruído, Glitch, Vinheta e Filtros) aplicadas ao mapa e também à Arena de Duelo 3D.
              </p>
            </div>

            {onTriggerShakePulse && (
              <button
                type="button"
                onClick={onTriggerShakePulse}
                className="w-full py-3 px-4 text-xs font-bold vtt-accent-btn flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <Zap className="w-4 h-4" />
                <span>Disparar Tremor de Impacto Agora (TV + Mesa)</span>
              </button>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              {SCENE_FX_PRESETS.map((preset) => {
                const isActive = effects.preset === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => updateEffects(preset.effects, preset.id)}
                    className={`p-3.5 border text-left transition-colors ${
                      isActive
                        ? 'vtt-subtle border-current ring-1'
                        : 'vtt-canvas vtt-border hover:vtt-subtle'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold font-typewriter">{preset.name}</span>
                      {isActive && (
                        <span className="text-[11px] font-semibold vtt-accent-text">Ativo</span>
                      )}
                    </div>
                    <p className="text-[11px] vtt-muted mt-1 leading-relaxed">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setTab('manual')}
              className="w-full py-2.5 text-xs font-semibold border vtt-border vtt-surface flex items-center justify-center gap-1.5"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Ajustar intensidades manualmente ({activeFxCount} ativos)</span>
            </button>
          </>
        )}

        {/* TAB 3: MANUAL SCENE FX SLIDERS */}
        {tab === 'manual' && (
          <>
            <div className="flex items-center justify-between gap-2 border-b vtt-border pb-3">
              <div>
                <p className="text-xs font-bold font-typewriter">Controle Manual de FX</p>
                <p className="text-[11px] vtt-muted">Combine qualquer efeito em loop</p>
              </div>
              <button
                type="button"
                onClick={() => updateEffects(DEFAULT_SCENE_EFFECTS, 'clean')}
                className="px-2.5 py-1.5 text-xs border vtt-border vtt-surface flex items-center gap-1 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Limpar FX</span>
              </button>
            </div>

            {onTriggerShakePulse && (
              <button
                type="button"
                onClick={onTriggerShakePulse}
                className="w-full py-2.5 px-3 text-xs font-semibold vtt-accent-btn flex items-center justify-center gap-1.5"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Pulso de Tremor (Explosão / Golpe)</span>
              </button>
            )}

            {/* Color Filter Selector */}
            <div className="space-y-2">
              <p className="text-xs font-semibold">Filtro de Cor da Cena</p>
              <div className="grid grid-cols-2 gap-1.5">
                {COLOR_FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => updateEffects({ colorFilter: f.id })}
                    className={`py-2 px-2 text-xs border text-center ${
                      effects.colorFilter === f.id
                        ? 'vtt-accent-btn border-transparent font-semibold'
                        : 'vtt-canvas vtt-border vtt-muted'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sliders for all looping overlays & camera FX */}
            <div className="space-y-3.5 border-t vtt-border pt-4">
              {(
                [
                  ['crt', 'Tela CRT (Linhas de varredura)', 0, 100, '%'],
                  ['noise', 'Ruído / Granulação (Loop)', 0, 100, '%'],
                  ['glitch', 'Glitch / Interferência (Loop)', 0, 100, '%'],
                  ['bloodDanger', 'Sangue / Alerta de Perigo (Pulsante)', 0, 100, '%'],
                  ['shake', 'Tremor de Câmera (Contínuo)', 0, 100, '%'],
                  ['vignette', 'Vinheta Escura nas Bordas', 0, 100, '%'],
                  ['saturation', 'Saturação de Cor', 0, 200, '%'],
                  ['contrast', 'Contraste da Cena', 50, 180, '%'],
                ] as const
              ).map(([key, label, min, max, unit]) => (
                <label key={key} className="block space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{label}</span>
                    <span className="text-[11px] vtt-muted tabular-nums">
                      {effects[key]}
                      {unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={2}
                    value={effects[key]}
                    onChange={(e) => updateEffects({ [key]: Number(e.target.value) })}
                    className="w-full"
                  />
                </label>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
