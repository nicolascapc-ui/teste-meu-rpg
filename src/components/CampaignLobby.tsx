import { useEffect, useState } from 'react';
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
      {/* Tabletop-Style Top Command Bar */}
      <header className="w-full border-b vtt-border vtt-surface sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 vtt-accent-btn flex items-center justify-center font-bold font-typewriter text-base shrink-0">
              F
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg font-bold font-typewriter tracking-tight">
                  FOLIO VTT
                </span>
                <span className="text-xs vtt-muted hidden sm:inline">
                  · Layout {activeLayoutDef.name}
                </span>
              </div>
              <p className="text-[11px] vtt-muted truncate">
                Central de Campanhas · {user.displayName || 'Mestre'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowPersonalCharacterStudio((v) => !v)}
              className={`px-3.5 py-2 text-xs font-semibold border flex items-center gap-2 whitespace-nowrap transition-colors ${
                showPersonalCharacterStudio
                  ? 'vtt-accent-btn border-transparent'
                  : 'vtt-border vtt-canvas hover:vtt-subtle'
              }`}
              title="Criar e customizar fichas de personagens fora de sessões"
            >
              <FileText className="w-3.5 h-3.5 vtt-accent-text" />
              <span>Meus Personagens</span>
              <span className="text-[11px] opacity-80 hidden md:inline">
                ({personalChars.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowThemeStudio((v) => !v)}
              className={`px-3.5 py-2 text-xs font-semibold border flex items-center gap-2 whitespace-nowrap transition-colors ${
                showThemeStudio
                  ? 'vtt-subtle border-current'
                  : 'vtt-border vtt-canvas hover:vtt-subtle'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 vtt-accent-text" />
              <span>Tema & Layout</span>
              <span className="text-[11px] vtt-muted hidden md:inline">
                ({savedPresets.length})
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="px-4 py-2 text-xs font-semibold vtt-accent-btn flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Campanha</span>
            </button>

            <button
              type="button"
              onClick={() => void logOut()}
              title="Sair da conta"
              className="p-2 border vtt-border vtt-canvas vtt-muted hover:opacity-100 shrink-0"
              aria-label="Sair da conta"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-7xl mx-auto px-5 py-8 space-y-10">
        {lobbyToast && (
          <div className="p-3 border border-amber-500/60 vtt-surface flex items-center justify-between gap-3 text-xs font-semibold">
            <span>{lobbyToast}</span>
            <button
              type="button"
              onClick={() => setLobbyToast('')}
              className="vtt-muted hover:opacity-100"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Out-of-Session Personal Character Studio ("Meus Personagens") */}
        {showPersonalCharacterStudio && (
          <section className="vtt-surface border p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4 border-b vtt-border pb-4 flex-wrap">
              <div className="space-y-1">
                <p className="text-[11px] uppercase tracking-widest vtt-accent-text font-semibold">
                  Cofre de Personagens Fora de Sessão
                </p>
                <h2 className="text-xl font-bold font-typewriter">
                  Meus Personagens Customizados ({personalChars.length})
                </h2>
                <p className="text-xs vtt-muted max-w-2xl">
                  Crie e personalize suas fichas do zero fora das sessões, teste rolagens, exporte em PDF ou leve seu personagem pronto para qualquer campanha em 1 clique.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPersonalCharacterStudio(false)}
                className="p-2 border vtt-border vtt-canvas vtt-muted hover:opacity-100"
                aria-label="Fechar Meus Personagens"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {testRollResult && (
              <div className="p-3 border border-amber-500/70 vtt-canvas flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Dices className="w-4 h-4 vtt-accent-text shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-bold">
                      Teste de Rolagem · {testRollResult.sheetName} — {testRollResult.label}:{' '}
                      <span className="vtt-accent-text">{testRollResult.summary}</span>
                    </p>
                    <p className="text-[11px] font-mono vtt-muted truncate">
                      {testRollResult.breakdown}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTestRollResult(null)}
                  className="px-2 py-1 text-[11px] border vtt-border vtt-surface"
                >
                  Limpar
                </button>
              </div>
            )}

            <div className="border vtt-border vtt-canvas min-h-[540px] max-h-[78vh] flex flex-col overflow-hidden">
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
                  notifyLobby('Personagem removido de Meus Personagens.');
                }}
                onRollFromSheet={async ({
                  sheetName,
                  label,
                  formula,
                  blocks,
                  critMin,
                  critMultiplier,
                  fumbleMax,
                }) => {
                  const ev = evaluateDiceFormula(formula, {
                    blocks,
                    critMin,
                    critMultiplier,
                    fumbleMax,
                  });
                  setTestRollResult({
                    sheetName,
                    label,
                    summary: ev.summary,
                    breakdown: ev.breakdown,
                    total: ev.total,
                  });
                }}
                onNotify={notifyLobby}
              />
            </div>
          </section>
        )}

        {/* Expandable Tabletop Theme & Layout Studio right in the Lobby */}
        {showThemeStudio && (
          <section className="vtt-surface border p-6 space-y-5">
            <div className="flex items-center justify-between gap-4 border-b vtt-border pb-4">
              <div>
                <p className="text-[11px] uppercase tracking-widest vtt-accent-text font-semibold">
                  Estúdio Visual do Tabletop
                </p>
                <h2 className="text-xl font-bold font-typewriter mt-0.5">
                  Personalizar Cores, Tipografia e Arquitetura de Layout
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowThemeStudio(false)}
                className="p-2 border vtt-border vtt-canvas vtt-muted hover:opacity-100"
                aria-label="Fechar estúdio de tema"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderThemeCreatorSection(false)}
          </section>
        )}

        {/* Hero Command Header + Room Code Join Console */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 vtt-surface border p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest vtt-accent-text">
                Painel do Mestre & Jogador · {campaigns.length}{' '}
                {campaigns.length === 1 ? 'mesa ativa' : 'mesas ativas'}
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold font-typewriter tracking-tight leading-tight">
                Escolha sua Campanha ou Prepare uma Nova Mesa
              </h1>
              <p className="text-sm vtt-muted max-w-2xl leading-relaxed">
                Cada campanha preserva suas cenas táticas, investigação point-and-click, call de
                voz com Voicemod, fichas e tema personalizado.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2 border-t vtt-border">
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-5 py-2.5 text-xs font-semibold vtt-accent-btn flex items-center gap-2 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Criar Nova Campanha</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPersonalCharacterStudio((v) => !v)}
                className="px-4 py-2.5 text-xs font-semibold border vtt-border vtt-canvas hover:vtt-subtle flex items-center gap-2 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 vtt-accent-text" />
                <span>
                  {showPersonalCharacterStudio
                    ? 'Ocultar Meus Personagens'
                    : `Criar / Editar Personagens (${personalChars.length})`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setShowThemeStudio((v) => !v)}
                className="px-4 py-2.5 text-xs font-semibold border vtt-border vtt-canvas hover:vtt-subtle flex items-center gap-2 whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5 vtt-accent-text" />
                <span>
                  {showThemeStudio ? 'Ocultar Editor de Tema' : 'Criar / Trocar Preset de Tema'}
                </span>
              </button>
            </div>
          </div>

          <form
            id="entrar-sala"
            onSubmit={handleJoinRoom}
            className="lg:col-span-5 vtt-surface border p-6 sm:p-8 flex flex-col justify-between gap-5"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider vtt-accent-text">
                <KeyRound className="w-4 h-4" />
                <span>Acesso Rápido de Jogador</span>
              </div>
              <h2 className="text-xl font-bold font-typewriter">
                Entrar em Sala pelo Código
              </h2>
              <p className="text-xs vtt-muted leading-relaxed">
                Insira o código de 6 caracteres fornecido pelo Mestre para abrir sua ficha,
                mapa, chat e call da sessão em tempo real.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-semibold uppercase tracking-wider vtt-muted">
                Código da Sala (6 dígitos)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase().slice(0, 6))}
                  placeholder="EX: K9P2X4"
                  maxLength={6}
                  className="flex-1 px-3.5 py-2.5 text-base font-bold uppercase tracking-widest tabular-nums border vtt-border vtt-canvas"
                />
                <button
                  type="submit"
                  disabled={joining}
                  className="px-5 py-2.5 text-xs font-semibold vtt-accent-btn whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  {joining ? 'Conectando...' : 'Entrar na Sala'}
                </button>
              </div>
              {joinError && (
                <p className="text-xs text-red-500 font-medium pt-1">{joinError}</p>
              )}
            </div>
          </form>
        </section>

        {/* GM Owned Campaigns Section with High Typographic Hierarchy */}
        <section id="campanhas" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b vtt-border pb-3.5">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-widest vtt-accent-text">
                Arquivo do Mestre
              </p>
              <h2 className="text-2xl font-bold font-typewriter mt-0.5">
                Campanhas que Você Mestra
              </h2>
            </div>
            <span className="text-xs font-semibold vtt-muted tabular-nums">
              {campaigns.length} {campaigns.length === 1 ? 'campanha registrada' : 'campanhas registradas'}
            </span>
          </div>

          {lobbyError && (
            <div className="p-3.5 border border-red-500/40 bg-red-500/10 text-xs text-red-400">
              {lobbyError}
            </div>
          )}

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-56 vtt-surface border animate-pulse" />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <div className="vtt-surface border p-12 text-center space-y-4">
              <Compass className="w-9 h-9 vtt-accent-text mx-auto opacity-80" />
              <div className="space-y-1.5 max-w-md mx-auto">
                <h3 className="text-2xl font-bold font-typewriter">
                  Nenhuma campanha criada ainda
                </h3>
                <p className="text-sm vtt-muted leading-relaxed">
                  Crie sua primeira campanha em branco, escolha o layout (Padrão, Medieval,
                  Futurista ou Persona) e monte suas cenas, mapas e chamadas de voz.
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="px-6 py-3 text-xs font-semibold vtt-accent-btn inline-flex items-center gap-2 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  <span>Criar Primeira Campanha</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {campaigns.map((camp) => {
                const campLayout =
                  CAMPAIGN_LAYOUT_STYLES.find(
                    (l) => l.id === (camp.theme?.layoutStyle || 'default')
                  )?.name || 'Padrão Tabletop';
                return (
                  <article
                    key={camp.id}
                    className="vtt-surface border flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5"
                  >
                    {/* Campaign Theme Signature Header Bar */}
                    <div className="h-2.5 w-full flex border-b vtt-border" aria-hidden="true">
                      <span
                        className="flex-1"
                        style={{ backgroundColor: camp.theme?.bgCanvas || '#111114' }}
                      />
                      <span
                        className="w-14"
                        style={{ backgroundColor: camp.theme?.bgSurface || '#18181c' }}
                      />
                      <span
                        className="w-10"
                        style={{ backgroundColor: camp.theme?.accentColor || '#c93b3b' }}
                      />
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between gap-6">
                      <div className="space-y-3">
                        {/* Level 1 Metadata Kicker */}
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-bold uppercase tracking-wider vtt-accent-text truncate">
                            {camp.system || 'Sistema Livre'}
                          </span>
                          <span className="vtt-muted tabular-nums shrink-0">
                            Sala <strong className="text-current">{camp.roomCode}</strong>
                          </span>
                        </div>

                        {/* Level 2 Commanding Campaign Title */}
                        <h3 className="text-2xl font-bold font-typewriter leading-snug tracking-tight">
                          {camp.title}
                        </h3>

                        {/* Level 3 Synopsis */}
                        {camp.description ? (
                          <p className="text-xs vtt-muted line-clamp-3 leading-relaxed">
                            {camp.description}
                          </p>
                        ) : (
                          <p className="text-xs vtt-muted italic opacity-65">
                            Sem descrição adicionada.
                          </p>
                        )}
                      </div>

                      <div className="space-y-3 pt-3 border-t vtt-border">
                        <div className="flex items-center justify-between text-[11px] vtt-muted">
                          <span>Layout: {campLayout}</span>
                          <span>{camp.theme?.isDark ? 'Tema Escuro' : 'Tema Claro'}</span>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenCampaign(camp.id)}
                            className="flex-1 py-2.5 px-4 text-xs font-semibold vtt-accent-btn flex items-center justify-center gap-2 whitespace-nowrap"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Abrir Mesa</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeleteId === camp.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDelete(camp)}
                                className="px-2.5 py-2 text-xs font-semibold bg-red-700 text-white whitespace-nowrap"
                              >
                                Excluir
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-2 text-xs border vtt-border vtt-canvas whitespace-nowrap"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(camp.id)}
                              title="Excluir campanha"
                              className="p-2.5 border vtt-border vtt-canvas vtt-muted hover:text-red-500 transition-colors"
                              aria-label={`Excluir ${camp.title}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Joined Campaigns as Player */}
        {playerMemberships.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-end justify-between border-b vtt-border pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest vtt-accent-text">
                  Suas Participações
                </p>
                <h2 className="text-2xl font-bold font-typewriter mt-0.5">
                  Mesas onde Você Joga
                </h2>
              </div>
              <span className="text-xs vtt-muted tabular-nums">
                {playerMemberships.length} {playerMemberships.length === 1 ? 'mesa' : 'mesas'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {playerMemberships.map((m) => (
                <div
                  key={m.campaignId}
                  className="vtt-surface border p-5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs vtt-muted">
                      <Users className="w-3.5 h-3.5 vtt-accent-text" />
                      <span className="tabular-nums">Sala {m.roomCode}</span>
                    </div>
                    <h3 className="text-lg font-bold font-typewriter truncate">
                      {m.campaignTitle}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenPlayerRoom(m.campaignId)}
                    className="px-4 py-2.5 text-xs font-semibold vtt-accent-btn flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <span>Entrar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Create Campaign Modal (Clean Campaign + Custom Theme & Layout Builder, No Starter Kit) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-3xl vtt-surface border p-6 sm:p-7 space-y-6 max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b vtt-border pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest vtt-accent-text">
                  Configuração da Mesa
                </p>
                <h2 className="text-2xl font-bold font-typewriter mt-0.5">
                  Criar Nova Campanha
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-2 border vtt-border vtt-canvas vtt-muted hover:opacity-100"
                aria-label="Fechar modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateCampaign} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Título da Campanha *
                  </span>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={120}
                    placeholder="Ex: Crônicas da Cidadela Carmim"
                    className="w-full px-3.5 py-2.5 text-sm border vtt-border vtt-canvas"
                  />
                </label>

                <label className="block space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Sistema de RPG
                  </span>
                  <input
                    type="text"
                    value={system}
                    onChange={(e) => setSystem(e.target.value)}
                    maxLength={80}
                    placeholder="Ex: D&D 5e, Call of Cthulhu, Cyberpunk, Ordem, Próprio"
                    className="w-full px-3.5 py-2.5 text-sm border vtt-border vtt-canvas"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-bold uppercase tracking-wider">
                  Sinopse / Ambientação (Opcional)
                </span>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  maxLength={500}
                  rows={2}
                  placeholder="Resumo rápido do tom, cenário ou objetivo da mesa"
                  className="w-full px-3.5 py-2 text-sm border vtt-border vtt-canvas resize-none"
                />
              </label>

              {/* Embedded Custom Theme & Layout Studio */}
              <div className="border vtt-border vtt-subtle/40 p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between border-b vtt-border pb-3">
                  <div>
                    <h3 className="text-sm font-bold font-typewriter">
                      Tema & Layout da Campanha
                    </h3>
                    <p className="text-xs vtt-muted">
                      Crie seu próprio estilo ou escolha um dos seus presets salvos
                    </p>
                  </div>
                </div>

                {renderThemeCreatorSection(true)}
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t vtt-border">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold border vtt-border vtt-canvas whitespace-nowrap"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating || !title.trim()}
                  className="px-6 py-2.5 text-xs font-semibold vtt-accent-btn disabled:opacity-60 whitespace-nowrap"
                >
                  {creating ? 'Criando campanha...' : 'Criar Campanha'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
