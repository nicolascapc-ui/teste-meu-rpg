import type {
  CampaignFontId,
  CampaignLayoutStyle,
  CampaignTheme,
  SavedThemePreset,
  SceneEffects,
} from '../types/vtt';

export interface FontOption {
  id: CampaignFontId;
  name: string;
  hint: string;
  display: string;
  body: string;
}

export const CAMPAIGN_FONTS: FontOption[] = [
  {
    id: 'modern',
    name: 'Minimalista Moderno',
    hint: 'Leitura limpa · Plus Jakarta Sans + DM Sans',
    display: "'Plus Jakarta Sans', system-ui, sans-serif",
    body: "'DM Sans', system-ui, sans-serif",
  },
  {
    id: 'editorial',
    name: 'Editorial / Fantasia',
    hint: 'Literário clássico · Cormorant Garamond + Lora',
    display: "'Cormorant Garamond', Georgia, serif",
    body: "'Lora', Georgia, serif",
  },
  {
    id: 'typewriter',
    name: 'Máquina de Escrever',
    hint: 'Clássico investigativo · Courier Prime + IBM Plex Mono',
    display: "'Courier Prime', 'Courier New', monospace",
    body: "'IBM Plex Mono', ui-monospace, monospace",
  },
  {
    id: 'noir_press',
    name: 'Arquivo Antigo',
    hint: 'Datilografia gasta · Special Elite + IBM Plex Mono',
    display: "'Special Elite', 'Courier Prime', monospace",
    body: "'IBM Plex Mono', ui-monospace, monospace",
  },
  {
    id: 'terminal',
    name: 'Terminal Sci-Fi',
    hint: 'Técnico futurista · Share Tech Mono + IBM Plex Mono',
    display: "'Share Tech Mono', monospace",
    body: "'IBM Plex Mono', ui-monospace, monospace",
  },
];

export interface LayoutStyleOption {
  id: CampaignLayoutStyle;
  name: string;
  tag: string;
  description: string;
  recommendedFont: CampaignFontId;
  suggestedBase: {
    isDark: boolean;
    bgCanvas: string;
    bgSurface: string;
    bgSubtle: string;
    textPrimary: string;
    textMuted: string;
    borderColor: string;
    accentColor: string;
  };
}

export const CAMPAIGN_LAYOUT_STYLES: LayoutStyleOption[] = [
  {
    id: 'default',
    name: 'Padrão Tabletop',
    tag: 'Minimalista',
    description:
      'Painéis táticos diretos com linhas de precisão, leitura rápida e hierarquia limpa de VTT.',
    recommendedFont: 'modern',
    suggestedBase: {
      isDark: true,
      bgCanvas: '#111114',
      bgSurface: '#18181c',
      bgSubtle: '#222228',
      textPrimary: '#f3f1ec',
      textMuted: '#9a968e',
      borderColor: '#2e2e36',
      accentColor: '#c93b3b',
    },
  },
  {
    id: 'medieval',
    name: 'Medieval & Fantasia',
    tag: 'Grimório',
    description:
      'Molduras duplas ornamentadas, relevo interno de tábua/pergaminho e tipografia clássica.',
    recommendedFont: 'editorial',
    suggestedBase: {
      isDark: true,
      bgCanvas: '#120f0c',
      bgSurface: '#1b1612',
      bgSubtle: '#261f19',
      textPrimary: '#f2e8d5',
      textMuted: '#a8977e',
      borderColor: '#4a3b2a',
      accentColor: '#c8963e',
    },
  },
  {
    id: 'futuristic',
    name: 'Futurista & Sci-Fi',
    tag: 'HUD Tático',
    description:
      'Cantos chanfrados de console, malha holográfica sutil e bordas com brilho técnico.',
    recommendedFont: 'terminal',
    suggestedBase: {
      isDark: true,
      bgCanvas: '#080d14',
      bgSurface: '#0e1622',
      bgSubtle: '#152233',
      textPrimary: '#e2f2fe',
      textMuted: '#7ea1be',
      borderColor: '#1f3a56',
      accentColor: '#0ea5e9',
    },
  },
  {
    id: 'persona',
    name: 'Persona & Estilizado',
    tag: 'JRPG Rebelde',
    description:
      'Alto contraste gráfico, contornos fortes, sombras duras deslocadas e estética dinâmica.',
    recommendedFont: 'modern',
    suggestedBase: {
      isDark: true,
      bgCanvas: '#0c0c0e',
      bgSurface: '#151518',
      bgSubtle: '#22181c',
      textPrimary: '#fafafa',
      textMuted: '#a3a3ad',
      borderColor: '#f4f4f5',
      accentColor: '#e11d48',
    },
  },
];

