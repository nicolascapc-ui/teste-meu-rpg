import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  ChevronDown,
  Ear,
  Headphones,
  Lock,
  Mic,
  MicOff,
  PhoneCall,
  PhoneOff,
  Pin,
  Plus,
  Radio,
  Settings2,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import type {
  CallParticipantState,
  LiveCallState,
  SceneToken,
  VoiceEffectPresetId,
  VoiceSubgroupAmbience,
} from '../types/vtt';
import {
  DEFAULT_VOICE_CHANNELS,
  type EngineSnapshot,
  type HardwareDeviceList,
  playWalkieTalkieSquelch,
  SUBGROUP_AMBIENCE_OPTIONS,
  updateLiveCallStateDoc,
  VOICE_PRESET_DEFINITIONS,
  voiceCallEngine,
} from '../lib/voiceCallEngine';

interface VoiceCallPanelProps {
  campaignId: string;
  gmUid: string;
  currentUid: string;
  currentUserName: string;
  role: 'gm' | 'player';
  liveCallState: LiveCallState | null;
  sceneTokens: SceneToken[];
  onBindTokenWebcam?: (tokenId: string, participantUid: string, showWebcam: boolean) => void;
}

function StreamVideoPreview({
  stream,
  muted = true,
  className = '',
}: {
  stream?: MediaStream;
  muted?: boolean;
  className?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (stream && stream.getVideoTracks().length > 0) {
      if (el.srcObject !== stream) {
        el.srcObject = stream;
      }
      void el.play().catch(() => {});
    } else {
      el.srcObject = null;
    }
  }, [stream]);

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted={muted}
      className={className}
    />
  );
}

