import React, { useEffect, useRef, useState } from 'react';
import {
  CloudRain,
  Music,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PlayerLocalVolumes } from '../hooks/useSyncedLiveAudio';

interface PlayerVolumePopoverProps {
  localVolumes: PlayerLocalVolumes;
  localMuted: boolean;
  hasActiveAudio: boolean;
  blockedByAutoplay: boolean;
  activeMusicName: string;
  activeAmbienceName: string;
  onChangeVolume: (channel: keyof PlayerLocalVolumes, value: number) => void;
  onToggleMute: () => void;
  onResetVolumes: () => void;
  onUnlockAudio: () => Promise<void>;
  compact?: boolean;
}

export function PlayerVolumePopover({
  localVolumes,
  localMuted,
  hasActiveAudio,
  blockedByAutoplay,
  activeMusicName,
  activeAmbienceName,
  onChangeVolume,
  onToggleMute,
  onResetVolumes,
  onUnlockAudio,
  compact = false,
}: PlayerVolumePopoverProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (ev: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(ev.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  const masterPct = Math.round(localVolumes.master * 100);
  const isCustom =
    localMuted ||
    Math.abs(localVolumes.master - 1) > 0.01 ||
    Math.abs(localVolumes.music - 1) > 0.01 ||
    Math.abs(localVolumes.ambience - 1) > 0.01 ||
    Math.abs(localVolumes.sfx - 1) > 0.01;

  const sliders: Array<{
    key: keyof PlayerLocalVolumes;
    label: string;
    subtitle?: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'master',
      label: 'Volume Geral (Seu Dispositivo)',
      icon: <Volume2 className="w-3.5 h-3.5 vtt-accent" />,
    },
    {
      key: 'music',
      label: 'Música de Fundo',
      subtitle: activeMusicName || 'Nenhuma faixa tocando',
      icon: <Music className="w-3.5 h-3.5 vtt-accent" />,
    },
    {
      key: 'ambience',
      label: 'Som Ambiente',
      subtitle: activeAmbienceName || 'Sem ambiente ativo',
      icon: <CloudRain className="w-3.5 h-3.5 vtt-accent" />,
    },
    {
      key: 'sfx',
      label: 'Efeitos Sonoros (SFX)',
      subtitle: 'Golpes, alertas e sons pontuais',
      icon: <Sparkles className="w-3.5 h-3.5 vtt-accent" />,
    },
  ];

  return (
    <div ref={rootRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => {
          if (blockedByAutoplay) {
            void onUnlockAudio();
          }
          setOpen((v) => !v);
        }}
        title="Ajustar volume da trilha e efeitos (apenas para você)"
        className={`h-8 px-2.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
          blockedByAutoplay
            ? 'vtt-btn-primary animate-pulse border-transparent'
            : open
              ? 'border-[var(--vtt-accent)] bg-[var(--vtt-accent)]/15'
              : 'vtt-border vtt-surface hover:bg-black/10'
        }`}
      >
        {localMuted || localVolumes.master === 0 ? (
          <VolumeX className="w-3.5 h-3.5 text-rose-400 shrink-0" />
        ) : (
          <Volume2
            className={`w-3.5 h-3.5 shrink-0 ${
              hasActiveAudio ? 'vtt-accent' : 'vtt-muted'
            }`}
          />
        )}
        {!compact && (
          <span className="hidden sm:inline tabular-nums">
            {blockedByAutoplay
              ? 'Ativar Som'
              : localMuted
                ? 'Mudo'
                : `${masterPct}%`}
          </span>
        )}
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-72 sm:w-80 rounded-lg border vtt-border vtt-surface shadow-2xl p-3.5 z-[80] space-y-3"
          role="dialog"
          aria-label="Controle de Volume Local"
        >
          <div className="flex items-center justify-between gap-2 border-b vtt-border pb-2">
            <div className="flex items-center gap-2 min-w-0">
              <SlidersHorizontal className="w-4 h-4 vtt-accent shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold leading-tight">
                  Seu Volume da Mesa
                </p>
                <p className="text-[10px] vtt-muted truncate">
                  Ajuste só para você · não altera o áudio dos outros
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onToggleMute}
              title={localMuted ? 'Desmutar áudio da mesa' : 'Silenciar áudio da mesa'}
              className={`px-2 py-1 rounded border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 whitespace-nowrap ${
                localMuted
                  ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                  : 'vtt-border hover:bg-black/10'
              }`}
            >
              {localMuted ? (
                <>
                  <VolumeX className="w-3 h-3" /> Mudo
                </>
              ) : (
                <>
                  <Volume2 className="w-3 h-3" /> Ativo
                </>
              )}
            </button>
          </div>

          {blockedByAutoplay && (
            <button
              type="button"
              onClick={() => void onUnlockAudio()}
              className="w-full py-1.5 px-3 rounded vtt-btn-primary text-xs font-semibold"
            >
              Clique para liberar o áudio no navegador
            </button>
          )}

          <div className={`space-y-3 ${localMuted ? 'opacity-50' : ''}`}>
            {sliders.map((item) => {
              const val = localVolumes[item.key];
              const pct = Math.round(val * 100);
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-medium truncate">
                      {item.icon}
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="text-[11px] font-mono tabular-nums vtt-muted shrink-0">
                      {pct}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1.5}
                    step={0.05}
                    value={val}
                    aria-label={item.label}
                    onChange={(e) =>
                      onChangeVolume(item.key, Number(e.target.value))
                    }
                    className="w-full accent-[var(--vtt-accent)] cursor-pointer"
                  />
                  {item.subtitle && (
                    <p className="text-[10px] vtt-muted truncate">
                      {item.subtitle}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t vtt-border flex items-center justify-between gap-2">
            <span className="text-[10px] vtt-muted">
              100% = volume original do Mestre
            </span>
            {isCustom && (
              <button
                type="button"
                onClick={onResetVolumes}
                className="text-[11px] font-medium vtt-accent hover:underline inline-flex items-center gap-1 shrink-0 whitespace-nowrap"
              >
                <RotateCcw className="w-3 h-3" />
                Restaurar 100%
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
