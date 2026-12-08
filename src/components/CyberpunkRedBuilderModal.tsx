import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Cpu,
  Dices,
  Edit3,
  Globe,
  Plus,
  Sparkles,
  Trash2,
  TrendingUp,
  User,
  Wand2,
  X,
} from 'lucide-react';
import type { SheetBlock } from '../types/vtt';
import {
  applyCpRedBuildToBlocks,
  CPRED_LIFEPATH_TABLES,
  CPRED_OFFICIAL_ROLES,
  getCpRedNextRoleRankIpCost,
  readCpRedBuildStateFromBlocks,
  type CpRedBuildState,
  type CpRedHomebrewDoc,
  type CpRedRoleRule,
} from '../lib/cyberpunkRedRules';

interface CyberpunkRedBuilderModalProps {
  open: boolean;
  onClose: () => void;
  blocks: SheetBlock[];
  roles: CpRedRoleRule[];
  homebrewDocs: CpRedHomebrewDoc[];
  canSaveCampaignHomebrew: boolean;
  currentUserUid: string;
  isGM: boolean;
  onApplyBlocks: (nextBlocks: SheetBlock[], feedbackMsg: string) => void;
  onSaveHomebrew: (params: {
    id?: string;
    name: string;
    scope: 'personal' | 'campaign';
    payload: CpRedRoleRule;
  }) => Promise<CpRedHomebrewDoc | null>;
  onDeleteHomebrew: (doc: CpRedHomebrewDoc) => Promise<void>;
}

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export function CyberpunkRedBuilderModal({
  open,
  onClose,
  blocks,
  roles,
  homebrewDocs,
  canSaveCampaignHomebrew,
  currentUserUid,
  isGM,
  onApplyBlocks,
  onSaveHomebrew,
  onDeleteHomebrew,
}: CyberpunkRedBuilderModalProps) {
  const [mainTab, setMainTab] = useState<'build' | 'homebrew'>('build');
  const [build, setBuild] = useState<CpRedBuildState>(() => readCpRedBuildStateFromBlocks(blocks, roles));
  const [spendIpOnRankUp, setSpendIpOnRankUp] = useState(false);

  // Homebrew Role Editor state
  const [hbEditingId, setHbEditingId] = useState<string | null>(null);
  const [hbScope, setHbScope] = useState<'personal' | 'campaign'>('personal');
  const [hbSaving, setHbSaving] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleAbility, setRoleAbility] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [roleCoreFeat, setRoleCoreFeat] = useState('');
  const [roleBonusSkillsText, setRoleBonusSkillsText] = useState('');
  const [roleRankSummaries, setRoleRankSummaries] = useState<Record<string, string>>({
    '1': '',
    '4': '',
    '7': '',
    '10': '',
  });
  const [showAllRanks, setShowAllRanks] = useState(false);

  useEffect(() => {
    if (!open) return;
    setBuild(readCpRedBuildStateFromBlocks(blocks, roles));
    setSpendIpOnRankUp(false);
  }, [open, blocks, roles]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === build.roleId),
    [roles, build.roleId]
  );

  const currentSheetIp = useMemo(() => {
    const ipBlock = blocks.find((b) => b.label.toLowerCase().includes('improvement points'));
    return Number(ipBlock?.value || 0);
  }, [blocks]);

  const nextRankCost = useMemo(() => getCpRedNextRoleRankIpCost(build.roleRank), [build.roleRank]);

  if (!open) return null;

  const handleGenerateLifepath = () => {
    const culture = pick(CPRED_LIFEPATH_TABLES.culturalOrigins);
    const nativeLang = pick(culture.languages);
    const prompts = selectedRole?.roleLifepathPrompts || [];
    const text = [
      `Origem Cultural: ${culture.name} (Idioma Nativo: ${nativeLang})`,
      `Personalidade: ${pick(CPRED_LIFEPATH_TABLES.personality)}`,
      `Estilo de Roupa: ${pick(CPRED_LIFEPATH_TABLES.clothingStyle)} · Cabelo: ${pick(CPRED_LIFEPATH_TABLES.hairstyle)} · Marca: ${pick(CPRED_LIFEPATH_TABLES.affectation)}`,
      `O que mais valoriza: ${pick(CPRED_LIFEPATH_TABLES.whatDoYouValueMost)}`,
      `Visão sobre as pessoas: ${pick(CPRED_LIFEPATH_TABLES.feelingsAboutPeople)}`,
      `Pessoa Mais Valiosa: ${pick(CPRED_LIFEPATH_TABLES.mostValuedPerson)} · Posse Mais Valiosa: ${pick(CPRED_LIFEPATH_TABLES.mostValuedPossession)}`,
      `Família: ${pick(CPRED_LIFEPATH_TABLES.familyBackground)}`,
      `Infância: ${pick(CPRED_LIFEPATH_TABLES.childhoodEnvironment)}`,
      `Crise Familiar: ${pick(CPRED_LIFEPATH_TABLES.familyCrisis)}`,
      `Objetivo de Vida: ${pick(CPRED_LIFEPATH_TABLES.lifeGoals)}`,
      prompts.length > 0 ? `\nLifepath de ${selectedRole?.name}:\n- ${prompts.join('\n- ')}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    setBuild((prev) => ({
      ...prev,
      culturalOrigin: culture.name,
      nativeLanguage: nativeLang,
      lifepathText: text,
    }));
  };

  const handleApplyBuild = () => {
    const nextBlocks = applyCpRedBuildToBlocks(blocks, build, roles, {
      spendIpForRankUp: spendIpOnRankUp,
    });
    onApplyBlocks(
      nextBlocks,
      `Edgerunner atualizado: ${selectedRole?.name || 'Role'} · ${selectedRole?.roleAbility || ''} Rank ${build.roleRank}`
    );
    onClose();
  };

  const resetHbForm = () => {
    setHbEditingId(null);
    setRoleName('');
    setRoleAbility('');
    setRoleDesc('');
    setRoleCoreFeat('');
    setRoleBonusSkillsText('');
    setRoleRankSummaries({ '1': '', '4': '', '7': '', '10': '' });
  };

  const cloneRole = (r: CpRedRoleRule, editId?: string) => {
    setHbEditingId(editId || null);
    setRoleName(editId ? r.name : `${r.name} (Homebrew)`);
    setRoleAbility(r.roleAbility);
    setRoleDesc(r.description);
    setRoleCoreFeat(r.coreFeature);
    setRoleBonusSkillsText((r.rankBonusSkills || []).join(', '));
    const map: Record<string, string> = {};
    for (let i = 1; i <= 10; i++) {
      if (r.rankSummaries[i]) map[String(i)] = r.rankSummaries[i];
    }
    setRoleRankSummaries(map);
  };

  const handleSaveRoleHomebrew = async (andUse: boolean) => {
    setHbSaving(true);
    try {
      const name = roleName.trim() || 'Role Homebrew';
      const rankSummaries: Record<number, string> = {};
      for (let i = 1; i <= 10; i++) {
        const txt = (roleRankSummaries[String(i)] || '').trim();
        if (txt) rankSummaries[i] = txt;
      }
      const payload: CpRedRoleRule = {
        id: hbEditingId || `cpred_role_${Date.now().toString(36)}`,
        name,
        roleAbility: roleAbility.trim() || 'Custom Ability',
        startingRank: 4,
        description: roleDesc.trim(),
        coreFeature: roleCoreFeat.trim(),
        rankBonusSkills: roleBonusSkillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        rankSummaries,
        roleLifepathPrompts: [],
      };
      const saved = await onSaveHomebrew({
        id: hbEditingId || undefined,
        name,
        scope: canSaveCampaignHomebrew ? hbScope : 'personal',
        payload,
      });
      if (saved && andUse) {
        setBuild((prev) => ({ ...prev, roleId: saved.id }));
        setMainTab('build');
      }
      resetHbForm();
    } finally {
      setHbSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/75 p-3 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl border border-red-500/35 bg-[#121014] text-stone-100 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#191318] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/40 bg-red-500/15 text-red-400">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-base font-bold tracking-wide text-red-100">
                Cyberpunk RED · Roles, Rank-Up (IP), Lifepath & Homebrew
              </h2>
              <p className="text-[11px] text-stone-400">
                10 Roles Oficiais (Rank 1–10) · Custo de IP Automático · Gerador de Lifepath + Homebrew
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-white/10 bg-black/40 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMainTab('build')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  mainTab === 'build' ? 'bg-red-600 text-white shadow' : 'text-stone-400 hover:text-white'
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" /> Edgerunner
              </button>
              <button
                type="button"
                onClick={() => setMainTab('homebrew')}
                className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 font-medium transition ${
                  mainTab === 'homebrew' ? 'bg-red-600 text-white shadow' : 'text-stone-400 hover:text-white'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" /> Roles Homebrew ({homebrewDocs.length})
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-stone-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {mainTab === 'build' ? (
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {/* Top Bar: Role, Rank & IP */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-[11px] font-semibold uppercase text-red-400">
                  Role ({roles.length})
                </label>
                <select
                  value={build.roleId}
                  onChange={(e) => setBuild((prev) => ({ ...prev, roleId: e.target.value }))}
                  className="w-full rounded-lg border border-white/15 bg-black/60 px-3 py-2 text-sm text-white"
                >
                  <optgroup label="Oficiais — Cyberpunk RED">
                    {roles
                      .filter((r) => !r.isHomebrew)
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name} ({r.roleAbility})
                        </option>
                      ))}
                  </optgroup>
                  {roles.some((r) => r.isHomebrew) && (
                    <optgroup label="Homebrew">
                      {roles
                        .filter((r) => r.isHomebrew)
                        .map((r) => (
                          <option key={r.id} value={r.id}>
                            ★ {r.name} ({r.roleAbility})
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-red-400">
                  Role Ability Rank (1–10)
                </label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={build.roleRank}
                  onChange={(e) =>
                    setBuild((prev) => ({
                      ...prev,
                      roleRank: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-full rounded-lg border border-red-500/40 bg-black/50 px-3 py-2 text-sm font-bold text-red-200"
                />
                <div className="mt-1 text-[10px] text-stone-400">
                  {nextRankCost > 0 ? `Próx. Rank: ${nextRankCost} IP` : 'Rank Máximo (10)'}
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">IP Atual na Ficha:</span>
                  <strong className="text-amber-300">{currentSheetIp} IP</strong>
                </div>
                <label className="mt-1.5 flex cursor-pointer items-center gap-1.5 text-[11px] text-stone-300">
                  <input
                    type="checkbox"
                    checked={spendIpOnRankUp}
                    onChange={(e) => setSpendIpOnRankUp(e.target.checked)}
                    className="accent-red-500"
                  />
                  Descontar IP ao subir Rank
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Role Ability & Rank Progression */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                {selectedRole && (
                  <>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-red-200">
                        {selectedRole.name} · {selectedRole.roleAbility} (Rank {build.roleRank})
                      </h3>
                      <span className="rounded bg-red-500/20 px-2 py-0.5 text-[10px] font-bold text-red-300">
                        1d10! + {build.roleRank}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-stone-300">{selectedRole.description}</p>
                    <div className="rounded-lg border border-red-500/25 bg-black/40 p-3 text-xs text-stone-200">
                      <div className="mb-1 text-[10px] font-bold uppercase text-red-400">Habilidade Principal</div>
                      {selectedRole.coreFeature}
                    </div>

                    {selectedRole.rankBonusSkills && selectedRole.rankBonusSkills.length > 0 && (
                      <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                        <strong>Bônus Automático (+{build.roleRank}):</strong>{' '}
                        {selectedRole.rankBonusSkills.join(', ')}
                      </div>
                    )}

                    <div className="rounded-lg border border-white/10 bg-black/30 p-3">
                      <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                        <TrendingUp className="h-3.5 w-3.5" /> Progressão de Rank (1–10)
                      </div>
                      <div className="max-h-48 space-y-1 overflow-y-auto pr-1 text-[11px]">
                        {Array.from({ length: 10 }, (_, idx) => idx + 1).map((rk) => {
                          const txt = selectedRole.rankSummaries[rk];
                          if (!txt) return null;
                          const isCurrent = rk === build.roleRank;
                          const isUnlocked = rk <= build.roleRank;
                          return (
                            <div
                              key={rk}
                              className={`rounded px-2 py-1 ${
                                isCurrent
                                  ? 'border border-red-400/50 bg-red-500/20 text-white'
                                  : isUnlocked
                                  ? 'bg-white/[0.04] text-stone-300'
                                  : 'text-stone-500'
                              }`}
                            >
                              <span className="font-bold">Rank {rk}:</span> {txt}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Lifepath Generator */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-red-400">
                    Lifepath & Origem Cultural (Night City)
                  </h3>
                  <button
                    type="button"
                    onClick={handleGenerateLifepath}
                    className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                  >
                    <Dices className="h-3.5 w-3.5" /> Rolar Lifepath Completo
                  </button>
                </div>

                {build.culturalOrigin && (
                  <div className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-200">
                    Cultura: <strong>{build.culturalOrigin}</strong> · Idioma Nativo:{' '}
                    <strong>{build.nativeLanguage}</strong>
                  </div>
                )}

                <textarea
                  rows={10}
                  value={build.lifepathText || ''}
                  onChange={(e) => setBuild((prev) => ({ ...prev, lifepathText: e.target.value }))}
                  placeholder='Clique em "Rolar Lifepath Completo" para gerar automaticamente nas 13 tabelas oficiais de Cyberpunk RED (ou deixe vazio para manter suas anotações atuais)...'
                  className="w-full rounded-lg border border-white/15 bg-black/50 p-3 text-xs text-stone-200"
                />

                <div className="rounded-lg border border-white/10 bg-black/30 p-2.5 text-[11px] text-stone-400">
                  <strong>Regras Rápidas RED:</strong> 1d10 explode no 10 (+1d10) e subtrai no 1 (-1d10). Dano com
                  2+ seis = +5 HP direto + Lesão Crítica. Multiclasse libera após atingir Rank 4 (novo Role começa no
                  Rank 1 por 60 IP).
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* TAB 2: HOMEBREW ROLES STUDIO */
          <div className="flex-1 overflow-y-auto p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold uppercase tracking-wider text-red-300">
                Criador de Roles Homebrew (Cyberpunk RED)
              </div>
              {canSaveCampaignHomebrew && (
                <div className="flex items-center gap-1.5 text-xs">
                  <span className="text-stone-400">Salvar em:</span>
                  <button
                    type="button"
                    onClick={() => setHbScope('personal')}
                    className={`flex items-center gap-1 rounded border px-2.5 py-1 ${
                      hbScope === 'personal' ? 'border-red-400 bg-red-500/20 text-white' : 'border-white/10 text-stone-400'
                    }`}
                  >
                    <User className="h-3 w-3" /> Pessoal
                  </button>
                  <button
                    type="button"
                    onClick={() => setHbScope('campaign')}
                    className={`flex items-center gap-1 rounded border px-2.5 py-1 ${
                      hbScope === 'campaign' ? 'border-emerald-400 bg-emerald-500/20 text-white' : 'border-white/10 text-stone-400'
                    }`}
                  >
                    <Globe className="h-3 w-3" /> Campanha
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Saved List + Clone */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-stone-300">Salvos ({homebrewDocs.length})</span>
                  <button
                    type="button"
                    onClick={resetHbForm}
                    className="flex items-center gap-1 rounded border border-white/15 px-2 py-0.5 text-[11px] text-red-300"
                  >
                    <Plus className="h-3 w-3" /> Novo
                  </button>
                </div>

                <select
                  defaultValue=""
                  onChange={(e) => {
                    const found = CPRED_OFFICIAL_ROLES.find((r) => r.id === e.target.value);
                    if (found) cloneRole(found);
                    e.target.value = '';
                  }}
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-2.5 py-1.5 text-xs text-stone-200"
                >
                  <option value="">Clonar Role oficial como base...</option>
                  {CPRED_OFFICIAL_ROLES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.roleAbility})
                    </option>
                  ))}
                </select>

                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {homebrewDocs.map((doc) => {
                    const canDelete = doc.creatorUid === currentUserUid || isGM;
                    return (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between rounded-lg border border-white/10 bg-black/40 px-2.5 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-red-100">{doc.name}</div>
                          <div className="text-[10px] text-stone-400">
                            {doc.scope === 'campaign' ? 'Campanha' : 'Pessoal'} · {doc.creatorName}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              try {
                                cloneRole(JSON.parse(doc.payloadJson), doc.id);
                              } catch {
                                // Ignore
                              }
                            }}
                            className="rounded p-1 text-stone-400 hover:bg-white/10 hover:text-red-300"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => onDeleteHomebrew(doc)}
                              className="rounded p-1 text-stone-400 hover:bg-red-500/20 hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Editor */}
              <div className="space-y-3 rounded-xl border border-white/10 bg-white/[0.02] p-4 lg:col-span-2">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-stone-400">Nome do Role</label>
                    <input
                      value={roleName}
                      onChange={(e) => setRoleName(e.target.value)}
                      placeholder="Ex: Drone Operator, Cyber-Smuggler..."
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-stone-400">Nome da Role Ability</label>
                    <input
                      value={roleAbility}
                      onChange={(e) => setRoleAbility(e.target.value)}
                      placeholder="Ex: Swarm Control"
                      className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-sm text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-stone-400">Descrição & Habilidade Principal</label>
                  <textarea
                    rows={2}
                    value={roleDesc}
                    onChange={(e) => setRoleDesc(e.target.value)}
                    placeholder="Resumo do arquétipo em Night City..."
                    className="mb-2 w-full rounded-lg border border-white/15 bg-black/50 p-2 text-xs text-white"
                  />
                  <textarea
                    rows={2}
                    value={roleCoreFeat}
                    onChange={(e) => setRoleCoreFeat(e.target.value)}
                    placeholder="Mecânica da Role Ability..."
                    className="w-full rounded-lg border border-white/15 bg-black/50 p-2 text-xs text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-stone-400">
                    Perícias com Bônus Automático +Rank (opcional, separadas por vírgula)
                  </label>
                  <input
                    value={roleBonusSkillsText}
                    onChange={(e) => setRoleBonusSkillsText(e.target.value)}
                    placeholder="Ex: Drive Land Vehicle, Pilot Air Vehicle (x2)"
                    className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 text-xs text-white"
                  />
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px] text-stone-400">
                    <span>Progressão por Rank (1–10)</span>
                    <button
                      type="button"
                      onClick={() => setShowAllRanks((v) => !v)}
                      className="text-red-300 underline"
                    >
                      {showAllRanks ? 'Mostrar marcos principais' : 'Editar todos 1–10'}
                    </button>
                  </div>
                  <div className="grid max-h-40 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                    {(showAllRanks ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [1, 4, 7, 10]).map((rk) => (
                      <div key={rk} className="flex items-center gap-1.5">
                        <span className="w-12 text-right text-[10px] font-bold text-red-300">Rank {rk}</span>
                        <input
                          value={roleRankSummaries[String(rk)] || ''}
                          onChange={(e) =>
                            setRoleRankSummaries((prev) => ({ ...prev, [String(rk)]: e.target.value }))
                          }
                          placeholder={`Efeito no Rank ${rk}`}
                          className="flex-1 rounded border border-white/10 bg-black/50 px-2 py-1 text-xs text-white"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={hbSaving}
                    onClick={() => handleSaveRoleHomebrew(false)}
                    className="rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-stone-200 hover:bg-white/10"
                  >
                    {hbEditingId ? 'Atualizar Role' : 'Salvar Role'}
                  </button>
                  <button
                    type="button"
                    disabled={hbSaving}
                    onClick={() => handleSaveRoleHomebrew(true)}
                    className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500"
                  >
                    <Check className="h-3.5 w-3.5" /> Salvar e Usar
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        {mainTab === 'build' && (
          <div className="flex items-center justify-end gap-2 border-t border-white/10 bg-[#191318] px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/15 px-4 py-2 text-xs text-stone-300 hover:bg-white/5"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApplyBuild}
              className="flex items-center gap-1.5 rounded-lg bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-500"
            >
              <Check className="h-4 w-4" /> Aplicar na Ficha
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