export const DEFAULT_SCENE_EFFECTS: SceneEffects = {
  preset: 'clean',
  crt: 0,
  noise: 0,
  glitch: 0,
  chromaticAberration: 0,
  vignette: 0,
  bloodDanger: 0,
  bloom: 0,
  letterbox: 0,
  dustSpores: 0,
  rainDrops: 0,
  embers: 0,
  groundFog: 0,
  lightningStorm: 0,
  panicHeartbeat: 0,
  heatHaze: 0,
  shake: 0,
  flashbackBlur: 0,
  nightVision: 0,
  colorFilter: 'none',
  saturation: 100,
  contrast: 100,
};

export interface SceneFxPreset {
  id: string;
  name: string;
  category: 'lens' | 'weather' | 'psycho';
  description: string;
  effects: SceneEffects;
}

export const SCENE_FX_PRESETS: SceneFxPreset[] = [
  {
    id: 'clean',
    name: 'Limpo (Original)',
    category: 'lens',
    description: 'Imagem original sem filtros, partículas ou distorções.',
    effects: DEFAULT_SCENE_EFFECTS,
  },
  {
    id: 'analog_horror',
    name: 'Terror Analógico',
    category: 'lens',
    description: 'Grão 35mm, vinheta profunda, CRT sutil e aberração cromática.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'analog_horror',
      crt: 52,
      noise: 44,
      glitch: 28,
      chromaticAberration: 45,
      vignette: 62,
      dustSpores: 38,
      colorFilter: 'cold',
      saturation: 76,
      contrast: 122,
    },
  },
  {
    id: 'storm_tempest',
    name: 'Tempestade & Raios',
    category: 'weather',
    description: 'Chuva com gotas na lente, nevoeiro rasteiro e clarões de relâmpago.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'storm_tempest',
      vignette: 42,
      rainDrops: 78,
      groundFog: 48,
      lightningStorm: 65,
      colorFilter: 'cold',
      saturation: 84,
      contrast: 112,
    },
  },
  {
    id: 'frenetic_combat',
    name: 'Combate Frenético',
    category: 'psycho',
    description: 'Bordas de sangue pulsantes, brasas de batalha, tremor e alto contraste.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'frenetic_combat',
      noise: 20,
      chromaticAberration: 30,
      bloodDanger: 74,
      vignette: 38,
      embers: 60,
      shake: 24,
      colorFilter: 'high_contrast',
      saturation: 92,
      contrast: 120,
    },
  },
  {
    id: 'cyber_glitch',
    name: 'Cyber-Glitch',
    category: 'lens',
    description: 'Scanlines CRT, RGB Split intenso, bloom neon e interferência de sinal.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'cyber_glitch',
      crt: 72,
      noise: 24,
      glitch: 68,
      chromaticAberration: 72,
      bloom: 48,
      vignette: 36,
      colorFilter: 'cold',
      saturation: 116,
      contrast: 118,
    },
  },
  {
    id: 'ember_dungeon',
    name: 'Masmorra em Brasas',
    category: 'weather',
    description: 'Fagulhas ascendentes, poeira suspensa, bloom quente e vinheta.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'ember_dungeon',
      vignette: 52,
      bloom: 42,
      dustSpores: 45,
      embers: 82,
      heatHaze: 26,
      colorFilter: 'warm',
      saturation: 108,
      contrast: 112,
    },
  },
  {
    id: 'panic_san',
    name: 'Pânico & Batimentos',
    category: 'psycho',
    description: 'Visão em túnel pulsante no ritmo cardíaco, perda de cor e tensão.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'panic_san',
      noise: 35,
      chromaticAberration: 40,
      bloodDanger: 48,
      vignette: 68,
      panicHeartbeat: 82,
      saturation: 48,
      contrast: 124,
    },
  },
  {
    id: 'hallucination_warp',
    name: 'Alucinação & Miragem',
    category: 'psycho',
    description: 'Ondulação líquida da imagem, esporos flutuantes e brilho difuso.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'hallucination_warp',
      chromaticAberration: 58,
      bloom: 55,
      dustSpores: 72,
      groundFog: 45,
      heatHaze: 78,
      saturation: 128,
      contrast: 108,
    },
  },
  {
    id: 'flashback_memory',
    name: 'Flashback / Memória',
    category: 'psycho',
    description: 'Tons sépia envelhecidos, desfoque periférico de sonho e letterbox.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'flashback_memory',
      noise: 32,
      vignette: 54,
      bloom: 44,
      letterbox: 65,
      dustSpores: 40,
      flashbackBlur: 78,
      colorFilter: 'sepia',
      saturation: 64,
      contrast: 108,
    },
  },
  {
    id: 'tactical_nvg',
    name: 'Visão Noturna Tática',
    category: 'psycho',
    description: 'Filtro verde fosforescente militar com varredura e ruído de sensor.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'tactical_nvg',
      crt: 58,
      noise: 46,
      vignette: 64,
      nightVision: 88,
      colorFilter: 'night_vision',
      saturation: 90,
      contrast: 126,
    },
  },
  {
    id: 'cinema_scope',
    name: 'Cinema Widescreen 2.39:1',
    category: 'lens',
    description: 'Barras cinematográficas, halation suave, poeira no ar e contraste de filme.',
    effects: {
      ...DEFAULT_SCENE_EFFECTS,
      preset: 'cinema_scope',
      noise: 16,
      vignette: 40,
      bloom: 34,
      letterbox: 85,
      dustSpores: 32,
      saturation: 96,
      contrast: 114,
    },
  },
];

