import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  Compass,
  Dices,
  FileSpreadsheet,
  Hourglass,
  Image as ImageIcon,
  Mail,
  MessageSquare,
  Moon,
  PhoneCall,
  Sparkles,
  Swords,
  Volume2,
} from 'lucide-react';
import type {
  ActiveHandoutProjection,
  CharacterSheet,
  CustomSheetTemplate,
  DiceRoll,
  Handout,
  InterludeIconId,
  LiveCallState,
  LivePublicWiki,
  LiveTableState,
  SheetBlock,
} from '../types/vtt';
import { applyCampaignTheme, getSceneEffects } from '../lib/themes';
import { evaluateDiceFormula, isDiceFormula, type RollMode } from '../lib/diceEngine';
import { resolveMediaUrl } from '../lib/mediaStore';
import {
  clearPlayerMapMarkers,
  createCharacterSheet,
  deleteCampaignSheetTemplate,
  deleteCharacterSheet,
  joinCampaignByRoomCode,
  publishPlayerMapMarker,
  recordDiceRoll,
  removeInvestigationJournalEntry,
  removePlayerMapMarker,
  saveCampaignSheetTemplate,
  saveInvestigationJournalEntry,
  sendGeneralChatMessage,
  subscribeCampaignSheetTemplates,
  subscribeLiveState,
  subscribeLiveWiki,
  subscribePlayerPrivateHandouts,
  subscribeRolls,
  subscribeSheets,
  updateCharacterSheet,
} from '../lib/vttService';
import { applyChatAttachmentToSheet } from '../lib/sheetChatShare';
import { DIFFICULTY_META } from '../lib/investigationEngine';
import { useSyncedLiveAudio } from '../hooks/useSyncedLiveAudio';
import { CharacterSheetPanel } from '../components/CharacterSheetPanel';
import { DiceChatPanel } from '../components/DiceChatPanel';
import { CampaignChatPanel } from '../components/CampaignChatPanel';
import { TabletopCanvas } from '../components/TabletopCanvas';
import { SceneEffectsStage } from '../components/SceneEffectsOverlay';
import { HandoutOverlay } from '../components/HandoutOverlay';
import { DiceRollOverlay, type ActiveDiceAnimation } from '../components/DiceRollOverlay';
import { DuelArena3DOverlay } from '../components/DuelArena3DOverlay';
import { InvestigationSceneOverlay } from '../components/InvestigationSceneOverlay';
import { TacticalCombatPlayerOverlay } from '../components/TacticalCombatHud';
import { VoiceCallPanel } from '../components/VoiceCallPanel';
import { PlayerVolumePopover } from '../components/PlayerVolumePopover';
import { subscribeLiveCallState, voiceCallEngine } from '../lib/voiceCallEngine';

type MobileTab = 'sheet' | 'dice' | 'chat' | 'call' | 'clues' | 'scene';

function renderInterludeIcon(icon: InterludeIconId | undefined) {
  switch (icon) {
    case 'none':
      return null;
    case 'hourglass':
      return <Hourglass className="w-7 h-7 vtt-accent-text mx-auto animate-pulse" />;
    case 'compass':
      return <Compass className="w-7 h-7 vtt-accent-text mx-auto" />;
    case 'book':
      return <BookOpen className="w-7 h-7 vtt-accent-text mx-auto" />;
    case 'moon':
      return <Moon className="w-7 h-7 vtt-accent-text mx-auto" />;
    case 'swords':
      return <Swords className="w-7 h-7 vtt-accent-text mx-auto" />;
    default:
      return <Sparkles className="w-7 h-7 vtt-accent-text mx-auto animate-pulse" />;
  }
}

interface PlayerMobileViewProps {
  user: User;
  roomCode?: string;
  campaignId?: string;
  onExit: () => void;
}

