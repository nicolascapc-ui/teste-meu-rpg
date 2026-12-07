import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Box,
  ChevronDown,
  Crosshair,
  Eye,
  EyeOff,
  Flame,
  Link2,
  Minimize2,
  Minus,
  Music,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  Users,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import type {
  ActiveTacticalCombatant,
  ActiveTacticalCombatState,
  AudioTrack,
  CharacterSheet,
  DuelAttackSfxMap,
  DuelCursorAttackMode,
  SceneToken,
  TacticalCombatPostFxPreset,
} from '../types/vtt';
import {
  loadCampaignAttackSfx,
  playCombatCursorSfx,
  saveCampaignAttackSfx,
} from '../lib/duelEngine';
import { uploadMediaFile } from '../lib/mediaStore';
import { extractSheetVttStats } from '../lib/sheetIntelligence';

export function playTacticalAttackSfx(
  mode: Exclude<DuelCursorAttackMode, 'none'>,
  opts?: {
    campaignId?: string;
    attackSfxMap?: DuelAttackSfxMap;
    url?: string;
    mediaId?: string;
  }
) {
  if (typeof window === 'undefined') return;
  const campaignSfx = opts?.campaignId ? loadCampaignAttackSfx(opts.campaignId) : {};
  const entry = opts?.attackSfxMap?.[mode] || campaignSfx[mode];
  playCombatCursorSfx(mode, {
    url: opts?.url || entry?.url,
    mediaId: opts?.mediaId || entry?.mediaId,
    campaignId: opts?.campaignId,
  });
}

export function createInitialTacticalCombatState(
  sceneId: string,
  tokens: SceneToken[],
  sheets: CharacterSheet[]
): ActiveTacticalCombatState {
  const validTokens = tokens.filter(
    (t) =>
      (!t.layerKind || t.layerKind === 'token') &&
      !t.isInvestigationTrigger &&
      t.tokenCategory !== 'item'
  );

  const combatantsWithInit = validTokens.map((t) => {
    const tNameLower = (t.name || '').trim().toLowerCase();
    const linkedSheet =
      (t.sheetId ? sheets.find((s) => s.id === t.sheetId) : undefined) ||
      (tNameLower
        ? sheets.find(
            (s) =>
              s.name.trim().toLowerCase() === tNameLower ||
              s.ownerName.trim().toLowerCase() === tNameLower
          )
        : undefined);
    const vttStats = linkedSheet ? extractSheetVttStats(linkedSheet) : null;
    const hpCurrent = vttStats ? vttStats.hpCurrent : 20;
    const hpMax = vttStats ? vttStats.hpMax : 20;
    const initMod = vttStats?.initiativeValue ?? 0;

    return {
      initMod,
      combatant: {
        id: `tcb_${t.id}`,
        name: t.name || linkedSheet?.name || 'Combatente',
        tokenId: t.id,
        ownerUid: linkedSheet?.ownerUid || '',
        role: (t.tokenCategory === 'npc' ? 'npc' : 'player') as 'npc' | 'player',
        color: t.color || '#c93b3b',
        imageUrl: t.imageUrl || linkedSheet?.avatarUrl || '',
        mediaId: t.mediaId || linkedSheet?.avatarMediaId || '',
        hpCurrent,
        hpMax,
      } satisfies ActiveTacticalCombatant,
    };
  });

  // Sort combatants by linked sheet Initiative modifier descending when any sheet has initiative
  if (combatantsWithInit.some((c) => c.initMod !== 0)) {
    combatantsWithInit.sort((a, b) => b.initMod - a.initMod);
  }
  const combatants = combatantsWithInit.map((c) => c.combatant);

  return {
    id: `tac_${Date.now().toString(36)}`,
    sceneId,
    enabled: true,
    round: 1,
    activeCombatantId: combatants[0]?.id || '',
    turnStartedAtMs: Date.now(),
    showTurnListToPlayers: true,
    showHpToPlayers: true,
    tiltAngleDeg: 22,
    standupTokens3d: true,
    combatPostFx: 'tactical_pulse',
    combatants,
    lastSlashEffect: null,
  };
}

interface TacticalCombatGmPopupProps {
  campaignId?: string;
  gmUid?: string;
  uploaderUid?: string;
  sceneId: string;
  tokens: SceneToken[];
  sheets: CharacterSheet[];
  audioTracks?: AudioTrack[];
  duelMusicTrackId?: string;
  duelAttackSfxMap?: DuelAttackSfxMap;
  selectedTokenId: string | null;
  combatState: ActiveTacticalCombatState | null;
  cursorAttackMode: DuelCursorAttackMode;
  mouseAttackDamage: number;
  onChangeCursorAttackMode: (mode: DuelCursorAttackMode) => void;
  onChangeMouseAttackDamage: (dmg: number) => void;
  onUpdateCombatState: (next: ActiveTacticalCombatState | null) => void;
  onChangeCombatMusic?: (trackId: string) => void;
  onUpdateAttackSfxMap?: (nextMap: DuelAttackSfxMap) => void;
  onClosePopup: () => void;
}