export const DEFAULT_THEME: CampaignTheme = {
  preset: 'custom',
  isDark: true,
  bgCanvas: '#111114',
  bgSurface: '#18181c',
  bgSubtle: '#222228',
  textPrimary: '#f3f1ec',
  textMuted: '#9a968e',
  borderColor: '#2e2e36',
  accentColor: '#c93b3b',
  fontFamily: 'modern',
  layoutStyle: 'default',
  effects: DEFAULT_SCENE_EFFECTS,
};

// -----------------------------------------------------------------------------
// User-Created Custom Theme Presets Store (Local Storage + Reactive Sync)
// -----------------------------------------------------------------------------
const USER_PRESETS_STORAGE_KEY = 'folio_user_theme_presets_v1';
const USER_FX_PRESETS_STORAGE_KEY = 'folio_user_fx_presets_v1';
const LOBBY_ACTIVE_THEME_KEY = 'folio_lobby_active_theme_v1';
const PRESETS_CHANGED_EVENT = 'folio:user-theme-presets-changed';
const FX_PRESETS_CHANGED_EVENT = 'folio:user-fx-presets-changed';

export function loadSavedThemePresets(): SavedThemePreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(USER_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .map((item) => ({
        id: String(item.id),
        name: String(item.name || 'Preset Personalizado').slice(0, 48),
        createdAtMs: Number(item.createdAtMs) || Date.now(),
        theme: sanitizeTheme(item.theme),
      }));
  } catch {
    return [];
  }
}

function persistSavedThemePresets(list: SavedThemePreset[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_PRESETS_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(PRESETS_CHANGED_EVENT));
  } catch {
    // Ignore storage quota issues
  }
}