export function VoiceCallPanel({
  campaignId,
  gmUid,
  currentUid,
  currentUserName,
  role,
  liveCallState,
  sceneTokens,
  onBindTokenWebcam,
}: VoiceCallPanelProps) {
  const [engineSnap, setEngineSnap] = useState<EngineSnapshot>(() =>
    voiceCallEngine.getSnapshot()
  );
  const [devices, setDevices] = useState<HardwareDeviceList>({
    audioInputs: [],
    videoInputs: [],
    audioOutputs: [],
  });
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelAmbience, setNewChannelAmbience] =
    useState<VoiceSubgroupAmbience>('none');
  const [draggingSpatialUid, setDraggingSpatialUid] = useState<string | null>(null);
  const radarRef = useRef<HTMLDivElement | null>(null);

  const isGM = role === 'gm';
  const channels = liveCallState?.channels?.length
    ? liveCallState.channels
    : DEFAULT_VOICE_CHANNELS;
  const participants = liveCallState?.participants || [];
  const activeWhisper = liveCallState?.activeWhisper || null;

  useEffect(() => {
    return voiceCallEngine.subscribe(setEngineSnap);
  }, []);

  useEffect(() => {
    voiceCallEngine.syncExternalContext(liveCallState, sceneTokens);
  }, [liveCallState, sceneTokens]);

  useEffect(() => {
    let mounted = true;
    void voiceCallEngine.listDevices().then((list) => {
      if (mounted) setDevices(list);
    });
    return () => {
      mounted = false;
    };
  }, [engineSnap.joined, engineSnap.cameraEnabled]);

  const handleJoin = async (withCamera = false) => {
    await voiceCallEngine.joinCall({
      campaignId,
      gmUid,
      userUid: currentUid,
      displayName: currentUserName,
      role,
      initialChannelId: 'main_table',
      withCamera,
    });
  };

  const handleLeave = async () => {
    await voiceCallEngine.leaveCall();
  };

  const handleCreateSubgroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newChannelName.trim();
    if (!trimmed) return;
    const newId = `sub_${Date.now().toString(36)}`;
    setNewChannelName('');
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      channels: [
        ...(prev.channels || DEFAULT_VOICE_CHANNELS),
        {
          id: newId,
          name: trimmed.slice(0, 48),
          ambience: newChannelAmbience,
        },
      ],
    }));
  };

  const handleDeleteSubgroup = async (channelId: string) => {
    if (channelId === 'main_table') return;
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      channels: prev.channels.filter((c) => c.id !== channelId),
      participants: prev.participants.map((p) =>
        p.channelId === channelId ? { ...p, channelId: 'main_table' } : p
      ),
    }));
  };

  const handleChangeChannelAmbience = async (
    channelId: string,
    ambience: VoiceSubgroupAmbience
  ) => {
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      channels: prev.channels.map((c) =>
        c.id === channelId ? { ...c, ambience } : c
      ),
    }));
  };

  const handleToggleCutsceneMuteAll = async () => {
    if (!isGM) return;
    const nextVal = !liveCallState?.cutsceneMuteAll;
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      cutsceneMuteAll: nextVal,
    }));
  };

  const handleToggleGlobalRadioMode = async () => {
    const nextVal = !liveCallState?.globalRadioMode;
    playWalkieTalkieSquelch();
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      globalRadioMode: nextVal,
    }));
  };

  const handleStartOrToggleWhisper = async (target: CallParticipantState) => {
    if (target.uid === currentUid) return;
    const isSameWhisper =
      activeWhisper &&
      ((activeWhisper.fromUid === currentUid && activeWhisper.toUid === target.uid) ||
        (activeWhisper.fromUid === target.uid && activeWhisper.toUid === currentUid));

    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      activeWhisper: isSameWhisper
        ? null
        : {
            fromUid: currentUid,
            fromName: currentUserName,
            toUid: target.uid,
            toName: target.displayName,
            startedAtMs: Date.now(),
          },
    }));
  };

  const handleClearWhisper = async () => {
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      activeWhisper: null,
    }));
  };

  const handleLinkTokenToParticipant = async (
    participantUid: string,
    tokenId: string
  ) => {
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.uid === participantUid
          ? {
              ...p,
              linkedTokenId: tokenId || undefined,
              showWebcamOnToken: Boolean(tokenId),
            }
          : p
      ),
    }));
    if (tokenId && onBindTokenWebcam) {
      onBindTokenWebcam(tokenId, participantUid, true);
    }
  };

  const handleToggleWebcamOnToken = async (participant: CallParticipantState) => {
    const nextShow = !participant.showWebcamOnToken;
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.uid === participant.uid ? { ...p, showWebcamOnToken: nextShow } : p
      ),
    }));
    if (participant.linkedTokenId && onBindTokenWebcam) {
      onBindTokenWebcam(participant.linkedTokenId, participant.uid, nextShow);
    }
  };

  const handleTogglePinToTabletop = async (participant: CallParticipantState) => {
    const nextPinned = !participant.pinnedToTabletop;
    await updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.uid === participant.uid ? { ...p, pinnedToTabletop: nextPinned } : p
      ),
    }));
  };

  const handleRadarPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingSpatialUid || !radarRef.current) return;
    const rect = radarRef.current.getBoundingClientRect();
    const x = Math.max(0.06, Math.min(0.94, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0.06, Math.min(0.94, (e.clientY - rect.top) / rect.height));
    void updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
      ...prev,
      participants: prev.participants.map((p) =>
        p.uid === draggingSpatialUid ? { ...p, spatialX: x, spatialY: y } : p
      ),
    }));
  };

  const availableTokens = sceneTokens.filter(
    (t) => (!t.layerKind || t.layerKind === 'token') && !t.isInvestigationTrigger
  );

  return (
    <div className="space-y-3 text-xs">
      {/* 1. BARRA PRINCIPAL DE COMANDO DA CALL */}
      <div className="p-3 rounded border vtt-border vtt-surface space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                engineSnap.joined
                  ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]'
                  : 'bg-zinc-500'
              }`}
            />
            <div className="truncate">
              <p className="font-semibold tracking-tight truncate">
                {engineSnap.joined
                  ? 'Conectado na Call da Mesa'
                  : 'Call de Voz & Vídeo (WebRTC)'}
              </p>
              <p className="text-[11px] vtt-muted truncate">
                {engineSnap.joined
                  ? `${participants.length} na sala · Câmera otimizada 360p`
                  : 'Converse, use Voicemod e sincronize webcam nos tokens'}
              </p>
            </div>
          </div>

          {!engineSnap.joined ? (
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={engineSnap.connecting}
                onClick={() => void handleJoin(false)}
                className="vtt-btn-primary px-3 py-1.5 rounded text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <PhoneCall className="w-3.5 h-3.5" />
                {engineSnap.connecting ? 'Conectando...' : 'Entrar com Voz'}
              </button>
              <button
                type="button"
                disabled={engineSnap.connecting}
                onClick={() => void handleJoin(true)}
                title="Entrar na call já com câmera 360p ligada"
                className="px-2.5 py-1.5 rounded border vtt-border hover:bg-black/10 inline-flex items-center gap-1"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void handleLeave()}
              className="px-2.5 py-1.5 rounded bg-red-600/90 hover:bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1 shrink-0"
            >
              <PhoneOff className="w-3.5 h-3.5" />
              Sair
            </button>
          )}
        </div>

        {engineSnap.errorMessage && (
          <div className="p-2 rounded border border-red-500/40 bg-red-500/10 text-red-300 text-[11px]">
            {engineSnap.errorMessage}
          </div>
        )}

        {/* Controles rápidos ao estar conectado */}
        {engineSnap.joined && (
          <div className="grid grid-cols-2 gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => voiceCallEngine.setMuted(!engineSnap.muted)}
              className={`px-2.5 py-2 rounded border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                engineSnap.muted
                  ? 'border-red-500/50 bg-red-500/15 text-red-300'
                  : 'vtt-border vtt-subtle hover:opacity-90'
              }`}
            >
              {engineSnap.muted ? (
                <>
                  <MicOff className="w-3.5 h-3.5" />
                  Microfone Mutado
                </>
              ) : (
                <>
                  <Mic className="w-3.5 h-3.5 text-emerald-400" />
                  Microfone Ativo
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                void voiceCallEngine.setCameraEnabled(!engineSnap.cameraEnabled)
              }
              className={`px-2.5 py-2 rounded border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                engineSnap.cameraEnabled
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'vtt-border vtt-subtle hover:opacity-90'
              }`}
            >
              {engineSnap.cameraEnabled ? (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  Câmera 360p Ativa
                </>
              ) : (
                <>
                  <CameraOff className="w-3.5 h-3.5" />
                  Ligar Câmera
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleToggleGlobalRadioMode()}
              className={`px-2.5 py-1.5 rounded border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors ${
                liveCallState?.globalRadioMode
                  ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                  : 'vtt-border hover:bg-black/10'
              }`}
              title="Ativa filtro de Walkie-Talkie com chiado 'tchk' ao falar"
            >
              <Radio className="w-3.5 h-3.5" />
              {liveCallState?.globalRadioMode ? 'Rádio Tático: ON' : 'Modo Walkie-Talkie'}
            </button>

            {isGM && (
              <button
                type="button"
                onClick={() => void handleToggleCutsceneMuteAll()}
                className={`px-2.5 py-1.5 rounded border text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors ${
                  liveCallState?.cutsceneMuteAll
                    ? 'border-red-500 bg-red-600 text-white'
                    : 'vtt-border hover:bg-black/10'
                }`}
                title="Silencia todos os jogadores simultaneamente para narração dramática ou cutscene"
              >
                <VolumeX className="w-3.5 h-3.5" />
                {liveCallState?.cutsceneMuteAll
                  ? 'Cutscene: Players Mudos'
                  : 'Mudo Geral (Cutscene)'}
              </button>
            )}
          </div>
        )}

        {/* Banner de Sussurro / Canal Privado ativo */}
        {activeWhisper && (
          <div className="p-2 rounded border border-purple-500/50 bg-purple-950/30 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Lock className="w-3.5 h-3.5 text-purple-300 shrink-0" />
              <span className="text-[11px] text-purple-200 truncate">
                Sussurro Privado: <strong>{activeWhisper.fromName}</strong> ↔{' '}
                <strong>{activeWhisper.toName}</strong>
              </span>
            </div>
            {(activeWhisper.fromUid === currentUid ||
              activeWhisper.toUid === currentUid ||
              isGM) && (
              <button
                type="button"
                onClick={() => void handleClearWhisper()}
                className="px-2 py-0.5 rounded bg-purple-500/30 hover:bg-purple-500/50 text-purple-100 text-[10px] font-semibold shrink-0"
              >
                Encerrar
              </button>
            )}
          </div>
        )}
      </div>

      {/* 2. SETOR: PARTICIPANTES, VOLUME INDIVIDUAL, SUSSURRO & WEBCAM NO TOKEN */}
      <details
        open
        className="group rounded border vtt-border vtt-surface overflow-hidden"
      >
        <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center justify-between font-semibold select-none hover:bg-black/5">
          <span className="inline-flex items-center gap-2">
            <Users className="w-3.5 h-3.5 vtt-accent" />
            Participantes & Webcam nos Tokens ({participants.length})
          </span>
          <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180" />
        </summary>

        <div className="p-3 pt-1 border-t vtt-border space-y-2.5">
          {participants.length === 0 ? (
            <p className="text-[11px] vtt-muted py-2 text-center">
              Nenhum participante conectado na call ainda. Clique em{' '}
              <strong>Entrar com Voz</strong> acima.
            </p>
          ) : (
            participants.map((p) => {
              const isMe = p.uid === currentUid;
              const isSpeaking = Boolean(engineSnap.speakingByUid[p.uid] || p.isSpeaking);
              const stream = engineSnap.streamsByUid[p.uid];
              const hasVideo =
                p.cameraEnabled && stream && stream.getVideoTracks().length > 0;
              const peerVol = engineSnap.peerVolumes[p.uid] ?? 1;
              const channelObj = channels.find((c) => c.id === p.channelId);
              const inWhisperWithMe =
                activeWhisper &&
                ((activeWhisper.fromUid === currentUid && activeWhisper.toUid === p.uid) ||
                  (activeWhisper.fromUid === p.uid && activeWhisper.toUid === currentUid));

              return (
                <div
                  key={p.uid}
                  className={`p-2.5 rounded border transition-all space-y-2 ${
                    isSpeaking
                      ? 'border-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                      : 'vtt-border vtt-subtle'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {/* Preview 360p ou Avatar com Anel de Voz (VAD) */}
                    <div
                      className={`relative w-12 h-12 rounded overflow-hidden shrink-0 border-2 transition-all bg-black/40 flex items-center justify-center ${
                        isSpeaking
                          ? 'border-emerald-400 shadow-[0_0_10px_#10b981]'
                          : 'border-white/15'
                      }`}
                    >
                      {hasVideo ? (
                        <StreamVideoPreview
                          stream={stream}
                          muted={true}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-display text-sm font-bold uppercase">
                          {p.displayName.slice(0, 2)}
                        </span>
                      )}
                      {p.muted && (
                        <span className="absolute bottom-0.5 right-0.5 bg-red-600 text-white rounded p-0.5">
                          <MicOff className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold truncate">
                          {p.displayName} {isMe ? '(Você)' : ''}
                        </span>
                        <span className="px-1.5 py-0.5 rounded text-[9px] uppercase font-mono border vtt-border">
                          {p.role === 'gm' ? 'Mestre' : 'Player'}
                        </span>
                        {p.voicePreset !== 'natural' && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] bg-amber-500/20 text-amber-300 font-mono">
                            FX: {p.voicePreset}
                          </span>
                        )}
                      </div>
                      <p className="text-[10px] vtt-muted truncate">
                        Canal: {channelObj?.name || 'Mesa Principal'}
                      </p>
                    </div>

                    {/* Botões rápidos: Sussurro + Fixar Câmera na Mesa */}
                    <div className="flex items-center gap-1 shrink-0">
                      {!isMe && (
                        <button
                          type="button"
                          onClick={() => void handleStartOrToggleWhisper(p)}
                          title="Sussurrar em canal privado rápido com este participante"
                          className={`px-2 py-1 rounded border text-[10px] font-semibold inline-flex items-center gap-1 ${
                            inWhisperWithMe
                              ? 'border-purple-400 bg-purple-600 text-white'
                              : 'vtt-border hover:bg-black/10'
                          }`}
                        >
                          <Ear className="w-3 h-3" />
                          Sussurrar
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleTogglePinToTabletop(p)}
                        title="Fixar/Desafixar janela de câmera flutuante no canto do Tabletop"
                        className={`p-1.5 rounded border text-[10px] ${
                          p.pinnedToTabletop
                            ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                            : 'vtt-border hover:bg-black/10 vtt-muted'
                        }`}
                      >
                        <Pin className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Volume Individual (para outros participantes) */}
                  {!isMe && (
                    <div className="flex items-center gap-2 pt-0.5">
                      <Volume2 className="w-3.5 h-3.5 vtt-muted shrink-0" />
                      <input
                        type="range"
                        min={0}
                        max={200}
                        value={Math.round(peerVol * 100)}
                        onChange={(e) =>
                          voiceCallEngine.setPeerVolume(
                            p.uid,
                            Number(e.target.value) / 100
                          )
                        }
                        className="flex-1 accent-[var(--vtt-accent)]"
                      />
                      <span className="text-[10px] font-mono w-9 text-right">
                        {Math.round(peerVol * 100)}%
                      </span>
                    </div>
                  )}

                  {/* Sincronizar Webcam / Voz com Token do Mapa */}
                  {(isGM || isMe) && availableTokens.length > 0 && (
                    <div className="pt-1 border-t vtt-border flex items-center justify-between gap-1.5 flex-wrap">
                      <select
                        aria-label="Vincular token à webcam"
                        value={p.linkedTokenId || ''}
                        onChange={(e) =>
                          void handleLinkTokenToParticipant(p.uid, e.target.value)
                        }
                        className="vtt-input rounded px-2 py-1 text-[11px] flex-1 min-w-[130px]"
                      >
                        <option value="">Sem token vinculado no mapa</option>
                        {availableTokens.map((t) => (
                          <option key={t.id} value={t.id}>
                            Token: {t.name}
                          </option>
                        ))}
                      </select>

                      {p.linkedTokenId && (
                        <button
                          type="button"
                          onClick={() => void handleToggleWebcamOnToken(p)}
                          className={`px-2 py-1 rounded border text-[10px] font-semibold inline-flex items-center gap-1 ${
                            p.showWebcamOnToken
                              ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                              : 'vtt-border hover:bg-black/10'
                          }`}
                          title="Alternar rapidamente entre ver a Webcam ao vivo dentro do token ou a Arte original do personagem"
                        >
                          <UserCheck className="w-3 h-3" />
                          {p.showWebcamOnToken ? 'Webcam no Token' : 'Arte do Token'}
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </details>

      {/* 3. SETOR: CANAIS DE VOZ & SUBGRUPOS (COM SOM AMBIENTE) */}
      <details className="group rounded border vtt-border vtt-surface overflow-hidden">
        <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center justify-between font-semibold select-none hover:bg-black/5">
          <span className="inline-flex items-center gap-2">
            <Waves className="w-3.5 h-3.5 vtt-accent" />
            Canais & Subgrupos de Voz ({channels.length})
          </span>
          <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180" />
        </summary>

        <div className="p-3 pt-2 border-t vtt-border space-y-2.5">
          <p className="text-[11px] vtt-muted">
            Separe jogadores em subgrupos (ex: grupo dividido na masmorra) com som ambiente próprio.
          </p>

          <div className="space-y-1.5">
            {channels.map((ch) => {
              const isCurrent = engineSnap.currentChannelId === ch.id;
              const count = participants.filter((p) => p.channelId === ch.id).length;

              return (
                <div
                  key={ch.id}
                  className={`p-2 rounded border flex flex-col gap-1.5 ${
                    isCurrent
                      ? 'border-[var(--vtt-accent)] bg-black/15'
                      : 'vtt-border vtt-subtle'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void voiceCallEngine.switchVoiceChannel(ch.id)}
                      className="text-left flex-1 min-w-0 flex items-center gap-2"
                    >
                      <Volume2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isCurrent ? 'vtt-accent' : 'vtt-muted'
                        }`}
                      />
                      <span className="font-semibold truncate">{ch.name}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono border vtt-border">
                        {count}
                      </span>
                    </button>

                    {isGM && ch.id !== 'main_table' && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteSubgroup(ch.id)}
                        className="p-1 rounded hover:bg-red-500/20 text-red-400"
                        title="Excluir subgrupo"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[10px]">
                    <span className="vtt-muted">Ambiente do canal:</span>
                    <select
                      aria-label={`Som ambiente de ${ch.name}`}
                      disabled={!isGM}
                      value={ch.ambience}
                      onChange={(e) =>
                        void handleChangeChannelAmbience(
                          ch.id,
                          e.target.value as VoiceSubgroupAmbience
                        )
                      }
                      className="vtt-input rounded px-1.5 py-0.5 text-[10px]"
                    >
                      {SUBGROUP_AMBIENCE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Volume local do ambiente do subgrupo */}
          <div className="flex items-center gap-2 pt-1">
            <span className="text-[11px] vtt-muted">Volume Ambiente do Canal:</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(engineSnap.ambienceVolume * 100)}
              onChange={(e) =>
                voiceCallEngine.setAmbienceVolume(Number(e.target.value) / 100)
              }
              className="flex-1 accent-[var(--vtt-accent)]"
            />
            <span className="text-[10px] font-mono w-8 text-right">
              {Math.round(engineSnap.ambienceVolume * 100)}%
            </span>
          </div>

          {/* Criar novo subgrupo (Mestre) */}
          {isGM && (
            <form
              onSubmit={(e) => void handleCreateSubgroup(e)}
              className="pt-2 border-t vtt-border space-y-1.5"
            >
              <label className="block text-[10px] font-mono uppercase vtt-muted">
                Criar Novo Subgrupo de Call
              </label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder="Ex: Sala do Trono..."
                  className="vtt-input rounded px-2 py-1 text-xs flex-1"
                />
                <select
                  aria-label="Som ambiente do novo subgrupo"
                  value={newChannelAmbience}
                  onChange={(e) =>
                    setNewChannelAmbience(e.target.value as VoiceSubgroupAmbience)
                  }
                  className="vtt-input rounded px-1.5 py-1 text-[11px]"
                >
                  {SUBGROUP_AMBIENCE_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="vtt-btn-primary px-2.5 py-1 rounded text-xs font-semibold inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          )}
        </div>
      </details>

      {/* 4. SETOR: VOICEMOD & EFEITOS DE VOZ (WEB AUDIO API NATIVO ZERO-LAG) */}
      <details className="group rounded border vtt-border vtt-surface overflow-hidden">
        <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center justify-between font-semibold select-none hover:bg-black/5">
          <span className="inline-flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5 vtt-accent" />
            Voicemod & Efeitos de Roleplay (Zero-Lag)
          </span>
          <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180" />
        </summary>

        <div className="p-3 pt-2 border-t vtt-border space-y-3">
          <div className="grid grid-cols-2 gap-1.5">
            {VOICE_PRESET_DEFINITIONS.map((preset) => {
              const active = engineSnap.voiceMod.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    voiceCallEngine.setVoicePreset(preset.id as VoiceEffectPresetId)
                  }
                  className={`p-2 rounded border text-left transition-all ${
                    active
                      ? 'border-[var(--vtt-accent)] bg-black/20 font-semibold'
                      : 'vtt-border vtt-subtle hover:opacity-90'
                  }`}
                >
                  <p className="text-xs truncate">{preset.label}</p>
                  <p className="text-[10px] vtt-muted truncate">{preset.subtitle}</p>
                </button>
              );
            })}
          </div>

          {/* Sliders de ajuste fino do Voicemod */}
          <div className="space-y-2 pt-1 border-t vtt-border">
            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span>Pitch (Tom da Voz)</span>
                <span className="font-mono">
                  {engineSnap.voiceMod.pitch > 0
                    ? `+${engineSnap.voiceMod.pitch}`
                    : engineSnap.voiceMod.pitch}{' '}
                  semitons
                </span>
              </div>
              <input
                type="range"
                min={-12}
                max={12}
                step={1}
                value={engineSnap.voiceMod.pitch}
                onChange={(e) =>
                  voiceCallEngine.updateVoiceMod({ pitch: Number(e.target.value) })
                }
                className="w-full accent-[var(--vtt-accent)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span>Reverb (Caverna / Ambiente)</span>
                <span className="font-mono">{engineSnap.voiceMod.reverb}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={engineSnap.voiceMod.reverb}
                onChange={(e) =>
                  voiceCallEngine.updateVoiceMod({ reverb: Number(e.target.value) })
                }
                className="w-full accent-[var(--vtt-accent)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-0.5">
                <span>Filtro de Rádio / Megafone</span>
                <span className="font-mono">{engineSnap.voiceMod.radioDrive}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={engineSnap.voiceMod.radioDrive}
                onChange={(e) =>
                  voiceCallEngine.updateVoiceMod({
                    radioDrive: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--vtt-accent)]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() =>
                  voiceCallEngine.setLocalMonitorEnabled(
                    !engineSnap.localMonitorEnabled
                  )
                }
                className={`px-2.5 py-1.5 rounded border text-[11px] font-medium inline-flex items-center gap-1.5 ${
                  engineSnap.localMonitorEnabled
                    ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-300'
                    : 'vtt-border hover:bg-black/10'
                }`}
              >
                <Headphones className="w-3.5 h-3.5" />
                {engineSnap.localMonitorEnabled
                  ? 'Ouvindo Minha Voz (Teste ON)'
                  : 'Testar Minha Voz'}
              </button>

              <button
                type="button"
                onClick={() => playWalkieTalkieSquelch()}
                className="px-2.5 py-1.5 rounded border vtt-border hover:bg-black/10 text-[11px] inline-flex items-center gap-1"
                title="Disparar som 'tchk' de rádio walkie-talkie"
              >
                <Radio className="w-3 h-3" />
                Bipe "Tchk"
              </button>
            </div>
          </div>
        </div>
      </details>

      {/* 5. SETOR: SOM ESPACIAL 3D (PANNERNODE HRTF) */}
      <details className="group rounded border vtt-border vtt-surface overflow-hidden">
        <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center justify-between font-semibold select-none hover:bg-black/5">
          <span className="inline-flex items-center gap-2">
            <Sliders className="w-3.5 h-3.5 vtt-accent" />
            Som Espacial 3D & Direção da Voz
          </span>
          <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180" />
        </summary>

        <div className="p-3 pt-2 border-t vtt-border space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px]">Ativar Áudio Espacial 3D (HRTF)</span>
            <input
              type="checkbox"
              disabled={!isGM}
              checked={Boolean(liveCallState?.spatialAudioEnabled)}
              onChange={(e) =>
                void updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
                  ...prev,
                  spatialAudioEnabled: e.target.checked,
                }))
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px]">
              Sincronizar automaticamente com Tokens do Mapa
            </span>
            <input
              type="checkbox"
              disabled={!isGM}
              checked={Boolean(liveCallState?.syncSpatialWithTokens)}
              onChange={(e) =>
                void updateLiveCallStateDoc(campaignId, gmUid, (prev) => ({
                  ...prev,
                  syncSpatialWithTokens: e.target.checked,
                }))
              }
            />
          </div>

          {/* Radar 2D interativo para o Mestre mover a posição sonora de cada player */}
          <div
            ref={radarRef}
            onPointerMove={handleRadarPointerMove}
            onPointerUp={() => setDraggingSpatialUid(null)}
            onPointerLeave={() => setDraggingSpatialUid(null)}
            className="relative w-full h-40 rounded border vtt-border bg-black/40 overflow-hidden select-none"
          >
            {/* Grade do Radar */}
            <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
              <div className="w-24 h-24 rounded-full border border-white/10" />
              <div className="absolute w-36 h-36 rounded-full border border-white/10" />
            </div>

            {participants.map((p) => {
              const speaking = Boolean(engineSnap.speakingByUid[p.uid] || p.isSpeaking);
              return (
                <div
                  key={p.uid}
                  onPointerDown={(e) => {
                    if (!isGM) return;
                    e.stopPropagation();
                    setDraggingSpatialUid(p.uid);
                  }}
                  style={{
                    left: `${(p.spatialX ?? 0.5) * 100}%`,
                    top: `${(p.spatialY ?? 0.5) * 100}%`,
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-shadow ${
                    isGM ? 'cursor-grab active:cursor-grabbing' : ''
                  } ${
                    speaking
                      ? 'border-emerald-400 bg-emerald-600 text-white shadow-[0_0_10px_#10b981]'
                      : 'vtt-border vtt-surface'
                  }`}
                >
                  {p.displayName.slice(0, 10)}
                </div>
              );
            })}
          </div>
          <p className="text-[10px] vtt-muted">
            {isGM
              ? 'Arraste o nome de cada jogador no radar (ou mova o token dele no mapa) para posicionar de onde a voz dele sai nos fones.'
              : 'O Mestre controla a posição espacial 3D da mesa.'}
          </p>
        </div>
      </details>

      {/* 6. SETOR: DISPOSITIVOS DE ENTRADA E SAÍDA */}
      <details className="group rounded border vtt-border vtt-surface overflow-hidden">
        <summary className="cursor-pointer list-none px-3 py-2.5 flex items-center justify-between font-semibold select-none hover:bg-black/5">
          <span className="inline-flex items-center gap-2">
            <Settings2 className="w-3.5 h-3.5 vtt-accent" />
            Dispositivos (Microfone, Câmera e Saída)
          </span>
          <ChevronDown className="w-3.5 h-3.5 vtt-muted transition-transform group-open:rotate-180" />
        </summary>

        <div className="p-3 pt-2 border-t vtt-border space-y-2.5">
          <div>
            <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
              Entrada de Microfone
            </label>
            <select
              value={engineSnap.audioInputId}
              onChange={(e) =>
                void voiceCallEngine.setAudioInputDevice(e.target.value)
              }
              className="vtt-input w-full rounded px-2 py-1.5 text-xs"
            >
              <option value="default">Microfone Padrão do Sistema</option>
              {devices.audioInputs.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Microfone ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
              Câmera de Vídeo (Captura Otimizada 360p)
            </label>
            <select
              value={engineSnap.videoInputId}
              onChange={(e) =>
                void voiceCallEngine.setVideoInputDevice(e.target.value)
              }
              className="vtt-input w-full rounded px-2 py-1.5 text-xs"
            >
              <option value="default">Webcam Padrão do Sistema</option>
              {devices.videoInputs.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Câmera ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono uppercase vtt-muted mb-1">
              Saída de Áudio (Fones / Caixa de Som)
            </label>
            <select
              value={engineSnap.audioOutputId}
              onChange={(e) =>
                void voiceCallEngine.setAudioOutputDevice(e.target.value)
              }
              className="vtt-input w-full rounded px-2 py-1.5 text-xs"
            >
              <option value="default">Saída Padrão do Sistema</option>
              {devices.audioOutputs.map((d, idx) => (
                <option key={d.deviceId || idx} value={d.deviceId}>
                  {d.label || `Saída de Áudio ${idx + 1}`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </details>
    </div>
  );
}