const POST_FX_OPTIONS: Array<{
  id: TacticalCombatPostFxPreset;
  label: string;
}> = [
  { id: 'tactical_pulse', label: 'Pulso Tático' },
  { id: 'crimson_alert', label: 'Alerta Carmesim' },
  { id: 'persona_rebel', label: 'Persona Rebelde' },
  { id: 'cyber_grid', label: 'HUD Cyber' },
  { id: 'none', label: 'Sem Filtro Extra' },
];

export function TacticalCombatGmPopup({
  campaignId = '',
  gmUid = '',
  uploaderUid = '',
  sceneId,
  tokens,
  sheets,
  audioTracks = [],
  duelMusicTrackId = '',
  duelAttackSfxMap,
  selectedTokenId,
  combatState,
  cursorAttackMode,
  mouseAttackDamage,
  onChangeCursorAttackMode,
  onChangeMouseAttackDamage,
  onUpdateCombatState,
  onChangeCombatMusic,
  onUpdateAttackSfxMap,
  onClosePopup,
}: TacticalCombatGmPopupProps) {
  const [minimized, setMinimized] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customRole, setCustomRole] = useState<'player' | 'npc'>('player');
  const [linkSelectedToken, setLinkSelectedToken] = useState(true);
  const [uploadingSfxKind, setUploadingSfxKind] = useState<string | null>(null);
  const [localSfxMap, setLocalSfxMap] = useState<DuelAttackSfxMap>(() => ({
    ...(campaignId ? loadCampaignAttackSfx(campaignId) : {}),
    ...(duelAttackSfxMap || {}),
    ...(combatState?.attackSfxMap || {}),
  }));

  useEffect(() => {
    setLocalSfxMap({
      ...(campaignId ? loadCampaignAttackSfx(campaignId) : {}),
      ...(duelAttackSfxMap || {}),
      ...(combatState?.attackSfxMap || {}),
    });
  }, [campaignId, duelAttackSfxMap, combatState?.attackSfxMap]);

  const musicTracks = audioTracks.filter((t) => t.layer === 'music');
  const effectiveMusicTrackId = combatState?.musicTrackId ?? duelMusicTrackId ?? '';

  async function handleUploadCustomAttackSfx(
    kind: Exclude<DuelCursorAttackMode, 'none'>,
    file: File
  ) {
    if (!campaignId || !gmUid || !uploaderUid) return;
    setUploadingSfxKind(kind);
    try {
      const uploaded = await uploadMediaFile(file, {
        campaignId,
        gmUid,
        uploaderUid,
      });
      const nextMap: DuelAttackSfxMap = {
        ...localSfxMap,
        [kind]: {
          url: uploaded.url || '',
          mediaId: uploaded.mediaId,
          fileName: file.name,
        },
      };
      setLocalSfxMap(nextMap);
      saveCampaignAttackSfx(campaignId, nextMap);
      onUpdateAttackSfxMap?.(nextMap);
      const base = ensureState();
      onUpdateCombatState({ ...base, attackSfxMap: nextMap });
    } catch {
      // Ignore upload error silently
    } finally {
      setUploadingSfxKind(null);
    }
  }

  function handleResetAttackSfx(kind: Exclude<DuelCursorAttackMode, 'none'>) {
    const nextMap: DuelAttackSfxMap = { ...localSfxMap };
    delete nextMap[kind];
    setLocalSfxMap(nextMap);
    if (campaignId) saveCampaignAttackSfx(campaignId, nextMap);
    onUpdateAttackSfxMap?.(nextMap);
    const base = ensureState();
    onUpdateCombatState({ ...base, attackSfxMap: nextMap });
  }

  const selectedToken = tokens.find((t) => t.id === selectedTokenId) || null;
  const isEnabled = Boolean(combatState?.enabled);

  function ensureState(): ActiveTacticalCombatState {
    if (combatState && combatState.sceneId === sceneId) {
      return combatState;
    }
    return createInitialTacticalCombatState(sceneId, tokens, sheets);
  }

  function handleToggleCombatEnabled() {
    if (!combatState || !combatState.enabled) {
      const base = ensureState();
      onUpdateCombatState({
        ...base,
        enabled: true,
        turnStartedAtMs: Date.now(),
      });
    } else {
      onChangeCursorAttackMode('none');
      onUpdateCombatState({
        ...combatState,
        enabled: false,
      });
    }
  }

  function handleSelectTurn(combatantId: string) {
    const base = ensureState();
    onUpdateCombatState({
      ...base,
      enabled: true,
      activeCombatantId: combatantId,
      turnStartedAtMs: Date.now(),
    });
  }

  function handleNextTurn() {
    const base = ensureState();
    if (base.combatants.length === 0) return;
    const currentIndex = base.combatants.findIndex(
      (c) => c.id === base.activeCombatantId
    );
    const nextIndex =
      currentIndex < 0 || currentIndex + 1 >= base.combatants.length
        ? 0
        : currentIndex + 1;
    const nextRound =
      currentIndex + 1 >= base.combatants.length ? base.round + 1 : base.round;
    onUpdateCombatState({
      ...base,
      enabled: true,
      round: nextRound,
      activeCombatantId: base.combatants[nextIndex].id,
      turnStartedAtMs: Date.now(),
    });
  }

  function handleMoveCombatant(index: number, dir: -1 | 1) {
    const base = ensureState();
    const target = index + dir;
    if (target < 0 || target >= base.combatants.length) return;
    const nextList = [...base.combatants];
    const [item] = nextList.splice(index, 1);
    nextList.splice(target, 0, item);
    onUpdateCombatState({
      ...base,
      combatants: nextList,
    });
  }

  function handleRemoveCombatant(combatantId: string) {
    const base = ensureState();
    const nextList = base.combatants.filter((c) => c.id !== combatantId);
    const nextActive =
      base.activeCombatantId === combatantId
        ? nextList[0]?.id || ''
        : base.activeCombatantId;
    onUpdateCombatState({
      ...base,
      combatants: nextList,
      activeCombatantId: nextActive,
    });
  }

  function handleAdjustHp(combatantId: string, delta: number) {
    const base = ensureState();
    const nextList = base.combatants.map((c) => {
      if (c.id !== combatantId) return c;
      const nextHp = Math.max(0, Math.min(c.hpMax, c.hpCurrent + delta));
      return { ...c, hpCurrent: nextHp };
    });
    onUpdateCombatState({
      ...base,
      combatants: nextList,
    });
  }

  function handleAddCombatant(e: React.FormEvent) {
    e.preventDefault();
    const base = ensureState();
    const tok = linkSelectedToken && selectedToken ? selectedToken : null;
    const finalName =
      customName.trim() || tok?.name || 'Novo Combatente';
    const linkedSheet = tok?.sheetId
      ? sheets.find((s) => s.id === tok.sheetId)
      : undefined;
    const hpBar = linkedSheet?.blocks.find((b) => b.type === 'bar');
    const newEntry: ActiveTacticalCombatant = {
      id: `tcb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      name: finalName.slice(0, 60),
      tokenId: tok?.id || '',
      ownerUid: linkedSheet?.ownerUid || '',
      role: tok?.tokenCategory === 'npc' ? 'npc' : customRole,
      color: tok?.color || (customRole === 'npc' ? '#e11d48' : '#38bdf8'),
      imageUrl: tok?.imageUrl || linkedSheet?.avatarUrl || '',
      mediaId: tok?.mediaId || linkedSheet?.avatarMediaId || '',
      hpCurrent: hpBar?.current ?? 20,
      hpMax: Math.max(1, hpBar?.max ?? 20),
    };
    const nextList = [...base.combatants, newEntry];
    setCustomName('');
    onUpdateCombatState({
      ...base,
      combatants: nextList,
      activeCombatantId: base.activeCombatantId || newEntry.id,
    });
  }

  function handleLinkSelectedTokenToCombatant(combatantId: string) {
    if (!selectedToken) return;
    const base = ensureState();
    const linkedSheet = selectedToken.sheetId
      ? sheets.find((s) => s.id === selectedToken.sheetId)
      : undefined;
    const nextList = base.combatants.map((c) =>
      c.id === combatantId
        ? {
            ...c,
            tokenId: selectedToken.id,
            ownerUid: linkedSheet?.ownerUid || c.ownerUid || '',
            color: selectedToken.color || c.color,
            imageUrl: selectedToken.imageUrl || c.imageUrl,
            mediaId: selectedToken.mediaId || c.mediaId,
          }
        : c
    );
    onUpdateCombatState({
      ...base,
      combatants: nextList,
    });
  }

  function handleImportAllSceneTokens() {
    const base = ensureState();
    const existingTokenIds = new Set(
      base.combatants.map((c) => c.tokenId).filter(Boolean)
    );
    const fresh = createInitialTacticalCombatState(sceneId, tokens, sheets);
    const additions = fresh.combatants.filter(
      (c) => !c.tokenId || !existingTokenIds.has(c.tokenId)
    );
    const merged = [...base.combatants, ...additions];
    onUpdateCombatState({
      ...base,
      combatants: merged,
      activeCombatantId: base.activeCombatantId || merged[0]?.id || '',
    });
  }

  const current = combatState || {
    id: 'preview',
    sceneId,
    enabled: false,
    round: 1,
    activeCombatantId: '',
    turnStartedAtMs: 0,
    showTurnListToPlayers: true,
    showHpToPlayers: true,
    tiltAngleDeg: 22,
    standupTokens3d: true,
    combatPostFx: 'tactical_pulse' as TacticalCombatPostFxPreset,
    combatants: [],
  };

  const activeCombatant =
    current.combatants.find((c) => c.id === current.activeCombatantId) || null;

  if (minimized) {
    return (
      <div className="fixed top-16 right-4 z-40 vtt-surface border shadow-2xl px-3 py-2 flex items-center gap-2.5">
        <span
          className={`w-2.5 h-2.5 rounded-full ${
            isEnabled ? 'bg-red-500 animate-pulse' : 'bg-zinc-500'
          }`}
        />
        <div className="text-xs">
          <span className="font-bold font-typewriter">
            Combate no Mapa · R{current.round}
          </span>
          {activeCombatant && (
            <span className="vtt-muted ml-1.5">
              Vez de <strong className="text-current">{activeCombatant.name}</strong>
            </span>
          )}
        </div>
        {isEnabled && (
          <button
            type="button"
            onClick={handleNextTurn}
            className="px-2 py-1 text-[11px] font-semibold vtt-accent-btn flex items-center gap-1"
            title="Avançar para o próximo turno"
          >
            <SkipForward className="w-3 h-3" />
            <span>Próx.</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="px-2 py-1 text-[11px] border vtt-border vtt-canvas"
        >
          Abrir
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Gerenciador de Combate Tático no Mapa"
      className="fixed top-16 right-4 z-40 w-88 max-w-[calc(100vw-2rem)] max-h-[calc(100vh-6rem)] vtt-surface border shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Command Header */}
      <div className="p-3 border-b vtt-border vtt-subtle flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Swords className="w-4 h-4 vtt-accent-text shrink-0" />
          <div className="min-w-0">
            <h3 className="text-xs font-bold uppercase tracking-wider font-typewriter truncate">
              Combate Tático no Mapa
            </h3>
            <p className="text-[10px] vtt-muted truncate">
              {isEnabled
                ? `Ativo · Rodada ${current.round} · Câmera ${current.tiltAngleDeg}°`
                : 'Desativado · Câmera Top-Down 100%'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleToggleCombatEnabled}
            className={`px-2.5 py-1 text-[11px] font-bold border transition-colors ${
              isEnabled
                ? 'bg-red-600 text-white border-red-500'
                : 'vtt-accent-btn border-transparent'
            }`}
          >
            {isEnabled ? 'Encerrar' : 'Iniciar Combate'}
          </button>
          <button
            type="button"
            onClick={() => setMinimized(true)}
            title="Minimizar janela"
            className="p-1.5 border vtt-border vtt-canvas vtt-muted hover:opacity-100"
          >
            <Minimize2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClosePopup}
            title="Fechar painel"
            className="p-1.5 border vtt-border vtt-canvas vtt-muted hover:opacity-100"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Scrollable Body with Progressive Disclosure */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {/* Quick Turn Bar & Visibility to Players */}
        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => {
              const base = ensureState();
              onUpdateCombatState({
                ...base,
                showTurnListToPlayers: !base.showTurnListToPlayers,
              });
            }}
            className={`flex-1 py-1.5 px-2 text-[11px] font-semibold border flex items-center justify-center gap-1.5 transition-colors ${
              current.showTurnListToPlayers
                ? 'vtt-subtle border-current'
                : 'vtt-canvas vtt-border vtt-muted'
            }`}
            title="Exibir ou ocultar a lista de ordem de turno na tela dos jogadores e TV"
          >
            {current.showTurnListToPlayers ? (
              <Eye className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
            ) : (
              <EyeOff className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {current.showTurnListToPlayers
                ? 'Lista Visível p/ Players'
                : 'Lista Oculta p/ Players'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleNextTurn}
            disabled={current.combatants.length === 0}
            className="py-1.5 px-3 text-[11px] font-bold vtt-accent-btn flex items-center gap-1 shrink-0 disabled:opacity-40"
          >
            <SkipForward className="w-3.5 h-3.5" />
            <span>Próximo Turno</span>
          </button>
        </div>

        {/* SECTION 1 (Always Visible): Turn Order List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider font-typewriter">
              Ordem de Turno ({current.combatants.length})
            </span>
            <button
              type="button"
              onClick={handleImportAllSceneTokens}
              className="text-[11px] vtt-accent-text hover:underline font-semibold flex items-center gap-1"
              title="Importar automaticamente os tokens presentes nesta cena"
            >
              <Users className="w-3 h-3" />
              <span>Importar Tokens da Cena</span>
            </button>
          </div>

          {current.combatants.length === 0 ? (
            <div className="p-3 border vtt-border vtt-canvas text-center space-y-2">
              <p className="text-xs vtt-muted">
                Nenhum combatente na lista de iniciativa.
              </p>
              <button
                type="button"
                onClick={handleImportAllSceneTokens}
                className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn inline-flex items-center gap-1.5"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Puxar Tokens do Mapa Atual</span>
              </button>
            </div>
          ) : (
            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
              {current.combatants.map((c, idx) => {
                const isTurn = c.id === current.activeCombatantId && isEnabled;
                const linkedTok = c.tokenId
                  ? tokens.find((t) => t.id === c.tokenId)
                  : null;
                const hpPct = Math.max(
                  0,
                  Math.min(100, Math.round((c.hpCurrent / Math.max(1, c.hpMax)) * 100))
                );

                return (
                  <div
                    key={c.id}
                    className={`p-2 border transition-all ${
                      isTurn
                        ? 'vtt-subtle border-amber-400 ring-1 ring-amber-400/70'
                        : 'vtt-canvas vtt-border'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      {/* Click name to trigger this combatant's turn & glow their token */}
                      <button
                        type="button"
                        onClick={() => handleSelectTurn(c.id)}
                        className="flex-1 min-w-0 text-left flex items-center gap-2"
                        title="Clique para ativar a vez deste personagem (faz o token brilhar e avisa 'SUA VEZ!')"
                      >
                        <span
                          className="w-5 h-5 text-[10px] font-bold flex items-center justify-center shrink-0 border"
                          style={{
                            borderColor: c.color,
                            backgroundColor: isTurn ? c.color : 'transparent',
                            color: isTurn ? '#ffffff' : undefined,
                          }}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold font-typewriter truncate">
                              {c.name}
                            </span>
                            {isTurn && (
                              <span className="px-1.5 py-0.2 text-[9px] font-extrabold uppercase bg-amber-400 text-black">
                                VEZ ATUAL
                              </span>
                            )}
                          </div>
                          <p className="text-[10px] vtt-muted truncate">
                            {linkedTok
                              ? `Token: ${linkedTok.name}`
                              : 'Sem token vinculado'}
                          </p>
                        </div>
                      </button>

                      {/* Link to currently selected map token if needed */}
                      {selectedToken && selectedToken.id !== c.tokenId && (
                        <button
                          type="button"
                          onClick={() =>
                            handleLinkSelectedTokenToCombatant(c.id)
                          }
                          title={`Vincular ao token selecionado (${selectedToken.name})`}
                          className="p-1 border vtt-border vtt-surface text-[10px] vtt-accent-text hover:opacity-100"
                        >
                          <Link2 className="w-3 h-3" />
                        </button>
                      )}

                      {/* Reorder & delete controls */}
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleMoveCombatant(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 border vtt-border vtt-surface disabled:opacity-30"
                          title="Subir na ordem"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveCombatant(idx, 1)}
                          disabled={idx === current.combatants.length - 1}
                          className="p-1 border vtt-border vtt-surface disabled:opacity-30"
                          title="Descer na ordem"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveCombatant(c.id)}
                          className="p-1 border vtt-border vtt-surface hover:text-red-400"
                          title="Remover da lista"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Compact HP Bar + Quick Damage/Heal Buttons */}
                    <div className="mt-1.5 pt-1.5 border-t vtt-border flex items-center justify-between gap-2">
                      <div className="flex-1 min-w-0 space-y-0.5">
                        <div className="h-1.5 w-full bg-black/40 overflow-hidden">
                          <div
                            className="h-full transition-all duration-300"
                            style={{
                              width: `${hpPct}%`,
                              backgroundColor:
                                hpPct <= 25
                                  ? '#ef4444'
                                  : hpPct <= 55
                                  ? '#f59e0b'
                                  : '#10b981',
                            }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAdjustHp(c.id, -2)}
                          className="px-1.5 py-0.5 text-[10px] font-bold border vtt-border vtt-surface hover:text-red-400"
                          title="Causar 2 de dano"
                        >
                          -2
                        </button>
                        <span className="text-[11px] font-bold tabular-nums px-1">
                          {c.hpCurrent}/{c.hpMax}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustHp(c.id, 2)}
                          className="px-1.5 py-0.5 text-[10px] font-bold border vtt-border vtt-surface hover:text-emerald-400"
                          title="Curar 2 de vida"
                        >
                          +2
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Combatant Form (Type name or link selected token) */}
          <form
            onSubmit={handleAddCombatant}
            className="p-2 border vtt-border vtt-canvas space-y-2"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder={
                  selectedToken && linkSelectedToken
                    ? `Adicionar "${selectedToken.name}"...`
                    : 'Digite o nome na ordem de turno...'
                }
                className="flex-1 min-w-0 px-2 py-1.5 text-xs border vtt-border vtt-surface"
              />
              <select
                value={customRole}
                onChange={(e) =>
                  setCustomRole(e.target.value as 'player' | 'npc')
                }
                className="px-2 py-1.5 text-xs border vtt-border vtt-surface"
                aria-label="Papel do combatente"
              >
                <option value="player">Player</option>
                <option value="npc">NPC</option>
              </select>
              <button
                type="submit"
                className="px-2.5 py-1.5 text-xs font-semibold vtt-accent-btn flex items-center gap-1 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {selectedToken && (
              <label className="flex items-center gap-1.5 text-[11px] vtt-muted cursor-pointer">
                <input
                  type="checkbox"
                  checked={linkSelectedToken}
                  onChange={(e) => setLinkSelectedToken(e.target.checked)}
                />
                <span className="truncate">
                  Vincular ao token clicado no mapa:{' '}
                  <strong className="text-current">{selectedToken.name}</strong>
                </span>
              </label>
            )}
          </form>
        </div>

        {/* EXPANDABLE SECTOR 2: Fruit Ninja Mouse Slash Attack on Map Tokens */}
        <details className="group border vtt-border vtt-canvas">
          <summary className="px-2.5 py-2 cursor-pointer list-none flex items-center justify-between gap-2 vtt-subtle/60 hover:vtt-subtle">
            <div className="flex items-center gap-1.5 min-w-0">
              <Flame className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
              <span className="text-xs font-bold font-typewriter truncate">
                Ataque no Mouse (Fruit Ninja no Mapa)
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {cursorAttackMode !== 'none' && (
                <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase vtt-accent-btn">
                  Ativo
                </span>
              )}
              <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180" />
            </div>
          </summary>

          <div className="p-2.5 space-y-2.5 border-t vtt-border">
            <p className="text-[11px] vtt-muted leading-snug">
              Ative um golpe e arraste o mouse cortando por cima dos tokens no mapa para causar
              dano com som e efeito visual.
            </p>

            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  ['none', 'Desativado (Mover)', Crosshair],
                  ['blade', 'Corte / Espada', Swords],
                  ['blunt', 'Impacto / Soco', ShieldAlert],
                  ['shot', 'Tiro / Disparo', Crosshair],
                  ['arcane', 'Magia / Arcano', Wand2],
                ] as const
              ).map(([id, label, Icon]) => {
                const active = cursorAttackMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeCursorAttackMode(id)}
                    className={`py-1.5 px-2 text-[11px] font-semibold border flex items-center gap-1.5 ${
                      active
                        ? 'vtt-accent-btn border-transparent'
                        : 'vtt-surface vtt-border vtt-muted hover:opacity-100'
                    } ${id === 'none' ? 'col-span-2 justify-center' : ''}`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            <label className="block space-y-1 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">Dano por Corte/Golpe no Token</span>
                <span className="font-bold tabular-nums vtt-accent-text">
                  -{mouseAttackDamage} HP
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={40}
                step={1}
                value={mouseAttackDamage}
                onChange={(e) =>
                  onChangeMouseAttackDamage(Number(e.target.value))
                }
                className="w-full"
              />
            </label>
          </div>
        </details>

        {/* EXPANDABLE SECTOR 3: 3D Isometric Camera Tilt & Combat Post-Production */}
        <details className="group border vtt-border vtt-canvas">
          <summary className="px-2.5 py-2 cursor-pointer list-none flex items-center justify-between gap-2 vtt-subtle/60 hover:vtt-subtle">
            <div className="flex items-center gap-1.5 min-w-0">
              <Box className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
              <span className="text-xs font-bold font-typewriter truncate">
                Câmera 3D Isométrica & Pós-Produção
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] vtt-muted tabular-nums">
                {current.tiltAngleDeg}°
              </span>
              <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180" />
            </div>
          </summary>

          <div className="p-2.5 space-y-3 border-t vtt-border">
            <label className="block space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium">
                  Inclinação 3D do Cenário em Tempo Real
                </span>
                <span className="text-[11px] font-bold tabular-nums vtt-accent-text">
                  {current.tiltAngleDeg}°
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={45}
                step={1}
                value={current.tiltAngleDeg}
                onChange={(e) => {
                  const base = ensureState();
                  onUpdateCombatState({
                    ...base,
                    tiltAngleDeg: Number(e.target.value),
                  });
                }}
                className="w-full"
              />
              <div className="flex items-center justify-between text-[10px] vtt-muted">
                <span>0° (100% Top-Down)</span>
                <span>22° (Sutil 3D)</span>
                <span>45° (Isométrico)</span>
              </div>
            </label>

            <div className="flex flex-col gap-1.5 pt-1 border-t vtt-border">
              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Elevar Tokens em Relevo 2.5D</span>
                <input
                  type="checkbox"
                  checked={current.standupTokens3d}
                  onChange={(e) => {
                    const base = ensureState();
                    onUpdateCombatState({
                      ...base,
                      standupTokens3d: e.target.checked,
                    });
                  }}
                />
              </label>

              <label className="flex items-center justify-between text-xs cursor-pointer">
                <span>Mostrar Barras de Vida p/ Players</span>
                <input
                  type="checkbox"
                  checked={current.showHpToPlayers}
                  onChange={(e) => {
                    const base = ensureState();
                    onUpdateCombatState({
                      ...base,
                      showHpToPlayers: e.target.checked,
                    });
                  }}
                />
              </label>
            </div>

            <div className="space-y-1.5 pt-1 border-t vtt-border">
              <span className="text-xs font-semibold block">
                Filtro de Pós-Produção de Combate
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {POST_FX_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      const base = ensureState();
                      onUpdateCombatState({
                        ...base,
                        combatPostFx: opt.id,
                      });
                    }}
                    className={`py-1.5 px-2 text-[11px] border text-center ${
                      current.combatPostFx === opt.id
                        ? 'vtt-accent-btn border-transparent font-semibold'
                        : 'vtt-surface vtt-border vtt-muted'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </details>

        {/* EXPANDABLE SECTOR 4: Per-Scene Combat Music & Synchronized Duel Attack SFX */}
        <details className="group border vtt-border vtt-canvas">
          <summary className="px-2.5 py-2 cursor-pointer list-none flex items-center justify-between gap-2 vtt-subtle/60 hover:vtt-subtle">
            <div className="flex items-center gap-1.5 min-w-0">
              <Music className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
              <span className="text-xs font-bold font-typewriter truncate">
                Música de Combate & Sons de Ataque
              </span>
            </div>
            <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180 shrink-0" />
          </summary>

          <div className="p-2.5 space-y-3 border-t vtt-border">
            {/* Per-Scene Combat Music Selector */}
            <div className="space-y-1.5">
              <label className="block text-[11px] font-semibold">
                Música de Combate desta Cena
              </label>
              <select
                value={effectiveMusicTrackId}
                onChange={(e) => {
                  const nextTrackId = e.target.value;
                  const base = ensureState();
                  onUpdateCombatState({
                    ...base,
                    musicTrackId: nextTrackId,
                  });
                  onChangeCombatMusic?.(nextTrackId);
                }}
                className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface"
              >
                <option value="">Sem música de combate própria</option>
                {musicTracks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <p className="text-[10px] vtt-muted leading-snug">
                {musicTracks.length > 0
                  ? 'Toca automaticamente ao iniciar o combate nesta cena (se a troca automática de áudio estiver ligada) e retorna à música da cena ao encerrar.'
                  : 'Adicione faixas na aba Áudio para escolhê-las como trilha de combate desta cena.'}
              </p>
            </div>

            {/* Attack SFX synced with Duel Mode */}
            <div className="space-y-1.5 pt-2 border-t vtt-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold">
                  Sons de Ataque (Mesmos do Duelo)
                </span>
                <span className="text-[10px] vtt-muted">Sincronizado</span>
              </div>

              <div className="space-y-1.5">
                {(
                  [
                    ['blade', 'Corte / Lâmina'],
                    ['blunt', 'Impacto / Soco'],
                    ['shot', 'Tiro / Disparo'],
                    ['arcane', 'Magia / Arcano'],
                  ] as const
                ).map(([kind, label]) => {
                  const custom = localSfxMap[kind];
                  const isBusy = uploadingSfxKind === kind;
                  return (
                    <div
                      key={kind}
                      className="flex items-center justify-between gap-1.5 px-2 py-1.5 border vtt-border vtt-surface text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-medium truncate">{label}</p>
                        <p className="text-[10px] vtt-muted truncate">
                          {custom?.fileName || (custom ? 'Áudio customizado' : 'Padrão do duelo')}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            playTacticalAttackSfx(kind, {
                              campaignId,
                              attackSfxMap: localSfxMap,
                            })
                          }
                          title="Testar som de ataque"
                          className="p-1 border vtt-border hover:vtt-subtle"
                        >
                          <Volume2 className="w-3 h-3" />
                        </button>
                        {campaignId && gmUid && uploaderUid && (
                          <label
                            title="Enviar áudio personalizado (também atualiza no Duelo)"
                            className={`p-1 border vtt-border hover:vtt-subtle cursor-pointer ${
                              isBusy ? 'opacity-50 pointer-events-none' : ''
                            }`}
                          >
                            <Upload className="w-3 h-3" />
                            <input
                              type="file"
                              accept="audio/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) void handleUploadCustomAttackSfx(kind, file);
                                e.target.value = '';
                              }}
                            />
                          </label>
                        )}
                        {custom && (
                          <button
                            type="button"
                            onClick={() => handleResetAttackSfx(kind)}
                            title="Voltar ao som padrão"
                            className="p-1 border vtt-border hover:vtt-subtle text-rose-400"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </details>
      </div>
    </aside>
  );
}

interface TacticalCombatPlayerOverlayProps {
  combatState: ActiveTacticalCombatState | null | undefined;
  campaignId?: string;
  currentUid?: string;
  isGM?: boolean;
}

export function TacticalCombatPlayerOverlay({
  combatState,
  campaignId,
  currentUid,
  isGM = false,
}: TacticalCombatPlayerOverlayProps) {
  const [turnBanner, setTurnBanner] = useState<{
    name: string;
    isMyTurn: boolean;
    round: number;
    color: string;
  } | null>(null);
  const lastSlashIdRef = useRef<string>('');

  // Replay tactical slash SFX on Player & Second Screen devices using the exact same Duel SFX!
  useEffect(() => {
    if (isGM) return;
    const eff = combatState?.lastSlashEffect;
    if (!eff || !eff.id || eff.id === lastSlashIdRef.current) return;
    // Ignore stale slash effects older than 4s (e.g. on initial page load)
    if (Date.now() - eff.timestampMs > 4000) {
      lastSlashIdRef.current = eff.id;
      return;
    }
    lastSlashIdRef.current = eff.id;
    playTacticalAttackSfx(eff.kind, {
      campaignId,
      attackSfxMap: combatState?.attackSfxMap,
      url: eff.sfxUrl,
      mediaId: eff.sfxMediaId,
    });
  }, [combatState?.lastSlashEffect, combatState?.attackSfxMap, campaignId, isGM]);

  useEffect(() => {
    if (!combatState?.enabled || !combatState.activeCombatantId) {
      setTurnBanner(null);
      return;
    }
    const active = combatState.combatants.find(
      (c) => c.id === combatState.activeCombatantId
    );
    if (!active) return;

    const isMine =
      Boolean(currentUid && active.ownerUid && active.ownerUid === currentUid) ||
      (!isGM && active.role === 'player');

    setTurnBanner({
      name: active.name,
      isMyTurn: isMine,
      round: combatState.round,
      color: active.color || '#f59e0b',
    });

    const timer = window.setTimeout(() => {
      setTurnBanner(null);
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [
    combatState?.enabled,
    combatState?.activeCombatantId,
    combatState?.turnStartedAtMs,
    combatState?.round,
    currentUid,
    isGM,
  ]);

  if (!combatState || !combatState.enabled) return null;

  const activeCombatant =
    combatState.combatants.find((c) => c.id === combatState.activeCombatantId) ||
    null;

  return (
    <>
      {/* 1. Custom Combat Post-Production Screen Overlay */}
      {combatState.combatPostFx !== 'none' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-25 transition-opacity duration-500"
          style={{
            background:
              combatState.combatPostFx === 'crimson_alert'
                ? 'radial-gradient(circle at center, transparent 48%, rgba(185, 28, 28, 0.28) 84%, rgba(127, 29, 29, 0.65) 100%)'
                : combatState.combatPostFx === 'persona_rebel'
                ? 'linear-gradient(135deg, rgba(225, 29, 72, 0.16) 0%, transparent 28%, transparent 72%, rgba(15, 23, 42, 0.55) 100%)'
                : combatState.combatPostFx === 'cyber_grid'
                ? 'radial-gradient(circle at center, transparent 52%, rgba(14, 165, 233, 0.22) 86%, rgba(2, 132, 199, 0.48) 100%)'
                : 'radial-gradient(circle at center, transparent 54%, rgba(217, 119, 6, 0.16) 84%, rgba(15, 23, 42, 0.55) 100%)',
            boxShadow:
              combatState.combatPostFx === 'crimson_alert'
                ? 'inset 0 0 70px rgba(220, 38, 38, 0.35)'
                : combatState.combatPostFx === 'persona_rebel'
                ? 'inset 0 0 0 3px rgba(225, 29, 72, 0.55)'
                : combatState.combatPostFx === 'cyber_grid'
                ? 'inset 0 0 50px rgba(14, 165, 233, 0.28)'
                : 'inset 0 0 55px rgba(245, 158, 11, 0.22)',
          }}
        />
      )}

      {/* 2. Turn Order Floating List for Players & TV (when enabled by GM) */}
      {!isGM &&
        combatState.showTurnListToPlayers &&
        combatState.combatants.length > 0 && (
          <div className="pointer-events-auto absolute top-14 right-3 z-30 w-64 max-w-[calc(100vw-1.5rem)] vtt-surface/95 backdrop-blur-xs border shadow-xl p-2.5 space-y-2">
            <div className="flex items-center justify-between border-b vtt-border pb-1.5">
              <div className="flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5 vtt-accent-text" />
                <span className="text-[11px] font-bold uppercase tracking-wider font-typewriter">
                  Ordem de Turno
                </span>
              </div>
              <span className="text-[10px] font-bold vtt-accent-text tabular-nums">
                Rodada {combatState.round}
              </span>
            </div>

            <div className="space-y-1 max-h-52 overflow-y-auto">
              {combatState.combatants.map((c, idx) => {
                const isTurn = c.id === combatState.activeCombatantId;
                const hpPct = Math.max(
                  0,
                  Math.min(100, Math.round((c.hpCurrent / Math.max(1, c.hpMax)) * 100))
                );
                return (
                  <div
                    key={c.id}
                    className={`px-2 py-1.5 border flex items-center justify-between gap-2 transition-all ${
                      isTurn
                        ? 'vtt-subtle border-amber-400 ring-1 ring-amber-400/70 scale-[1.01]'
                        : 'vtt-canvas vtt-border opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-4 h-4 text-[10px] font-bold flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: isTurn ? c.color : 'transparent',
                          color: isTurn ? '#fff' : undefined,
                          border: `1px solid ${c.color}`,
                        }}
                      >
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold font-typewriter truncate">
                        {c.name}
                      </span>
                    </div>

                    {combatState.showHpToPlayers && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-10 h-1.5 bg-black/50 overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${hpPct}%`,
                              backgroundColor:
                                hpPct <= 25
                                  ? '#ef4444'
                                  : hpPct <= 55
                                  ? '#f59e0b'
                                  : '#10b981',
                            }}
                          />
                        </div>
                        <span className="text-[10px] font-bold tabular-nums vtt-muted">
                          {c.hpCurrent}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {activeCombatant && (
              <div className="pt-1 border-t vtt-border text-[10px] vtt-muted flex items-center justify-between">
                <span>Vez atual:</span>
                <strong className="text-amber-400 font-typewriter">
                  {activeCombatant.name}
                </strong>
              </div>
            )}
          </div>
        )}

      {/* 3. Central "SUA VEZ!" Dramatic Turn Banner Popup */}
      {turnBanner && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute inset-0 z-35 flex items-center justify-center p-4"
        >
          <div
            className="px-8 py-5 border-2 shadow-2xl text-center space-y-1.5 backdrop-blur-md animate-bounce"
            style={{
              backgroundColor: 'rgba(12, 12, 16, 0.92)',
              borderColor: turnBanner.color,
              boxShadow: `0 0 45px ${turnBanner.color}66, inset 0 0 20px ${turnBanner.color}33`,
            }}
          >
            <p className="text-[11px] font-extrabold uppercase tracking-[0.25em] text-amber-400">
              Combate em Andamento · Rodada {turnBanner.round}
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold font-typewriter tracking-tight text-white">
              {turnBanner.isMyTurn ? 'SUA VEZ!' : `VEZ DE ${turnBanner.name.toUpperCase()}`}
            </h2>
            <p className="text-xs text-zinc-300 font-medium">
              {turnBanner.isMyTurn
                ? `${turnBanner.name} — o seu token está brilhando no mapa!`
                : 'Aguardando ação do turno atual no tabuleiro'}
            </p>
          </div>
        </div>
      )}
    </>
  );
}
