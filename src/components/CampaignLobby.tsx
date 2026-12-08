import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowRight,
  BookmarkCheck,
  Check,
  Compass,
  Dices,
  FileText,
  FolderOpen,
  KeyRound,
  Layout,
  LogOut,
  Moon,
  Palette,
  Plus,
  Save,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Type,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import type {
  Campaign,
  CampaignFontId,
  CampaignLayoutStyle,
  CampaignTheme,
  CharacterSheet,
  SavedThemePreset,
  UserMembership,
} from '../types/vtt';
import {
  applyCampaignTheme,
  buildThemeFromBaseMode,
  CAMPAIGN_FONTS,
  CAMPAIGN_LAYOUT_STYLES,
  deleteUserThemePreset,
  loadLobbyPreferredTheme,
  loadSavedThemePresets,
  saveLobbyPreferredTheme,
  saveUserThemePreset,
  subscribeSavedThemePresets,
} from '../lib/themes';
import {
  createCampaignWithStarterKit,
  deleteCampaign,
  joinCampaignByRoomCode,
} from '../lib/vttService';
import { logOut } from '../lib/firebase';
import { CharacterSheetPanel } from './CharacterSheetPanel';
import {
  deletePersonalCharacter,
  loadPersonalCharacters,
  savePersonalCharacter,
  updatePersonalCharacter,
} from '../lib/personalCharactersStore';
import { evaluateDiceFormula } from '../lib/diceEngine';
import { DiceRollOverlay, type ActiveDiceAnimation } from './DiceRollOverlay';

interface CampaignLobbyProps {
  user: User;
  campaigns: Campaign[];
  memberships: UserMembership[];
  loading: boolean;
  onOpenCampaign: (campaignId: string) => void;
  onOpenPlayerRoom: (campaignId: string) => void;
}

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