export function saveUserThemePreset(params: {
  name: string;
  theme: CampaignTheme;
  overwriteId?: string;
}): SavedThemePreset {
  const existing = loadSavedThemePresets();
  const cleanName = params.name.trim().slice(0, 48) || 'Meu Tema';
  const id =
    params.overwriteId ||
    `preset_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const sanitized = sanitizeTheme({
    ...params.theme,
    preset: id,
  });

  const entry: SavedThemePreset = {
    id,
    name: cleanName,
    createdAtMs: Date.now(),
    theme: sanitized,
  };

  const next = existing.some((p) => p.id === id)
    ? existing.map((p) => (p.id === id ? entry : p))
    : [entry, ...existing].slice(0, 32);

  persistSavedThemePresets(next);
  return entry;
}

export function deleteUserThemePreset(id: string): SavedThemePreset[] {
  const next = loadSavedThemePresets().filter((p) => p.id !== id);
  persistSavedThemePresets(next);
  return next;
}

export function subscribeSavedThemePresets(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onChange();
  window.addEventListener(PRESETS_CHANGED_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(PRESETS_CHANGED_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

// -----------------------------------------------------------------------------
// User-Created Custom Post-Production FX Presets Store
// -----------------------------------------------------------------------------
export interface UserSavedFxPreset {
  id: string;
  name: string;
  createdAtMs: number;
  effects: SceneEffects;
}

export function loadSavedFxPresets(): UserSavedFxPreset[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(USER_FX_PRESETS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.id === 'string')
      .map((item) => ({
        id: String(item.id),
        name: String(item.name || 'Filtro Personalizado').slice(0, 48),
        createdAtMs: Number(item.createdAtMs) || Date.now(),
        effects: sanitizeSceneEffects(item.effects),
      }));
  } catch {
    return [];
  }
}

function persistSavedFxPresets(list: UserSavedFxPreset[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USER_FX_PRESETS_STORAGE_KEY, JSON.stringify(list));
    window.dispatchEvent(new CustomEvent(FX_PRESETS_CHANGED_EVENT));
  } catch {
    // Ignore storage quota issues
  }
}

export function saveUserFxPreset(params: {
  name: string;
  effects: SceneEffects;
  overwriteId?: string;
}): UserSavedFxPreset {
  const existing = loadSavedFxPresets();
  const cleanName = params.name.trim().slice(0, 48) || 'Meu Filtro FX';
  const id =
    params.overwriteId ||
    `fx_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const sanitized = sanitizeSceneEffects({
    ...params.effects,
    preset: id,
  });

  const entry: UserSavedFxPreset = {
    id,
    name: cleanName,
    createdAtMs: Date.now(),
    effects: sanitized,
  };

  const next = existing.some((p) => p.id === id)
    ? existing.map((p) => (p.id === id ? entry : p))
    : [entry, ...existing].slice(0, 32);

  persistSavedFxPresets(next);
  return entry;
}

export function deleteUserFxPreset(id: string): UserSavedFxPreset[] {
  const next = loadSavedFxPresets().filter((p) => p.id !== id);
  persistSavedFxPresets(next);
  return next;
}