export function PlayerMobileView({
  user,
  roomCode,
  campaignId: initialCampaignId,
  onExit,
}: PlayerMobileViewProps) {
  const [campaignId, setCampaignId] = useState(initialCampaignId || '');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(Boolean(roomCode && !initialCampaignId));
  const [joinAttemptNonce, setJoinAttemptNonce] = useState(0);
  const [syncNonce, setSyncNonce] = useState(0);
  const [syncStalled, setSyncStalled] = useState(false);
  const [syncErrorHint, setSyncErrorHint] = useState('');
  const [manualRoomCode, setManualRoomCode] = useState(roomCode || '');
  const [manualJoining, setManualJoining] = useState(false);

  const [liveState, setLiveState] = useState<LiveTableState | null>(null);
  const [liveWiki, setLiveWiki] = useState<LivePublicWiki | null>(null);
  const [sheets, setSheets] = useState<CharacterSheet[]>([]);
  const [sheetTemplates, setSheetTemplates] = useState<CustomSheetTemplate[]>([]);
  const [ownRolls, setOwnRolls] = useState<DiceRoll[]>([]);
  const [privateHandouts, setPrivateHandouts] = useState<Handout[]>([]);
  const [liveCallState, setLiveCallState] = useState<LiveCallState | null>(null);

  const [tab, setTab] = useState<MobileTab>('sheet');
  const [openedPrivateHandout, setOpenedPrivateHandout] = useState<ActiveHandoutProjection | null>(null);
  const [toast, setToast] = useState('');
  const [activeRollAnim, setActiveRollAnim] = useState<ActiveDiceAnimation | null>(null);
  const lastRollParamsRef = useRef<Parameters<typeof handleRoll>[0] | null>(null);
  const [interludeBgUrl, setInterludeBgUrl] = useState('');

  const syncedAudio = useSyncedLiveAudio(campaignId, liveState?.liveAudio);

  const clearRollAnim = useCallback(() => setActiveRollAnim(null), []);

  useEffect(() => {
    let alive = true;
    setInterludeBgUrl('');
    const cfg = liveState?.interludeConfig;
    if (!campaignId || (!cfg?.mediaId && !cfg?.imageUrl)) {
      return;
    }
    void resolveMediaUrl(cfg.mediaId, cfg.imageUrl, campaignId).then((url) => {
      if (alive) setInterludeBgUrl(url);
    });
    return () => {
      alive = false;
    };
  }, [campaignId, liveState?.interludeConfig?.mediaId, liveState?.interludeConfig?.imageUrl]);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Auto-join when arriving via /join/:roomCode QR link
  useEffect(() => {
    if (!roomCode || campaignId) return;
    let alive = true;
    setJoining(true);
    setJoinError('');
    void joinCampaignByRoomCode({
      roomCode,
      uid: user.uid,
      displayName: user.displayName || 'Jogador',
    })
      .then((info) => {
        if (!alive) return;
        setCampaignId(info.campaignId);
        setJoining(false);
      })
      .catch((err) => {
        if (!alive) return;
        setJoinError(err instanceof Error ? err.message : 'Não foi possível entrar na sala.');
        setJoining(false);
      });
    return () => {
      alive = false;
    };
  }, [roomCode, campaignId, user.uid, user.displayName, joinAttemptNonce]);

  // Live subscriptions once joined (resilient + auto-reconnect)
  useEffect(() => {
    if (!campaignId) return;
    setSyncStalled(false);
    setSyncErrorHint('');
    const unsubs = [
      subscribeLiveState(
        campaignId,
        (next) => {
          setLiveState(next);
          if (next) {
            setSyncStalled(false);
            setSyncErrorHint('');
          }
        },
        (err) => {
          const msg = err instanceof Error ? err.message : String(err);
          if (msg.toLowerCase().includes('permission')) {
            setSyncErrorHint(
              'Sua conta ainda não foi registrada nesta mesa. Digite o código da sala de 6 dígitos para entrar.'
            );
          } else {
            setSyncErrorHint('Reconectando à mesa em tempo real...');
          }
        }
      ),
      subscribeLiveWiki(campaignId, setLiveWiki),
      subscribeSheets(campaignId, 'ownerUid', user.uid, setSheets),
      subscribeCampaignSheetTemplates(campaignId, setSheetTemplates),
      subscribeRolls(campaignId, 'rollerUid', user.uid, setOwnRolls),
      subscribePlayerPrivateHandouts(campaignId, user.uid, setPrivateHandouts),
      subscribeLiveCallState(campaignId, setLiveCallState),
    ];
    return () => unsubs.forEach((u) => u());
  }, [campaignId, user.uid, syncNonce]);

  // Watchdog: if joined a campaignId but liveState hasn't arrived in 6s, surface recovery banner
  useEffect(() => {
    if (!campaignId || liveState) {
      setSyncStalled(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setSyncStalled(true);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [campaignId, liveState, syncNonce]);

  useEffect(() => {
    if (liveState?.theme) {
      applyCampaignTheme(liveState.theme);
    }
  }, [liveState?.theme]);

  // Keep 360° Spatial Audio engine synchronized with live map tokens even when the Call tab is not open
  useEffect(() => {
    voiceCallEngine.syncExternalContext(
      liveCallState,
      liveState?.activeScene?.tokens || [],
      user.uid
    );
  }, [liveCallState, liveState?.activeScene?.tokens, user.uid]);

  const playerViewMode = liveState?.activeScene?.playerViewMode || 'scene';
  const rawDuel = liveState?.activeScene?.activeDuel || null;
  const activeDuel =
    rawDuel && liveState?.activeScene && rawDuel.sceneId === liveState.activeScene.id
      ? rawDuel
      : null;
  const activeDuelKey = activeDuel ? `${liveState?.activeScene?.id || ''}:${activeDuel.id}` : '';

  const rawInvestigation = liveState?.activeScene?.activeInvestigation || null;
  const activeInvestigation =
    rawInvestigation &&
    rawInvestigation.isLiveToPlayers &&
    liveState?.activeScene &&
    rawInvestigation.sceneId === liveState.activeScene.id
      ? rawInvestigation
      : null;
  const activeInvestigationKey = activeInvestigation
    ? `${liveState?.activeScene?.id || ''}:${activeInvestigation.id}`
    : '';

  // Automatically focus the section chosen by the GM when the GM changes playerViewMode, or switch to 'scene' when entering a 3D Duel or Investigation Scene
  useEffect(() => {
    if (activeDuelKey || activeInvestigationKey) {
      setTab('scene');
      return;
    }
    if (!liveState?.activeScene?.playerViewMode) return;
    const mode = liveState.activeScene.playerViewMode;
    if (mode === 'scene' || mode === 'standby') {
      setTab('scene');
    } else if (mode === 'clues') {
      setTab('clues');
    } else if (mode === 'dice') {
      setTab('dice');
    }
  }, [liveState?.activeScene?.playerViewMode, activeDuelKey, activeInvestigationKey]);

  const uploadContext = useMemo(
    () => ({
      campaignId,
      gmUid: liveState?.gmUid || '',
      uploaderUid: user.uid,
    }),
    [campaignId, liveState?.gmUid, user.uid]
  );

  // Combine public room rolls + player's own hidden-to-GM rolls seamlessly
  const mergedRolls = (() => {
    const map = new Map<string, DiceRoll | LiveTableState['recentPublicRolls'][number]>();
    for (const r of liveState?.recentPublicRolls || []) {
      map.set(r.id, r);
    }
    for (const r of ownRolls) {
      map.set(r.id, r);
    }
    return Array.from(map.values());
  })();

  async function handleRoll(params: {
    input: string;
    label?: string;
    mode: RollMode;
    explode: boolean;
    visibility: 'public' | 'gm_only';
    blocks?: SheetBlock[];
    rollerName?: string;
    extraBonus?: number;
    critMin?: number;
    critMultiplier?: number;
    fumbleMax?: number;
  }) {
    if (!liveState || !campaignId) return;
    const isFormula = isDiceFormula(params.input) || Boolean(params.blocks);
    const evalResult = isFormula
      ? evaluateDiceFormula(params.input, {
          blocks: params.blocks,
          mode: params.mode,
          forceExplode: params.explode,
          extraBonus: params.extraBonus,
          critMin: params.critMin,
          critMultiplier: params.critMultiplier,
          fumbleMax: params.fumbleMax,
        })
      : {
          formula: 'chat',
          resolvedFormula: '',
          total: 0,
          summary: params.input,
          breakdown: '',
          outcome: 'chat' as const,
        };

    const rollerDisplay = params.rollerName || sheets[0]?.name || user.displayName || 'Jogador';

    if (evalResult.outcome !== 'chat') {
      lastRollParamsRef.current = params;
      setActiveRollAnim({
        id: `anim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        rollerName: rollerDisplay,
        label: params.label || 'Rolagem de Dados',
        formula: evalResult.formula,
        total: evalResult.total,
        summary:
          params.visibility === 'gm_only'
            ? `${evalResult.summary} (Só Mestre)`
            : evalResult.summary,
        breakdown: evalResult.breakdown,
        outcome: evalResult.outcome,
      });
    }

    await recordDiceRoll({
      campaignId,
      gmUid: liveState.gmUid,
      rollerUid: user.uid,
      rollerName: rollerDisplay,
      label: params.label || '',
      formula: evalResult.formula,
      resolvedFormula: evalResult.resolvedFormula,
      total: evalResult.total,
      summary: evalResult.summary,
      breakdown: evalResult.breakdown,
      outcome: evalResult.outcome,
      visibility: params.visibility,
      currentRecentPublicRolls: liveState.recentPublicRolls || [],
    });
  }

  if (joining) {
    return (
      <div className="min-h-screen vtt-canvas flex flex-col items-center justify-center p-6 text-center gap-4">
        <p className="text-sm font-typewriter">Entrando na sala {roomCode}...</p>
        <button
          type="button"
          onClick={onExit}
          className="px-4 py-2 text-xs border vtt-border vtt-surface"
        >
          Cancelar e voltar
        </button>
      </div>
    );
  }

  if (joinError) {
    return (
      <div className="min-h-screen vtt-canvas flex items-center justify-center p-6">
        <div className="max-w-sm w-full vtt-surface border p-6 space-y-4 text-center">
          <h1 className="text-lg font-bold font-typewriter">Não foi possível entrar</h1>
          <p className="text-xs vtt-muted">{joinError}</p>
          <div className="flex flex-col gap-2">
            {roomCode && (
              <button
                type="button"
                onClick={() => setJoinAttemptNonce((n) => n + 1)}
                className="w-full py-2.5 text-xs font-semibold vtt-accent-btn"
              >
                Tentar novamente
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="w-full py-2.5 text-xs font-semibold border vtt-border"
            >
              Voltar ao início
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sceneEffects = getSceneEffects(liveState?.theme);

  return (
    <div className="h-[100dvh] w-full flex flex-col vtt-canvas overflow-hidden">
      {/* Compact Top App Bar */}
      <header className="h-12 px-3 border-b vtt-border vtt-surface flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onExit}
          className="min-h-[40px] min-w-[40px] flex items-center justify-center vtt-muted"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h1 className="text-sm font-bold font-typewriter truncate flex-1 text-center">
          {liveState?.campaignTitle || 'Mesa Digital'}
        </h1>
        <div className="flex items-center gap-1.5 shrink-0">
          <PlayerVolumePopover
            localMuted={syncedAudio.localMuted}
            hasActiveAudio={syncedAudio.hasActiveAudio}
            blockedByAutoplay={syncedAudio.blockedByAutoplay}
            activeMusicName={syncedAudio.activeMusicName}
            activeAmbienceName={syncedAudio.activeAmbienceName}
            localVolumes={syncedAudio.localVolumes}
            onToggleMute={syncedAudio.toggleLocalMute}
            onChangeVolume={syncedAudio.setLocalVolume}
            onResetVolumes={syncedAudio.resetLocalVolumes}
            onUnlockAudio={syncedAudio.unlockAudio}
          />
          <span className="text-[11px] vtt-muted whitespace-nowrap">
            {privateHandouts.length > 0 ? `${privateHandouts.length} pista(s)` : 'Jogador'}
          </span>
        </div>
      </header>

      {/* One-Tap Autoplay Unlock Banner when GM starts music/ambience on mobile/browser */}
      {syncedAudio.blockedByAutoplay && syncedAudio.hasActiveAudio && !syncedAudio.localMuted && (
        <button
          type="button"
          onClick={() => void syncedAudio.unlockAudio()}
          className="w-full px-3 py-2 text-xs font-semibold vtt-accent-btn flex items-center justify-center gap-2 shrink-0 border-b vtt-border"
        >
          <Volume2 className="w-4 h-4 shrink-0" />
          <span className="truncate">
            Toque para ativar o áudio da mesa
            {syncedAudio.activeTrackLabel ? ` · ${syncedAudio.activeTrackLabel}` : ''}
          </span>
        </button>
      )}

      {/* Connection Recovery Banner when live table sync is stalled or needs room code */}
      {(syncStalled || syncErrorHint) && !liveState && (
        <div className="w-full px-3 py-2.5 border-b vtt-border vtt-surface flex flex-wrap items-center justify-between gap-2 shrink-0">
          <p className="text-[11px] vtt-muted flex-1 min-w-[200px]">
            {syncErrorHint ||
              'A sincronização com a mesa está demorando mais que o normal.'}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              type="text"
              value={manualRoomCode}
              onChange={(e) => setManualRoomCode(e.target.value.toUpperCase().slice(0, 6))}
              placeholder="Código (6)"
              className="w-24 px-2 py-1 text-[11px] uppercase font-mono border vtt-border bg-transparent"
            />
            <button
              type="button"
              disabled={manualJoining || manualRoomCode.trim().length !== 6}
              onClick={async () => {
                setManualJoining(true);
                try {
                  const info = await joinCampaignByRoomCode({
                    roomCode: manualRoomCode,
                    uid: user.uid,
                    displayName: user.displayName || 'Jogador',
                  });
                  setCampaignId(info.campaignId);
                  setSyncNonce((n) => n + 1);
                  setToast('Reconectado à mesa!');
                } catch (err) {
                  setToast(err instanceof Error ? err.message : 'Código inválido.');
                } finally {
                  setManualJoining(false);
                }
              }}
              className="px-2.5 py-1 text-[11px] font-semibold border vtt-border whitespace-nowrap disabled:opacity-40"
            >
              {manualJoining ? 'Entrando...' : 'Validar código'}
            </button>
            <button
              type="button"
              onClick={() => setSyncNonce((n) => n + 1)}
              className="px-2.5 py-1 text-[11px] font-semibold vtt-accent-btn whitespace-nowrap"
            >
              Recarregar conexão
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 min-h-0 overflow-hidden relative max-w-4xl w-full mx-auto">
        {tab === 'sheet' && (
          <CharacterSheetPanel
            uploadContext={uploadContext}
            sheets={sheets}
            isGM={Boolean(liveState && liveState.gmUid === user.uid)}
            campaignTemplates={sheetTemplates}
            currentUserUid={user.uid}
            currentUserName={user.displayName || 'Jogador'}
            canManageCampaignTemplates={Boolean(liveState && liveState.gmUid === user.uid)}
            onSaveCampaignTemplate={
              liveState
                ? (tpl) =>
                    saveCampaignSheetTemplate({
                      campaignId,
                      gmUid: liveState.gmUid,
                      ...tpl,
                    })
                : undefined
            }
            onDeleteCampaignTemplate={(templateId) =>
              deleteCampaignSheetTemplate(campaignId, templateId)
            }
            onCreateSheet={async (payload) => {
              if (!liveState || !campaignId) return '';
              return createCharacterSheet({
                campaignId,
                gmUid: liveState.gmUid,
                ownerUid: payload.ownerUid || user.uid,
                ownerName: payload.ownerName || user.displayName || 'Jogador',
                ...payload,
              });
            }}
            onUpdateSheet={(sheet) =>
              updateCharacterSheet(campaignId, sheet.id, {
                ownerUid: sheet.ownerUid,
                ownerName: sheet.ownerName,
                visibility: sheet.visibility,
                name: sheet.name,
                subtitle: sheet.subtitle,
                bio: sheet.bio || '',
                templateId: sheet.templateId,
                mode: sheet.mode,
                avatarUrl: sheet.avatarUrl || '',
                avatarMediaId: sheet.avatarMediaId || '',
                pdfUrl: sheet.pdfUrl,
                pdfMediaId: sheet.pdfMediaId,
                pdfFileName: sheet.pdfFileName,
                blocks: sheet.blocks,
              })
            }
            onDeleteSheet={(id) => deleteCharacterSheet(campaignId, id)}
            onRollFromSheet={async ({
              sheetName,
              label,
              formula,
              blocks,
              critMin,
              critMultiplier,
              fumbleMax,
            }) => {
              await handleRoll({
                input: formula,
                label,
                mode: 'normal',
                explode: false,
                visibility: 'public',
                blocks,
                rollerName: sheetName,
                critMin,
                critMultiplier,
                fumbleMax,
              });
            }}
            onShareToChat={
              liveState && campaignId
                ? async (attachment, introText) => {
                    await sendGeneralChatMessage({
                      campaignId,
                      gmUid: liveState.gmUid,
                      senderUid: user.uid,
                      senderName: sheets[0]?.name || user.displayName || 'Jogador',
                      senderRole: 'player',
                      text: introText || '',
                      attachment,
                    });
                    setToast(`"${attachment.title}" compartilhado no chat da mesa.`);
                  }
                : undefined
            }
            onNotify={setToast}
          />
        )}

        {tab === 'dice' && (
          <DiceChatPanel
            rolls={mergedRolls}
            isGM={false}
            activeSheet={sheets[0] || null}
            onExecuteInput={(p) => handleRoll(p)}
          />
        )}

        {tab === 'chat' && liveState && campaignId && (
          <CampaignChatPanel
            campaignId={campaignId}
            gmUid={liveState.gmUid}
            gmName="Mestre"
            currentUid={user.uid}
            currentName={sheets[0]?.name || user.displayName || 'Jogador'}
            isGM={false}
            uploadContext={uploadContext}
            sheets={sheets}
            onAddItemToSheet={async (sheetId, attachment) => {
              const target = sheets.find((s) => s.id === sheetId);
              if (!target) return;
              const { blocks: nextBlocks, feedback } = applyChatAttachmentToSheet(
                target,
                attachment
              );
              await updateCharacterSheet(campaignId, target.id, {
                name: target.name,
                subtitle: target.subtitle,
                bio: target.bio || '',
                templateId: target.templateId,
                mode: target.mode,
                avatarUrl: target.avatarUrl || '',
                avatarMediaId: target.avatarMediaId || '',
                pdfUrl: target.pdfUrl,
                pdfMediaId: target.pdfMediaId,
                pdfFileName: target.pdfFileName,
                blocks: nextBlocks,
              });
              setToast(feedback);
            }}
            onRollFormula={async ({ label, formula, rollerName, blocks }) => {
              await handleRoll({
                input: formula,
                label,
                mode: 'normal',
                explode: false,
                visibility: 'public',
                blocks,
                rollerName,
              });
            }}
            onNotify={setToast}
          />
        )}

        {tab === 'call' && campaignId && (
          <div className="h-full overflow-y-auto p-3.5">
            {liveState ? (
              <VoiceCallPanel
                campaignId={campaignId}
                gmUid={liveState.gmUid}
                currentUid={user.uid}
                currentUserName={sheets[0]?.name || user.displayName || 'Jogador'}
                role="player"
                liveCallState={liveCallState}
                sceneTokens={liveState.activeScene?.tokens || []}
              />
            ) : (
              <div className="p-4 border vtt-border vtt-surface space-y-2 text-center">
                <p className="text-xs font-semibold">Sincronizando mesa para abrir a call...</p>
                <p className="text-[11px] vtt-muted">
                  Aguarde um instante ou clique abaixo para recarregar a conexão.
                </p>
                <button
                  type="button"
                  onClick={() => setSyncNonce((n) => n + 1)}
                  className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn"
                >
                  Recarregar conexão
                </button>
              </div>
            )}
          </div>
        )}

        {tab === 'clues' && (
          <div className="h-full overflow-y-auto p-4 space-y-6">
            {/* Private Individual Handouts sent ONLY to this player */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between border-b vtt-border pb-2">
                <h2 className="text-sm font-bold font-typewriter flex items-center gap-2">
                  <Mail className="w-4 h-4 vtt-accent-text" />
                  Bilhetes Individuais (Só para você)
                </h2>
                <span className="text-xs vtt-muted tabular-nums">{privateHandouts.length}</span>
              </div>

              {privateHandouts.length === 0 ? (
                <p className="text-xs vtt-muted py-2">
                  Quando o mestre enviar uma pista ou bilhete secreto só para você, ele aparecerá aqui.
                </p>
              ) : (
                <div className="space-y-2">
                  {privateHandouts.map((h) => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() =>
                        setOpenedPrivateHandout({
                          id: h.id,
                          title: h.title,
                          kind: h.kind,
                          imageUrl: h.imageUrl,
                          mediaId: h.mediaId,
                          body: h.body,
                        })
                      }
                      className="w-full min-h-[56px] p-3.5 text-left vtt-surface border vtt-border flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold font-typewriter truncate">{h.title}</p>
                        {h.body && <p className="text-[11px] vtt-muted truncate mt-0.5">{h.body}</p>}
                      </div>
                      <span className="text-xs font-semibold vtt-accent-text whitespace-nowrap shrink-0">
                        Abrir
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Session Investigation Journal (Diário da Investigação) */}
            {(liveState?.investigationJournal?.length || 0) > 0 && (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between border-b vtt-border pb-2">
                  <h2 className="text-sm font-bold font-typewriter">Diário da Investigação</h2>
                  <span className="text-xs vtt-muted tabular-nums">
                    {liveState?.investigationJournal?.length || 0}
                  </span>
                </div>
                <div className="space-y-2.5">
                  {(liveState?.investigationJournal || []).map((entry) => {
                    const diffMeta = DIFFICULTY_META[entry.difficulty || 1];
                    return (
                      <article
                        key={entry.id}
                        className="vtt-surface border vtt-border p-3.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] vtt-muted truncate">
                            {entry.investigationTitle} ·{' '}
                            <span style={{ color: diffMeta.color }}>{diffMeta.shortLabel}</span>
                          </p>
                          <span className="text-[10px] vtt-muted shrink-0">
                            {entry.notedByName}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold font-typewriter">{entry.title}</h3>
                        <p className="text-xs leading-relaxed whitespace-pre-wrap">
                          {entry.description}
                        </p>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Public Campaign Wiki Notes */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between border-b vtt-border pb-2">
                <h2 className="text-sm font-bold font-typewriter">Anotações Públicas da Campanha</h2>
                <span className="text-xs vtt-muted tabular-nums">
                  {liveWiki?.notes?.length || 0}
                </span>
              </div>

              {!liveWiki?.notes?.length ? (
                <p className="text-xs vtt-muted py-2">
                  Nenhuma anotação pública liberada pelo mestre ainda.
                </p>
              ) : (
                <div className="space-y-3">
                  {liveWiki.notes.map((n) => (
                    <article key={n.id} className="vtt-surface border vtt-border p-4 space-y-1.5">
                      <p className="text-[11px] vtt-muted">{n.folder}</p>
                      <h3 className="text-sm font-bold font-typewriter">{n.title}</h3>
                      <p className="text-xs leading-relaxed whitespace-pre-wrap">{n.content}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'scene' && (
          <div className="h-full w-full relative">
            <SceneEffectsStage
              effects={sceneEffects}
              sceneEffects={liveState?.activeScene?.sceneEffects || null}
              shakePulseMs={liveState?.shakePulseMs}
              className="w-full h-full"
            >
              <TabletopCanvas
                campaignId={campaignId}
                scene={liveState?.activeScene || null}
                mode="player"
                activeDuel={activeDuel}
                tacticalCombat={liveState?.activeScene?.activeTacticalCombat || null}
                playerMarkers={liveState?.playerMarkers || []}
                currentUserUid={user.uid}
                currentUserName={sheets[0]?.name || user.displayName || 'Jogador'}
                onPublishPlayerMarker={(marker) => {
                  if (!campaignId) return;
                  void publishPlayerMapMarker(campaignId, marker, liveState);
                }}
                onRemovePlayerMarker={(markerId) => {
                  if (!campaignId) return;
                  void removePlayerMapMarker(campaignId, markerId, liveState);
                }}
                onClearPlayerMarkers={(scope) => {
                  if (!campaignId) return;
                  void clearPlayerMapMarkers(campaignId, liveState, {
                    sceneId: liveState?.activeScene?.id,
                    authorUid: scope === 'mine' ? user.uid : undefined,
                  });
                }}
                onNotify={setToast}
                liveCallState={liveCallState}
                gmUid={liveState?.gmUid || ''}
              />
              <TacticalCombatPlayerOverlay
                campaignId={campaignId}
                combatState={liveState?.activeScene?.activeTacticalCombat}
                currentUid={user.uid}
                isGM={false}
              />
              {!activeDuel && !activeInvestigation && playerViewMode === 'standby' && (
                <div className="absolute inset-0 z-30 vtt-canvas flex flex-col items-center justify-center p-6 text-center overflow-hidden">
                  {interludeBgUrl && (
                    <>
                      <img
                        src={interludeBgUrl}
                        alt={liveState?.interludeConfig?.title || liveState?.campaignTitle || 'Interlúdio'}
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/55 backdrop-blur-[2px]" />
                    </>
                  )}
                  <div className="relative z-10 max-w-sm w-full space-y-3 p-6 border vtt-border vtt-surface/90 backdrop-blur-md shadow-xl">
                    {renderInterludeIcon(liveState?.interludeConfig?.icon)}
                    <h2 className="text-xl font-bold font-typewriter">
                      {liveState?.interludeConfig?.title?.trim() ||
                        liveState?.campaignTitle ||
                        'Mesa Digital'}
                    </h2>
                    <p className="text-xs vtt-muted leading-relaxed whitespace-pre-wrap">
                      {liveState?.interludeConfig?.subtitle?.trim() ||
                        'O mestre está preparando o próximo cenário nos bastidores. Você pode consultar sua Ficha, Dados, Chat ou Pistas abaixo.'}
                    </p>
                  </div>
                </div>
              )}

              {/* 3D Confrontation / Duel Arena for Player inside SceneEffectsStage so CRT & FX apply + exit zoom animates! */}
              <DuelArena3DOverlay
                campaignId={campaignId}
                duel={activeDuel}
                mode="player"
                onExecuteDuelAction={({ side, action, rollDamageOnly }) => {
                  if (side !== 'player') return;
                  const formulaToRoll =
                    rollDamageOnly && action.damageFormula ? action.damageFormula : action.formula;
                  const activePlayerName =
                    activeDuel?.player.name ||
                    sheets[0]?.name ||
                    user.displayName ||
                    'Jogador';
                  void handleRoll({
                    input: formulaToRoll,
                    label: rollDamageOnly ? `${action.label} (Dano)` : action.label,
                    mode: 'normal',
                    explode: false,
                    visibility: 'public',
                    blocks: sheets[0]?.blocks,
                    rollerName: activePlayerName,
                  });
                }}
              />

              {/* Point & Click Investigation Scene for Players */}
              {activeInvestigation && !activeDuel && (
                <InvestigationSceneOverlay
                  campaignId={campaignId}
                  currentUserUid={user.uid}
                  currentUserName={sheets[0]?.name || user.displayName || 'Jogador'}
                  mode="player"
                  investigation={activeInvestigation}
                  journalEntries={liveState?.investigationJournal || []}
                  onNoteClue={async (hotspot) => {
                    if (!campaignId) return;
                    const noteAuthor = sheets[0]?.name || user.displayName || 'Jogador';
                    await saveInvestigationJournalEntry(
                      campaignId,
                      {
                        id: `jrn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                        investigationId: activeInvestigation.id,
                        investigationTitle: activeInvestigation.title || 'Investigação',
                        hotspotId: hotspot.id,
                        title: hotspot.title || 'Pista',
                        description: hotspot.description || '',
                        zoomImageUrl: hotspot.zoomImageUrl || '',
                        zoomMediaId: hotspot.zoomMediaId || '',
                        difficulty: hotspot.difficulty || 1,
                        notedByUid: user.uid,
                        notedByName: noteAuthor,
                        notedAtMs: Date.now(),
                      },
                      liveState
                    );
                    setToast(`"${hotspot.title || 'Pista'}" anotada no Diário da Investigação!`);
                  }}
                  onRemoveJournalEntry={async (entryId) => {
                    if (!campaignId) return;
                    await removeInvestigationJournalEntry(campaignId, entryId, liveState);
                  }}
                  onNotify={setToast}
                />
              )}
            </SceneEffectsStage>
          </div>
        )}

        {toast && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 px-4 py-2 text-xs font-semibold vtt-surface border shadow-lg whitespace-nowrap">
            {toast}
          </div>
        )}
      </main>

      {/* Thumb-Zone Bottom Navigation Bar */}
      <nav
        aria-label="Navegação do jogador"
        className="h-14 border-t vtt-border vtt-surface grid grid-cols-6 items-center shrink-0"
      >
        {(
          [
            ['sheet', 'Ficha', FileSpreadsheet],
            ['dice', 'Dados', Dices],
            ['chat', 'Chat', MessageSquare],
            ['call', 'Call', PhoneCall],
            ['clues', 'Pistas', BookOpen],
            ['scene', 'Cena', ImageIcon],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[48px] h-full flex flex-col items-center justify-center gap-0.5 text-[11px] transition-colors ${
                active ? 'vtt-accent-text font-bold' : 'vtt-muted'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Global Pop-up Handout triggered by GM ("Mostrar para todos") */}
      <HandoutOverlay
        campaignId={campaignId}
        handout={liveState?.activeHandout || null}
        canDismiss={false}
      />

      {/* Individual Private Handout opened by Player */}
      {!liveState?.activeHandout && openedPrivateHandout && (
        <HandoutOverlay
          campaignId={campaignId}
          handout={openedPrivateHandout}
          canDismiss
          dismissLabel="Fechar bilhete"
          onDismiss={() => setOpenedPrivateHandout(null)}
        />
      )}

      {/* Dynamic Rolling Dice Animation (renders above Fullscreen Sheets at z-[120]) */}
      <DiceRollOverlay
        roll={activeRollAnim}
        onComplete={clearRollAnim}
        onReroll={() => {
          if (lastRollParamsRef.current) {
            void handleRoll(lastRollParamsRef.current);
          }
        }}
        position="center"
      />
    </div>
  );
}