export function CampaignLobby({
  user,
  campaigns,
  memberships,
  loading,
  onOpenCampaign,
  onOpenPlayerRoom,
}: CampaignLobbyProps) {
  const [creating, setCreating] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCreateDetails, setShowCreateDetails] = useState(false);
  const [showJoinDrawer, setShowJoinDrawer] = useState(false);
  const [expandedCardId, setExpandedCardId] = useState<string | null>(null);
  const [showThemeStudio, setShowThemeStudio] = useState(false);
  const [showPersonalCharacterStudio, setShowPersonalCharacterStudio] = useState(false);
  const [personalChars, setPersonalChars] = useState<CharacterSheet[]>(() =>
    loadPersonalCharacters(user.uid)
  );
  const [lobbyToast, setLobbyToast] = useState('');
  const [testRollResult, setTestRollResult] = useState<{
    sheetName: string;
    label: string;
    summary: string;
    breakdown: string;
    total: number;
  } | null>(null);
  const [activeRollAnim, setActiveRollAnim] = useState<ActiveDiceAnimation | null>(null);
  const clearRollAnim = useCallback(() => setActiveRollAnim(null), []);
  const lastVaultRollRef = useRef<{
    sheetName: string;
    label: string;
    formula: string;
    blocks: CharacterSheet['blocks'];
    critMin?: number;
    critMultiplier?: number;
    fumbleMax?: number;
  } | null>(null);

  const [title, setTitle] = useState('');
  const [system, setSystem] = useState('Sistema Livre');
  const [description, setDescription] = useState('');

  const [activeTheme, setActiveTheme] = useState<CampaignTheme>(() =>
    loadLobbyPreferredTheme()
  );
  const [savedPresets, setSavedPresets] = useState<SavedThemePreset[]>(() =>
    loadSavedThemePresets()
  );
  const [newPresetName, setNewPresetName] = useState('');
  const [justSavedPresetId, setJustSavedPresetId] = useState<string | null>(null);

  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [lobbyError, setLobbyError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setPersonalChars(loadPersonalCharacters(user.uid));
  }, [user.uid, showPersonalCharacterStudio]);

  function notifyLobby(msg: string) {
    setLobbyToast(msg);
    window.setTimeout(() => {
      setLobbyToast((cur) => (cur === msg ? '' : cur));
    }, 3500);
  }

  useEffect(() => {
    applyCampaignTheme(activeTheme);
    saveLobbyPreferredTheme(activeTheme);
  }, [activeTheme]);

  useEffect(() => {
    return subscribeSavedThemePresets(() => {
      setSavedPresets(loadSavedThemePresets());
    });
  }, []);

  const activeLayoutDef =
    CAMPAIGN_LAYOUT_STYLES.find((l) => l.id === (activeTheme.layoutStyle || 'default')) ||
    CAMPAIGN_LAYOUT_STYLES[0];

  const playerMemberships = memberships.filter((m) => m.role === 'player');

  function updateThemeField<K extends keyof CampaignTheme>(key: K, val: CampaignTheme[K]) {
    setActiveTheme((prev) => ({
      ...prev,
      preset:
        key === 'fontFamily' || key === 'layoutStyle' || key === 'effects'
          ? prev.preset
          : 'custom',
      [key]: val,
    }));
  }

  function handleSelectLayout(
    layoutId: CampaignLayoutStyle,
    applySuggestedBase = false
  ) {
    const def =
      CAMPAIGN_LAYOUT_STYLES.find((l) => l.id === layoutId) || CAMPAIGN_LAYOUT_STYLES[0];
    if (applySuggestedBase) {
      const base = buildThemeFromBaseMode(activeTheme, activeTheme.isDark, layoutId);
      setActiveTheme({
        ...base,
        preset: 'custom',
        layoutStyle: layoutId,
        fontFamily: def.recommendedFont,
        accentColor: def.suggestedBase.accentColor,
      });
      return;
    }
    setActiveTheme((prev) => ({
      ...prev,
      layoutStyle: layoutId,
    }));
  }

  function handleToggleDarkMode(nextDark: boolean) {
    setActiveTheme((prev) =>
      buildThemeFromBaseMode(prev, nextDark, prev.layoutStyle || 'default')
    );
  }

  function handleSaveNewPreset(e: React.FormEvent) {
    e.preventDefault();
    const clean = newPresetName.trim();
    if (!clean) return;
    const saved = saveUserThemePreset({
      name: clean,
      theme: activeTheme,
    });
    setNewPresetName('');
    setSavedPresets(loadSavedThemePresets());
    setActiveTheme(saved.theme);
    setJustSavedPresetId(saved.id);
    window.setTimeout(() => setJustSavedPresetId(null), 1800);
  }

  function handleOverwritePreset(preset: SavedThemePreset) {
    const saved = saveUserThemePreset({
      name: preset.name,
      theme: activeTheme,
      overwriteId: preset.id,
    });
    setSavedPresets(loadSavedThemePresets());
    setActiveTheme(saved.theme);
    setJustSavedPresetId(saved.id);
    window.setTimeout(() => setJustSavedPresetId(null), 1800);
  }

  function handleDeletePreset(id: string) {
    setSavedPresets(deleteUserThemePreset(id));
  }

  async function handleCreateCampaign(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || creating) return;
    setCreating(true);
    setLobbyError('');
    try {
      const id = await createCampaignWithStarterKit({
        gmUid: user.uid,
        gmName: user.displayName || 'Mestre',
        title: title.trim(),
        system: system.trim() || 'Sistema Livre',
        description: description.trim(),
        theme: activeTheme,
        withStarterContent: false,
      });
      setShowCreateModal(false);
      setTitle('');
      setDescription('');
      onOpenCampaign(id);
    } catch {
      setLobbyError('Não foi possível criar a campanha. Tente novamente em instantes.');
    } finally {
      setCreating(false);
    }
  }

  async function handleJoinRoom(e: React.FormEvent) {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (clean.length !== 6) {
      setJoinError('Digite os 6 caracteres do código da sala.');
      return;
    }
    setJoining(true);
    setJoinError('');
    try {
      const info = await joinCampaignByRoomCode({
        roomCode: clean,
        uid: user.uid,
        displayName: user.displayName || 'Jogador',
      });
      setJoinCode('');
      onOpenPlayerRoom(info.campaignId);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Erro ao entrar na sala.');
    } finally {
      setJoining(false);
    }
  }

  async function handleDelete(camp: Campaign) {
    setLobbyError('');
    try {
      await deleteCampaign(camp.id, camp.roomCode);
      setConfirmDeleteId(null);
    } catch {
      setLobbyError('Não foi possível excluir esta campanha. Tente novamente.');
    }
  }

  function renderThemeCreatorSection(compact = false) {
    return (
      <div className="space-y-5">
        {/* Saved User Presets Bar */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <BookmarkCheck className="w-4 h-4 vtt-accent-text" />
              <h3 className="text-xs font-bold uppercase tracking-wider font-typewriter">
                Seus Presets Salvos ({savedPresets.length})
              </h3>
            </div>
            <span className="text-[11px] vtt-muted">
              Crie seu tema e salve para usar em qualquer campanha
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={newPresetName}
              onChange={(e) => setNewPresetName(e.target.value)}
              maxLength={48}
              placeholder="Nome do novo preset (ex: Medieval Sombrio, Cyberpunk Neon)..."
              aria-label="Nome para salvar o preset de tema"
              className="flex-1 px-3 py-2 text-xs border vtt-border vtt-canvas"
            />
            <button
              type="button"
              onClick={handleSaveNewPreset}
              disabled={!newPresetName.trim()}
              className="px-3.5 py-2 text-xs font-semibold vtt-accent-btn flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-45"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Salvar Novo Preset</span>
            </button>
          </div>

          {savedPresets.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
              {savedPresets.map((preset) => {
                const isSelected = activeTheme.preset === preset.id;
                const layoutName =
                  CAMPAIGN_LAYOUT_STYLES.find(
                    (l) => l.id === (preset.theme.layoutStyle || 'default')
                  )?.name || 'Padrão';
                return (
                  <div
                    key={preset.id}
                    className={`p-3 border flex items-center justify-between gap-2 transition-all ${
                      isSelected ? 'ring-2' : ''
                    }`}
                    style={{
                      backgroundColor: preset.theme.bgSurface,
                      color: preset.theme.textPrimary,
                      borderColor: isSelected
                        ? preset.theme.accentColor
                        : preset.theme.borderColor,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setActiveTheme(preset.theme)}
                      className="flex-1 min-w-0 text-left flex items-center gap-2.5"
                    >
                      <div className="flex items-center gap-0.5 shrink-0">
                        <span
                          className="w-3 h-7 border"
                          style={{
                            backgroundColor: preset.theme.bgCanvas,
                            borderColor: preset.theme.borderColor,
                          }}
                        />
                        <span
                          className="w-3 h-7 border"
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
                        <p className="text-[11px] opacity-75 truncate">
                          {layoutName} · {preset.theme.isDark ? 'Escuro' : 'Claro'}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOverwritePreset(preset)}
                        title="Atualizar este preset com a configuração atual"
                        className="p-1.5 border opacity-80 hover:opacity-100"
                        style={{ borderColor: preset.theme.borderColor }}
                      >
                        {justSavedPresetId === preset.id ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Save className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePreset(preset.id)}
                        title="Excluir preset"
                        className="p-1.5 border opacity-80 hover:text-red-400"
                        style={{ borderColor: preset.theme.borderColor }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs vtt-muted">
              Você ainda não salvou nenhum preset. Escolha um layout e personalize as cores abaixo
              para salvar o seu primeiro tema.
            </p>
          )}
        </div>

        {/* Layout Architecture Picker (Default, Medieval, Futuristic, Persona) */}
        <div className="space-y-2.5 border-t vtt-border pt-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Layout className="w-4 h-4 vtt-accent-text" />
              <h3 className="text-xs font-bold uppercase tracking-wider font-typewriter">
                Arquitetura de Layout (Tabletop & Menu)
              </h3>
            </div>
            <span className="text-[11px] vtt-muted">
              Muda molduras, contraste e estilo dos painéis
            </span>
          </div>

          <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'} gap-2.5`}>
            {CAMPAIGN_LAYOUT_STYLES.map((style) => {
              const active = (activeTheme.layoutStyle || 'default') === style.id;
              return (
                <div
                  key={style.id}
                  className={`p-3.5 border flex flex-col justify-between gap-3 transition-colors ${
                    active
                      ? 'vtt-subtle border-current ring-1'
                      : 'vtt-canvas vtt-border hover:vtt-subtle'
                  }`}
                >
                  <div
                    onClick={() => handleSelectLayout(style.id, false)}
                    className="space-y-1 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold font-typewriter">{style.name}</span>
                    </div>
                    <p className="text-[11px] vtt-accent-text font-semibold">{style.tag}</p>
                    <p className="text-xs vtt-muted leading-relaxed pt-0.5">
                      {style.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t vtt-border">
                    <button
                      type="button"
                      onClick={() => handleSelectLayout(style.id, false)}
                      className={`px-2.5 py-1 text-[11px] font-semibold border ${
                        active
                          ? 'vtt-accent-btn border-transparent'
                          : 'vtt-border vtt-surface hover:vtt-subtle'
                      }`}
                    >
                      {active ? 'Ativo' : 'Usar Layout'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectLayout(style.id, true)}
                      className="px-2 py-1 text-[11px] vtt-muted hover:opacity-100 flex items-center gap-1"
                      title="Aplicar também a sugestão de cores e fonte para este estilo"
                    >
                      <Wand2 className="w-3 h-3 vtt-accent-text" />
                      <span>Sugerir base</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Colors & Typography Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 border-t vtt-border pt-4">
          {/* Color Editor */}
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Palette className="w-4 h-4 vtt-accent-text" />
                <h3 className="text-xs font-bold uppercase tracking-wider font-typewriter">
                  Paleta & Contraste
                </h3>
              </div>

              <div className="flex items-center border vtt-border vtt-canvas p-0.5">
                <button
                  type="button"
                  onClick={() => handleToggleDarkMode(true)}
                  className={`px-2.5 py-1 text-xs flex items-center gap-1 ${
                    activeTheme.isDark ? 'vtt-accent-btn font-semibold' : 'vtt-muted'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Escuro</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleDarkMode(false)}
                  className={`px-2.5 py-1 text-xs flex items-center gap-1 ${
                    !activeTheme.isDark ? 'vtt-accent-btn font-semibold' : 'vtt-muted'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>Claro</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs vtt-muted mr-1">Destaque rápido:</span>
              {QUICK_ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => updateThemeField('accentColor', hex)}
                  className={`w-6 h-6 border transition-transform ${
                    activeTheme.accentColor.toLowerCase() === hex.toLowerCase()
                      ? 'scale-110 ring-2 ring-current'
                      : 'vtt-border hover:scale-105'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={`Cor de destaque ${hex}`}
                />
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(
                [
                  ['bgCanvas', 'Fundo da Mesa'],
                  ['bgSurface', 'Painéis e Cartões'],
                  ['bgSubtle', 'Fundo Secundário'],
                  ['textPrimary', 'Texto Principal'],
                  ['textMuted', 'Texto Secundário'],
                  ['borderColor', 'Linhas e Bordas'],
                  ['accentColor', 'Cor de Acento (Botões)'],
                ] as const
              ).map(([field, label]) => (
                <label
                  key={field}
                  className="flex items-center justify-between gap-2 text-xs border vtt-border px-3 py-2 vtt-canvas"
                >
                  <span className="font-medium">{label}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] vtt-muted uppercase tabular-nums">
                      {activeTheme[field]}
                    </span>
                    <input
                      type="color"
                      value={activeTheme[field]}
                      onChange={(e) => updateThemeField(field, e.target.value)}
                      className="w-6 h-6 border-0 bg-transparent cursor-pointer"
                    />
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Font Picker */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center gap-1.5">
              <Type className="w-4 h-4 vtt-accent-text" />
              <h3 className="text-xs font-bold uppercase tracking-wider font-typewriter">
                Tipografia & Hierarquia
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {CAMPAIGN_FONTS.map((font) => {
                const active = (activeTheme.fontFamily || 'modern') === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => updateThemeField('fontFamily', font.id as CampaignFontId)}
                    className={`p-2.5 border text-left transition-colors ${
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
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen vtt-canvas flex flex-col">
      {/* Clean 3-Zone Top Bar: [1-Line Brand] — [Quiet Nav Links] — [1 Primary Action] */}
      <header className="w-full vtt-surface sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-8 py-5 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <span className="text-lg font-bold font-typewriter tracking-tight whitespace-nowrap shrink-0">
            FOLIO VTT
          </span>

          {/* Zone 2: Quiet Single-Line Navigation Links */}
          <nav className="flex items-center gap-7 text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setShowPersonalCharacterStudio(false);
                setShowThemeStudio(false);
                setShowJoinDrawer(false);
              }}
              className={`transition-opacity whitespace-nowrap shrink-0 ${
                !showPersonalCharacterStudio && !showThemeStudio && !showJoinDrawer
                  ? 'vtt-accent-text font-semibold'
                  : 'vtt-muted hover:opacity-100'
              }`}
            >
              Mesas
            </button>
            <button
              type="button"
              onClick={() => {
                setShowPersonalCharacterStudio((v) => !v);
                setShowThemeStudio(false);
              }}
              className={`transition-opacity whitespace-nowrap shrink-0 ${
                showPersonalCharacterStudio
                  ? 'vtt-accent-text font-semibold'
                  : 'vtt-muted hover:opacity-100'
              }`}
            >
              Personagens ({personalChars.length})
            </button>
            <button
              type="button"
              onClick={() => setShowJoinDrawer((v) => !v)}
              className={`transition-opacity whitespace-nowrap shrink-0 ${
                showJoinDrawer ? 'vtt-accent-text font-semibold' : 'vtt-muted hover:opacity-100'
              }`}
            >
              Entrar com código
            </button>
            <button
              type="button"
              onClick={() => {
                setShowThemeStudio((v) => !v);
                setShowPersonalCharacterStudio(false);
              }}
              className={`hidden sm:inline transition-opacity whitespace-nowrap shrink-0 ${
                showThemeStudio ? 'vtt-accent-text font-semibold' : 'vtt-muted hover:opacity-100'
              }`}
            >
              Aparência
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA + Discrete Sign-Out Icon */}
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowCreateDetails(false);
                setShowCreateModal(true);
              }}
              className="px-5 py-2.5 text-xs font-semibold vtt-accent-btn whitespace-nowrap shrink-0"
            >
              + Nova Sessão
            </button>
            <button
              type="button"
              onClick={() => void logOut()}
              title="Sair"
              className="p-2 vtt-muted hover:opacity-100 transition-opacity shrink-0"
              aria-label="Sair"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-8 py-14 space-y-16">
        {lobbyToast && (
          <div className="px-5 py-3.5 vtt-surface flex items-center justify-between gap-4 text-xs font-medium">
            <span>{lobbyToast}</span>
            <button
              type="button"
              onClick={() => setLobbyToast('')}
              className="vtt-muted hover:opacity-100"
              aria-label="Fechar aviso"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Progressive Disclosure: Join Room by 6-Digit Code */}
        {showJoinDrawer && (
          <form
            id="entrar-sala"
            onSubmit={handleJoinRoom}
            className="vtt-surface p-8 sm:p-10 space-y-6 max-w-xl"
          >
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold font-typewriter">Entrar com Código</h2>
              <button
                type="button"
                onClick={() => setShowJoinDrawer(false)}
                className="p-1.5 vtt-muted hover:opacity-100"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                placeholder="CÓDIGO (EX: K9P2X4)"
                maxLength={6}
                aria-label="Código da sala"
                className="flex-1 px-4 py-3 text-base font-bold uppercase tracking-widest tabular-nums vtt-canvas border vtt-border"
              />
              <button
                type="submit"
                disabled={joining}
                className="px-6 py-3 text-xs font-semibold vtt-accent-btn whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {joining ? 'Entrando...' : 'Entrar'}
              </button>
            </div>
            {joinError && <p className="text-xs text-red-500 font-medium">{joinError}</p>}
          </form>
        )}

        {/* Progressive Disclosure: Out-of-Session Personal Character Studio */}
        {showPersonalCharacterStudio && (
          <section className="vtt-surface p-8 sm:p-10 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold font-typewriter">
                  Meus Personagens ({personalChars.length})
                </h2>
                <p className="text-xs vtt-muted mt-1">
                  Crie fichas fora de sessão e importe em qualquer mesa.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPersonalCharacterStudio(false)}
                className="p-2 vtt-muted hover:opacity-100"
                aria-label="Fechar Meus Personagens"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {testRollResult && (
              <div className="px-5 py-3.5 vtt-canvas flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Dices className="w-4 h-4 vtt-accent-text shrink-0" />
                  <p className="text-xs font-semibold truncate">
                    {testRollResult.sheetName} · {testRollResult.label}:{' '}
                    <span className="vtt-accent-text">{testRollResult.summary}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTestRollResult(null)}
                  className="text-xs vtt-muted hover:opacity-100"
                >
                  Fechar
                </button>
              </div>
            )}

            <div className="vtt-canvas h-[78vh] min-h-[540px] max-h-[880px] flex flex-col overflow-hidden border vtt-border">
              <CharacterSheetPanel
                uploadContext={{
                  campaignId: `personal_vault_${user.uid}`,
                  gmUid: user.uid,
                  uploaderUid: user.uid,
                }}
                sheets={personalChars}
                isOutOfSessionVault
                currentUserUid={user.uid}
                currentUserName={user.displayName || 'Jogador'}
                onCreateSheet={async (payload) => {
                  const { saved, list } = savePersonalCharacter(
                    {
                      name: payload.name,
                      subtitle: payload.subtitle,
                      bio: payload.bio || '',
                      templateId: payload.systemName || 'Sistema Livre',
                      mode: payload.mode,
                      avatarUrl: payload.avatarUrl || '',
                      avatarMediaId: payload.avatarMediaId || '',
                      pdfUrl: payload.pdfUrl || '',
                      pdfMediaId: payload.pdfMediaId || '',
                      pdfFileName: payload.pdfFileName || '',
                      blocks: payload.blocks || [],
                    },
                    user.uid,
                    user.displayName || 'Jogador'
                  );
                  setPersonalChars(list);
                  return saved.id;
                }}
                onUpdateSheet={async (sheet) => {
                  const next = updatePersonalCharacter(sheet.id, sheet, user.uid);
                  setPersonalChars(next);
                }}
                onDeleteSheet={async (sheetId) => {
                  const next = deletePersonalCharacter(sheetId, user.uid);
                  setPersonalChars(next);
                  notifyLobby('Personagem removido.');
                }}
                onRollFromSheet={async (rollParams) => {
                  lastVaultRollRef.current = rollParams;
                  const ev = evaluateDiceFormula(rollParams.formula, {
                    blocks: rollParams.blocks,
                    critMin: rollParams.critMin,
                    critMultiplier: rollParams.critMultiplier,
                    fumbleMax: rollParams.fumbleMax,
                  });
                  setTestRollResult({
                    sheetName: rollParams.sheetName,
                    label: rollParams.label,
                    summary: ev.summary,
                    breakdown: ev.breakdown,
                    total: ev.total,
                  });
                  setActiveRollAnim({
                    id: `vault_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                    rollerName: rollParams.sheetName,
                    label: rollParams.label || 'Rolagem de Dados',
                    formula: ev.formula,
                    total: ev.total,
                    summary: ev.summary,
                    breakdown: ev.breakdown,
                    outcome: ev.outcome,
                  });
                }}
                onNotify={notifyLobby}
              />
            </div>
          </section>
        )}

        {/* Progressive Disclosure: Theme & Layout Studio */}
        {showThemeStudio && (
          <section className="vtt-surface p-8 sm:p-10 space-y-6">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold font-typewriter">Aparência e Layout</h2>
              <button
                type="button"
                onClick={() => setShowThemeStudio(false)}
                className="p-2 vtt-muted hover:opacity-100"
                aria-label="Fechar aparência"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderThemeCreatorSection(false)}
          </section>
        )}

        {/* RULE OF 3 ELEMENTS ON INITIAL SCREEN:
            1. Main Title ("Suas Mesas")
            2. Primary Data / Action (Active Campaigns Grid or Single Create CTA)
            3. Max 2 Secondary Actions ("Entrar com código" & "Meus Personagens") */}
        <section id="campanhas" className="space-y-10">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <h1 className="text-3xl sm:text-4xl font-bold font-typewriter tracking-tight">
              Suas Mesas
            </h1>

            {/* 2 Quiet Secondary Links */}
            <div className="flex items-center gap-6 text-xs">
              <button
                type="button"
                onClick={() => setShowJoinDrawer((v) => !v)}
                className="vtt-muted hover:opacity-100 underline underline-offset-4 whitespace-nowrap"
              >
                Entrar com código
              </button>
              <button
                type="button"
                onClick={() => setShowPersonalCharacterStudio((v) => !v)}
                className="vtt-muted hover:opacity-100 underline underline-offset-4 whitespace-nowrap"
              >
                Meus personagens ({personalChars.length})
              </button>
            </div>
          </div>

          {lobbyError && (
            <div className="p-4 bg-red-500/10 text-xs text-red-400">{lobbyError}</div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-48 vtt-surface animate-pulse" />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <div className="vtt-surface p-16 text-center space-y-6">
              <h2 className="text-2xl font-bold font-typewriter">Nenhuma sessão criada</h2>
              <p className="text-xs vtt-muted max-w-sm mx-auto">
                Crie uma mesa em segundos ou entre na sessão de um amigo pelo código.
              </p>
              <div className="flex items-center justify-center gap-6 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateDetails(false);
                    setShowCreateModal(true);
                  }}
                  className="px-7 py-3.5 text-xs font-semibold vtt-accent-btn whitespace-nowrap"
                >
                  + Criar Primeira Sessão
                </button>
                <button
                  type="button"
                  onClick={() => setShowJoinDrawer(true)}
                  className="text-xs vtt-muted hover:opacity-100 underline underline-offset-4 whitespace-nowrap"
                >
                  Tenho um código
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {campaigns.map((camp) => {
                const isExpanded = expandedCardId === camp.id;
                const campLayout =
                  CAMPAIGN_LAYOUT_STYLES.find(
                    (l) => l.id === (camp.theme?.layoutStyle || 'default')
                  )?.name || 'Padrão';
                return (
                  <article
                    key={camp.id}
                    className="vtt-surface p-8 flex flex-col justify-between gap-8 transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    {/* Card Element 1: Title + Unboxed Metadata */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs vtt-muted">
                        <span className="truncate">{camp.system || 'Sistema Livre'}</span>
                        <span className="tabular-nums shrink-0">Sala {camp.roomCode}</span>
                      </div>
                      <h3 className="text-2xl font-bold font-typewriter leading-snug tracking-tight">
                        {camp.title}
                      </h3>

                      {/* Progressive Disclosure inside card */}
                      {isExpanded && (
                        <div className="pt-3 space-y-2 text-xs vtt-muted leading-relaxed">
                          <p>{camp.description || 'Sem sinopse cadastrada.'}</p>
                          <p>
                            Layout {campLayout} · {camp.theme?.isDark ? 'Escuro' : 'Claro'}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Card Element 2 (1 Primary CTA) & Element 3 (Quiet Secondary Links) */}
                    <div className="flex items-center justify-between gap-4 pt-2">
                      <button
                        type="button"
                        onClick={() => onOpenCampaign(camp.id)}
                        className="px-6 py-2.5 text-xs font-semibold vtt-accent-btn flex items-center gap-2 whitespace-nowrap"
                      >
                        <span>Jogar</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedCardId((cur) => (cur === camp.id ? null : camp.id))
                          }
                          className="vtt-muted hover:opacity-100 underline underline-offset-4 whitespace-nowrap"
                        >
                          {isExpanded ? 'Ocultar' : 'Detalhes'}
                        </button>

                        {confirmDeleteId === camp.id ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleDelete(camp)}
                              className="text-red-500 font-semibold whitespace-nowrap"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="vtt-muted whitespace-nowrap"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(camp.id)}
                            title="Excluir sessão"
                            className="p-1.5 vtt-muted hover:text-red-500 transition-colors"
                            aria-label={`Excluir ${camp.title}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Joined Campaigns as Player (Clean, Breathable Cards) */}
        {playerMemberships.length > 0 && (
          <section className="space-y-6">
            <h2 className="text-xl font-bold font-typewriter">Mesas como Jogador</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {playerMemberships.map((m) => (
                <div
                  key={m.campaignId}
                  className="vtt-surface p-7 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <span className="text-xs vtt-muted tabular-nums block">
                      Sala {m.roomCode}
                    </span>
                    <h3 className="text-lg font-bold font-typewriter truncate">
                      {m.campaignTitle}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenPlayerRoom(m.campaignId)}
                    className="px-5 py-2.5 text-xs font-semibold vtt-accent-btn whitespace-nowrap shrink-0"
                  >
                    Entrar
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Minimalist Create Session Modal (Rule of 3 + Progressive Disclosure) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-6">
          <div className="w-full max-w-xl vtt-surface p-8 sm:p-10 space-y-8 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold font-typewriter">Nova Sessão</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-2 vtt-muted hover:opacity-100"
                aria-label="Fechar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-8">
              <div className="space-y-5">
                <label className="block space-y-2">
                  <span className="text-xs font-semibold">Nome da Mesa *</span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={120}
                    placeholder="Ex: Cidadela Carmim"
                    className="w-full px-4 py-3 text-sm border vtt-border vtt-canvas"
                  />
                </label>

                <label className="block space-y-2">
                  <span className="text-xs font-semibold">Sistema</span>
                  <input
                    type="text"
                    value={system}
                    onChange={(e) => setSystem(e.target.value)}
                    maxLength={80}
                    placeholder="Ex: D&D 5e, Ordem, Próprio..."
                    className="w-full px-4 py-3 text-sm border vtt-border vtt-canvas"
                  />
                </label>
              </div>

              {/* Progressive Disclosure for Synopsis & Visual Theme */}
              <div className="space-y-4">
                <button
                  type="button"
                  onClick={() => setShowCreateDetails((v) => !v)}
                  className="text-xs vtt-muted hover:opacity-100 underline underline-offset-4"
                >
                  {showCreateDetails
                    ? 'Ocultar opções avançadas'
                    : 'Personalizar sinopse e aparência (opcional)'}
                </button>

                {showCreateDetails && (
                  <div className="p-6 vtt-canvas space-y-6">
                    <label className="block space-y-2">
                      <span className="text-xs font-semibold">Sinopse</span>
                      <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        maxLength={500}
                        rows={2}
                        placeholder="Resumo opcional da campanha"
                        className="w-full px-3.5 py-2.5 text-sm border vtt-border vtt-surface resize-none"
                      />
                    </label>

                    <div className="space-y-3">
                      <span className="text-xs font-semibold block">Aparência da Mesa</span>
                      {renderThemeCreatorSection(true)}
                    </div>
                  </div>
                )}
              </div>

              {/* 1 Primary CTA + 1 Quiet Cancel Link */}
              <div className="flex items-center justify-end gap-6 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="text-xs vtt-muted hover:opacity-100 whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating || !title.trim()}
                  className="px-7 py-3 text-xs font-semibold vtt-accent-btn disabled:opacity-60 whitespace-nowrap"
                >
                  {creating ? 'Criando...' : 'Criar Sessão'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Animated Dice Roll Overlay for Out-of-Session Character Vault */}
      <DiceRollOverlay
        roll={activeRollAnim}
        onComplete={clearRollAnim}
        onReroll={() => {
          const p = lastVaultRollRef.current;
          if (!p) return;
          const ev = evaluateDiceFormula(p.formula, {
            blocks: p.blocks,
            critMin: p.critMin,
            critMultiplier: p.critMultiplier,
            fumbleMax: p.fumbleMax,
          });
          setTestRollResult({
            sheetName: p.sheetName,
            label: p.label,
            summary: ev.summary,
            breakdown: ev.breakdown,
            total: ev.total,
          });
          setActiveRollAnim({
            id: `vault_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            rollerName: p.sheetName,
            label: p.label || 'Rolagem de Dados',
            formula: ev.formula,
            total: ev.total,
            summary: ev.summary,
            breakdown: ev.breakdown,
            outcome: ev.outcome,
          });
        }}
        position="bottom-right"
      />
    </div>
  );
}