export function subscribeSavedFxPresets(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => onChange();
  window.addEventListener(FX_PRESETS_CHANGED_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(FX_PRESETS_CHANGED_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function loadLobbyPreferredTheme(): CampaignTheme {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  try {
    const raw = window.localStorage.getItem(LOBBY_ACTIVE_THEME_KEY);
    if (!raw) {
      const saved = loadSavedThemePresets();
      return saved.length > 0 ? saved[0].theme : DEFAULT_THEME;
    }
    return sanitizeTheme(JSON.parse(raw));
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveLobbyPreferredTheme(theme: CampaignTheme) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOBBY_ACTIVE_THEME_KEY, JSON.stringify(sanitizeTheme(theme)));
  } catch {
    // Ignore
  }
}

export function buildThemeFromBaseMode(
  current: CampaignTheme,
  isDark: boolean,
  layoutStyle: CampaignLayoutStyle = current.layoutStyle || 'default'
): CampaignTheme {
  if (isDark) {
    const layoutDef =
      CAMPAIGN_LAYOUT_STYLES.find((l) => l.id === layoutStyle) || CAMPAIGN_LAYOUT_STYLES[0];
    return {
      ...current,
      isDark: true,
      layoutStyle,
      bgCanvas: layoutDef.suggestedBase.bgCanvas,
      bgSurface: layoutDef.suggestedBase.bgSurface,
      bgSubtle: layoutDef.suggestedBase.bgSubtle,
      textPrimary: layoutDef.suggestedBase.textPrimary,
      textMuted: layoutDef.suggestedBase.textMuted,
      borderColor: layoutDef.suggestedBase.borderColor,
    };
  }
  // Light surface adaptation tailored to each layout style
  if (layoutStyle === 'medieval') {
    return {
      ...current,
      isDark: false,
      layoutStyle,
      bgCanvas: '#efe6d5',
      bgSurface: '#f7f0e2',
      bgSubtle: '#e4d7be',
      textPrimary: '#241b12',
      textMuted: '#695847',
      borderColor: '#bfa987',
    };
  }
  if (layoutStyle === 'futuristic') {
    return {
      ...current,
      isDark: false,
      layoutStyle,
      bgCanvas: '#eef4f8',
      bgSurface: '#f8fbfd',
      bgSubtle: '#dfe9f2',
      textPrimary: '#0c1926',
      textMuted: '#4c657d',
      borderColor: '#b7cade',
    };
  }
  if (layoutStyle === 'persona') {
    return {
      ...current,
      isDark: false,
      layoutStyle,
      bgCanvas: '#f4f3ef',
      bgSurface: '#ffffff',
      bgSubtle: '#e5e3dc',
      textPrimary: '#0d0d10',
      textMuted: '#52525b',
      borderColor: '#0d0d10',
    };
  }
  return {
    ...current,
    isDark: false,
    layoutStyle,
    bgCanvas: '#f4f1ea',
    bgSurface: '#fcfaf5',
    bgSubtle: '#e7e2d6',
    textPrimary: '#191816',
    textMuted: '#5e584f',
    borderColor: '#d3cbbd',
  };
}

export function getContrastColor(hex: string): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return '#ffffff';
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.58 ? '#141413' : '#fdfbf7';
}

export function sanitizeSceneEffects(raw?: Partial<SceneEffects> | null): SceneEffects {
  const validFilter =
    raw?.colorFilter &&
    [
      'none',
      'sepia',
      'noir',
      'cold',
      'warm',
      'high_contrast',
      'night_vision',
      'thermal',
    ].includes(raw.colorFilter)
      ? raw.colorFilter
      : 'none';
  const clampNum = (v: unknown, min: number, max: number, fallback: number) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, Math.round(n)));
  };

  return {
    preset:
      typeof raw?.preset === 'string' && raw.preset.trim()
        ? raw.preset.trim().slice(0, 40)
        : DEFAULT_SCENE_EFFECTS.preset,
    crt: clampNum(raw?.crt, 0, 100, 0),
    noise: clampNum(raw?.noise, 0, 100, 0),
    glitch: clampNum(raw?.glitch, 0, 100, 0),
    chromaticAberration: clampNum(raw?.chromaticAberration, 0, 100, 0),
    vignette: clampNum(raw?.vignette, 0, 100, 0),
    bloodDanger: clampNum(raw?.bloodDanger, 0, 100, 0),
    bloom: clampNum(raw?.bloom, 0, 100, 0),
    letterbox: clampNum(raw?.letterbox, 0, 100, 0),
    dustSpores: clampNum(raw?.dustSpores, 0, 100, 0),
    rainDrops: clampNum(raw?.rainDrops, 0, 100, 0),
    embers: clampNum(raw?.embers, 0, 100, 0),
    groundFog: clampNum(raw?.groundFog, 0, 100, 0),
    lightningStorm: clampNum(raw?.lightningStorm, 0, 100, 0),
    panicHeartbeat: clampNum(raw?.panicHeartbeat, 0, 100, 0),
    heatHaze: clampNum(raw?.heatHaze, 0, 100, 0),
    shake: clampNum(raw?.shake, 0, 100, 0),
    flashbackBlur: clampNum(raw?.flashbackBlur, 0, 100, 0),
    nightVision: clampNum(raw?.nightVision, 0, 100, 0),
    colorFilter: validFilter,
    saturation: clampNum(raw?.saturation, 0, 200, 100),
    contrast: clampNum(raw?.contrast, 50, 180, 100),
  };
}

export function getSceneEffects(
  theme?: CampaignTheme | null,
  sceneOverride?: SceneEffects | null
): SceneEffects {
  if (sceneOverride) {
    return sanitizeSceneEffects(sceneOverride);
  }
  return sanitizeSceneEffects(theme?.effects);
}

export function sanitizeTheme(theme?: Partial<CampaignTheme> | null): CampaignTheme {
  const safeColor = (val: unknown, fallback: string) =>
    typeof val === 'string' && val.trim().length >= 4 && val.trim().length <= 32
      ? val.trim()
      : fallback;

  const validFont =
    theme?.fontFamily && CAMPAIGN_FONTS.some((f) => f.id === theme.fontFamily)
      ? theme.fontFamily
      : DEFAULT_THEME.fontFamily || 'modern';

  const validLayout =
    theme?.layoutStyle && CAMPAIGN_LAYOUT_STYLES.some((l) => l.id === theme.layoutStyle)
      ? theme.layoutStyle
      : 'default';

  return {
    preset:
      typeof theme?.preset === 'string' && theme.preset.trim()
        ? theme.preset.trim().slice(0, 40)
        : DEFAULT_THEME.preset,
    isDark: typeof theme?.isDark === 'boolean' ? theme.isDark : DEFAULT_THEME.isDark,
    bgCanvas: safeColor(theme?.bgCanvas, DEFAULT_THEME.bgCanvas),
    bgSurface: safeColor(theme?.bgSurface, DEFAULT_THEME.bgSurface),
    bgSubtle: safeColor(theme?.bgSubtle, DEFAULT_THEME.bgSubtle),
    textPrimary: safeColor(theme?.textPrimary, DEFAULT_THEME.textPrimary),
    textMuted: safeColor(theme?.textMuted, DEFAULT_THEME.textMuted),
    borderColor: safeColor(theme?.borderColor, DEFAULT_THEME.borderColor),
    accentColor: safeColor(theme?.accentColor, DEFAULT_THEME.accentColor),
    fontFamily: validFont,
    layoutStyle: validLayout,
    effects: getSceneEffects(theme as CampaignTheme),
  };
}

export function applyCampaignTheme(rawTheme: CampaignTheme) {
  const theme = sanitizeTheme(rawTheme);
  const root = document.documentElement;
  root.style.setProperty('--bg-canvas', theme.bgCanvas);
  root.style.setProperty('--bg-surface', theme.bgSurface);
  root.style.setProperty('--bg-subtle', theme.bgSubtle);
  root.style.setProperty('--text-primary', theme.textPrimary);
  root.style.setProperty('--text-muted', theme.textMuted);
  root.style.setProperty('--border-hairline', theme.borderColor);
  root.style.setProperty('--accent-primary', theme.accentColor);
  root.style.setProperty('--accent-contrast', getContrastColor(theme.accentColor));

  const fontDef =
    CAMPAIGN_FONTS.find((f) => f.id === (theme.fontFamily || 'modern')) || CAMPAIGN_FONTS[0];
  root.style.setProperty('--font-display', fontDef.display);
  root.style.setProperty('--font-body', fontDef.body);

  root.dataset.vttLayout = theme.layoutStyle || 'default';

  if (theme.isDark) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}
