import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Dices,
  Download,
  Eye,
  EyeOff,
  FileText,
  FileUp,
  Globe,
  GripVertical,
  Hand,
  Layers,
  Loader2,
  Lock,
  Maximize2,
  Minus,
  Monitor,
  Plus,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  CampaignMember,
  CharacterSheet,
  CustomSheetTemplate,
  SheetBlock,
  SheetBlockType,
  SheetBlockVttRole,
  SheetCalloutTone,
  SheetVisibility,
} from '../types/vtt';
import {
  resolveMediaUrl,
  uploadMediaFile,
  type CampaignUploadContext,
} from '../lib/mediaStore';
import { parseSheetPdfInBrowser } from '../lib/clientPdfParser';
import { buildAutoItemFormula, previewFormulaBonus } from '../lib/diceEngine';
import {
  analyzeSheetSystem,
  extractSheetVttStats,
  getSheetDefaultCritSettings,
  getSystemFieldSuggestions,
  recalculateDerivedBars,
  tokenizeTextWithInlineDice,
} from '../lib/sheetIntelligence';
import {
  buildSheetBlocksFromTemplate,
  decodeTemplateImport,
  deleteLocalCustomTemplate,
  encodeTemplateShareCode,
  loadLocalCustomTemplates,
  saveLocalCustomTemplate,
} from '../lib/customSheetTemplates';
import {
  deletePersonalCharacter,
  loadPersonalCharacters,
  savePersonalCharacter,
} from '../lib/personalCharactersStore';
import { exportCharacterSheetToPdf } from '../lib/sheetPdfExporter';
import { FormulaAutocompleteInput } from './FormulaAutocompleteInput';
import { FormulaHelperPopover } from './FormulaHelperPopover';

export interface CreateSheetPayload {
  ownerUid?: string;
  ownerName?: string;
  visibility?: SheetVisibility;
  name: string;
  subtitle?: string;
  bio?: string;
  systemName?: string;
  mode?: 'modular' | 'pdf';
  avatarUrl?: string;
  avatarMediaId?: string;
  pdfUrl?: string;
  pdfMediaId?: string;
  pdfFileName?: string;
  blocks?: SheetBlock[];
}

interface CharacterSheetPanelProps {
  uploadContext: CampaignUploadContext;
  sheets: CharacterSheet[];
  campaignSystem?: string;
  canDragToCanvas?: boolean;
  isGM?: boolean;
  campaignMembers?: CampaignMember[];
  isOutOfSessionVault?: boolean;
  campaignTemplates?: CustomSheetTemplate[];
  currentUserUid?: string;
  currentUserName?: string;
  canManageCampaignTemplates?: boolean;
  onSaveCampaignTemplate?: (
    template: Omit<
      CustomSheetTemplate,
      'id' | 'campaignId' | 'gmUid' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<string>;
  onDeleteCampaignTemplate?: (templateId: string) => Promise<void>;
  onProjectToTv?: (sheet: CharacterSheet) => void;
  onCreateSheet: (payload: CreateSheetPayload) => Promise<string>;
  onUpdateSheet: (sheet: CharacterSheet) => Promise<void>;
  onDeleteSheet: (sheetId: string) => Promise<void>;
  onRollFromSheet: (params: {
    sheetName: string;
    label: string;
    formula: string;
    blocks: SheetBlock[];
    critMin?: number;
    critMultiplier?: number;
    fumbleMax?: number;
  }) => Promise<void>;
  onNotify: (msg: string) => void;
}

export type SystemDicePresetId =
  | '1d20'
  | 'pool_d20'
  | '1d100'
  | '2d6'
  | 'pool_d10'
  | 'pool_d6';

export const SYSTEM_DICE_PRESETS: Array<{
  id: SystemDicePresetId;
  label: string;
  shortDesc: string;
}> = [
  { id: '1d20', label: '1d20 + Atributo', shortDesc: 'D20 clássico (D&D, Tormenta, Pathfinder)' },
  { id: 'pool_d20', label: 'Pool d20 (Maior)', shortDesc: 'Rola {Atributo}d20 e pega o maior (Ordem)' },
  { id: '1d100', label: 'd100 <= Atributo', shortDesc: 'Percentual (Call of Cthulhu, Delta Green)' },
  { id: '2d6', label: '2d6 + Atributo', shortDesc: 'Narrativo (PbtA, Apocalypse World)' },
  { id: 'pool_d10', label: 'Pool d10 (Sucessos)', shortDesc: 'Conta dados >= 6 (Storyteller / Vampiro)' },
  { id: 'pool_d6', label: 'Pool d6 + Bônus', shortDesc: 'Rola {Atributo}d6 somados' },
];

export const ITEM_DICE_OPTIONS: Array<{ id: string; label: string }> = [
  { id: '1d20', label: '1d20 + Atributo' },
  { id: 'pool_d20', label: '{Atributo}d20 (Maior)' },
  { id: '1d100', label: '1d100 <= Atributo' },
  { id: '2d6', label: '2d6 + Atributo' },
  { id: 'pool_d10', label: '{Atributo}d10 (Sucessos >=6)' },
  { id: 'pool_d6', label: '{Atributo}d6 + Bônus' },
  { id: '1d12', label: '1d12 + Atributo' },
  { id: '1d10', label: '1d10 + Atributo' },
  { id: '1d8', label: '1d8 + Atributo' },
  { id: '1d6', label: '1d6 + Atributo' },
  { id: '1d4', label: '1d4 + Atributo' },
];

function buildStarterBlocksForPreset(
  preset: SystemDicePresetId,
  customAttrsCsv: string
): SheetBlock[] {
  const ts = Date.now().toString(36);
  const rawNames = customAttrsCsv
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const attrNames =
    rawNames.length > 0
      ? rawNames
      : preset === '1d100'
        ? ['Força', 'Destreza', 'Inteligência', 'Poder', 'Investigação']
        : ['Força', 'Agilidade', 'Intelecto', 'Vigor', 'Presença'];

  const defaultVal = preset === '1d100' ? 50 : 2;

  const bars: SheetBlock[] = [
    {
      id: `blk_${ts}_hp`,
      type: 'bar',
      section: 'Recursos',
      label: 'Vida',
      current: 15,
      max: 15,
      barColor: '#8f2d2d',
    },
    {
      id: `blk_${ts}_energy`,
      type: 'bar',
      section: 'Recursos',
      label: 'Energia / Sanidade',
      current: 10,
      max: 10,
      barColor: '#37546e',
    },
  ];

  const attrs: SheetBlock[] = attrNames.map((name, idx) => ({
    id: `blk_${ts}_attr_${idx}`,
    type: 'attribute',
    section: 'Atributos',
    label: name,
    value: defaultVal,
    diceType: preset,
    formula: buildAutoItemFormula({
      diceType: preset,
      linkedAttribute: name,
    }),
  }));

  const firstAttr = attrNames[0] || 'Força';
  const starterItem: SheetBlock = {
    id: `blk_${ts}_item_0`,
    type: 'item',
    section: 'Itens & Habilidades',
    label: 'Arma / Habilidade Principal',
    linkedAttribute: firstAttr,
    secondaryAttribute: '',
    diceType: preset,
    bonus: 0,
    formula: buildAutoItemFormula({
      diceType: preset,
      linkedAttribute: firstAttr,
      bonus: 0,
    }),
    damageLabel: 'Dano',
    damageFormula: preset === '1d100' ? '1d8' : `1d8 + {${firstAttr}}`,
    text: 'Rola automaticamente usando o atributo escolhido.',
  };

  return [...bars, ...attrs, starterItem];
}

export function CharacterSheetPanel({
  uploadContext,
  sheets,
  campaignSystem,
  canDragToCanvas = false,
  isGM = false,
  campaignMembers = [],
  isOutOfSessionVault = false,
  campaignTemplates = [],
  currentUserUid = '',
  currentUserName = 'Mestre',
  canManageCampaignTemplates = false,
  onSaveCampaignTemplate,
  onDeleteCampaignTemplate,
  onProjectToTv,
  onCreateSheet,
  onUpdateSheet,
  onDeleteSheet,
  onRollFromSheet,
  onNotify,
}: CharacterSheetPanelProps) {
  const [selectedId, setSelectedId] = useState<string>(sheets[0]?.id || '');
  const [showNewDrawer, setShowNewDrawer] = useState(false);
  const [newCreationTab, setNewCreationTab] = useState<
    'scratch' | 'personal' | 'templates' | 'pdf'
  >('scratch');
  const [scratchStructureMode, setScratchStructureMode] = useState<'empty' | 'guided'>('empty');
  const [scratchSectionsCsv, setScratchSectionsCsv] = useState(
    'Atributos, Combate, Inventário, História'
  );
  const [newInitialVisibility, setNewInitialVisibility] = useState<SheetVisibility>('private');
  const [newAssignedPlayerUid, setNewAssignedPlayerUid] = useState<string>('');
  const [showA4Modal, setShowA4Modal] = useState(false);
  const [showBioEditor, setShowBioEditor] = useState(false);

  // Interactive Custom Section Tabs & Category Management
  const [activeSectionTab, setActiveSectionTab] = useState<string>('all');
  const [showNewSectionInput, setShowNewSectionInput] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');
  const [renamingSectionName, setRenamingSectionName] = useState<string | null>(null);
  const [renameSectionValue, setRenameSectionValue] = useState('');
  const [newChecklistLabelByBlock, setNewChecklistLabelByBlock] = useState<
    Record<string, string>
  >({});

  // Out-of-Session Personal Character Vault state
  const [personalCharacters, setPersonalCharacters] = useState<CharacterSheet[]>(() =>
    loadPersonalCharacters(currentUserUid)
  );

  // Progressive disclosure: collapsible sub-sections & quick section visibility toggles
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [hiddenSections, setHiddenSections] = useState<Record<string, boolean>>({});
  const [showSectionFilterBar, setShowSectionFilterBar] = useState(false);
  const [showQuickTools, setShowQuickTools] = useState(false);
  const [showAddBlockMenu, setShowAddBlockMenu] = useState(false);
  const [addBlockTargetSection, setAddBlockTargetSection] = useState<string>('');

  // Shareable Custom System / Sheet Templates state
  const [localTemplates, setLocalTemplates] = useState<CustomSheetTemplate[]>(() =>
    loadLocalCustomTemplates()
  );
  const [showSaveTemplateBox, setShowSaveTemplateBox] = useState(false);
  const [tplName, setTplName] = useState('');
  const [tplSystem, setTplSystem] = useState('');
  const [tplDescription, setTplDescription] = useState('');
  const [tplShareWithCampaign, setTplShareWithCampaign] = useState(true);
  const [savingTemplate, setSavingTemplate] = useState(false);
  const [showImportTemplateBox, setShowImportTemplateBox] = useState(false);
  const [importTemplateText, setImportTemplateText] = useState('');
  const [importShareWithCampaign, setImportShareWithCampaign] = useState(true);
  const [copiedTemplateId, setCopiedTemplateId] = useState<string | null>(null);
  const [creatingFromTemplateId, setCreatingFromTemplateId] = useState<string | null>(null);

  // Blank / Custom System sheet creator form
  const [newName, setNewName] = useState('');
  const [newSystem, setNewSystem] = useState('');
  const [newSystemPreset, setNewSystemPreset] = useState<SystemDicePresetId>('1d20');
  const [newAttrsCsv, setNewAttrsCsv] = useState('Força, Agilidade, Intelecto, Vigor, Presença');

  // Quick add attribute / item states inside active sheet
  const [quickAttrName, setQuickAttrName] = useState('');
  const [quickAttrVal, setQuickAttrVal] = useState<number>(2);
  const [showItemCreator, setShowItemCreator] = useState(false);
  const [itemName, setItemName] = useState('');
  const [itemAttr1, setItemAttr1] = useState('');
  const [itemAttr2, setItemAttr2] = useState('');
  const [itemDice, setItemDice] = useState<string>('1d20');
  const [itemBonus, setItemBonus] = useState<number>(0);
  const [itemCritMin, setItemCritMin] = useState<number>(20);
  const [itemCritMult, setItemCritMult] = useState<number>(2);
  const [itemDamage, setItemDamage] = useState('');
  const [itemNotes, setItemNotes] = useState('');
  const [expandedItemConfigId, setExpandedItemConfigId] = useState<string | null>(null);

  // PDF import state
  const [importingPdf, setImportingPdf] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [pdfResolvedUrl, setPdfResolvedUrl] = useState('');
  const [avatarResolvedUrl, setAvatarResolvedUrl] = useState('');
  const [optimisticById, setOptimisticById] = useState<Record<string, CharacterSheet>>({});
  const lastLocalEditAtRef = useRef<number>(0);

  const baseSheet = sheets.find((s) => s.id === selectedId) || sheets[0] || null;
  const activeSheet = baseSheet ? optimisticById[baseSheet.id] || baseSheet : null;

  useEffect(() => {
    // Sync incoming remote updates for sheets not edited locally in the last 900ms
    if (Date.now() - lastLocalEditAtRef.current < 900) return;
    setOptimisticById((prev) => {
      if (Object.keys(prev).length === 0) return prev;
      return {};
    });
  }, [sheets]);

  // All rollable attributes on the active sheet (available to link to items!)
  const sheetAttributes = useMemo(() => {
    if (!activeSheet) return [];
    return activeSheet.blocks.filter((b) => b.type === 'attribute');
  }, [activeSheet]);

  useEffect(() => {
    if (!activeSheet && sheets.length > 0) {
      setSelectedId(sheets[0].id);
    }
  }, [sheets, activeSheet]);

  useEffect(() => {
    if (sheetAttributes.length > 0 && !itemAttr1) {
      setItemAttr1(sheetAttributes[0].label);
      const inferredDice = sheetAttributes[0].diceType || '1d20';
      setItemDice(inferredDice);
    }
  }, [sheetAttributes, itemAttr1]);

  useEffect(() => {
    let alive = true;
    if (!activeSheet || (!activeSheet.pdfMediaId && !activeSheet.pdfUrl)) {
      setPdfResolvedUrl('');
      return;
    }
    void resolveMediaUrl(
      activeSheet.pdfMediaId,
      activeSheet.pdfUrl,
      uploadContext.campaignId
    ).then((url) => {
      if (alive) setPdfResolvedUrl(url);
    });
    return () => {
      alive = false;
    };
  }, [activeSheet?.id, activeSheet?.pdfMediaId, activeSheet?.pdfUrl, uploadContext.campaignId]);

  useEffect(() => {
    let alive = true;
    if (!activeSheet || (!activeSheet.avatarMediaId && !activeSheet.avatarUrl)) {
      setAvatarResolvedUrl('');
      return;
    }
    void resolveMediaUrl(
      activeSheet.avatarMediaId,
      activeSheet.avatarUrl,
      uploadContext.campaignId
    ).then((url) => {
      if (alive) setAvatarResolvedUrl(url);
    });
    return () => {
      alive = false;
    };
  }, [
    activeSheet?.id,
    activeSheet?.avatarMediaId,
    activeSheet?.avatarUrl,
    uploadContext.campaignId,
  ]);

  useEffect(() => {
    setPersonalCharacters(loadPersonalCharacters(currentUserUid));
  }, [currentUserUid, showNewDrawer]);

  const vttStats = useMemo(
    () => extractSheetVttStats(activeSheet, campaignSystem),
    [activeSheet, campaignSystem]
  );

  const groupedBlocks = useMemo(() => {
    if (!activeSheet) return [];
    const groups: Array<{ section: string; items: Array<{ block: SheetBlock; index: number }> }> = [];
    const map = new Map<string, Array<{ block: SheetBlock; index: number }>>();

    activeSheet.blocks.forEach((block, index) => {
      const defaultSec =
        block.type === 'item'
          ? 'Combate & Ações'
          : block.type === 'attribute'
            ? 'Atributos'
            : block.type === 'bar' || block.type === 'counter' || block.type === 'checklist'
              ? 'Recursos'
              : 'Notas & História';
      const sec = (block.section || defaultSec).trim() || defaultSec;
      let bucket = map.get(sec);
      if (!bucket) {
        bucket = [];
        map.set(sec, bucket);
        groups.push({ section: sec, items: bucket });
      }
      bucket.push({ block, index });
    });

    return groups;
  }, [activeSheet]);

  async function handleCreateBlank(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;

    let initialBlocks: SheetBlock[] = [];
    if (scratchStructureMode === 'empty') {
      // Criar do Zero (Quest Portal style): create clean custom category sections ready to edit
      const ts = Date.now().toString(36);
      const secList = scratchSectionsCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const sections = secList.length > 0 ? secList : ['Principal'];
      initialBlocks = [
        {
          id: `blk_${ts}_hp`,
          type: 'bar',
          section: sections[0],
          label: 'Vida (PV)',
          vttRole: 'hp',
          current: 15,
          max: 15,
          barColor: '#8f2d2d',
        },
        ...sections.map((secName, idx) => ({
          id: `blk_${ts}_sec_${idx}`,
          type: 'text' as const,
          section: secName,
          label: `Notas de ${secName}`,
          text:
            idx === 0
              ? 'Escreva livremente ou insira fórmulas clicáveis como [1d20 + 2] ou [Espada: 1d8 + 3]. Use "+ Adicionar Elemento" para criar atributos, modificadores dinâmicos, tabelas e caixas de seleção.'
              : '',
        })),
      ];
    } else {
      initialBlocks = buildStarterBlocksForPreset(newSystemPreset, newAttrsCsv);
    }

    const assignedMember =
      isGM && newAssignedPlayerUid
        ? campaignMembers.find((m) => m.uid === newAssignedPlayerUid)
        : undefined;

    const id = await onCreateSheet({
      ownerUid: assignedMember ? assignedMember.uid : currentUserUid || undefined,
      ownerName: assignedMember ? assignedMember.displayName : currentUserName || undefined,
      visibility: newInitialVisibility,
      name: newName.trim(),
      subtitle: newSystem.trim() || 'Ficha Customizada',
      systemName: newSystem.trim() || campaignSystem || 'Sistema Livre',
      mode: 'modular',
      blocks: initialBlocks,
    });
    setSelectedId(id);
    setActiveSectionTab('all');
    setNewName('');
    setNewSystem('');
    setShowNewDrawer(false);
    onNotify(
      scratchStructureMode === 'empty'
        ? 'Ficha criada do zero! Adicione abas, atributos e widgets livremente.'
        : 'Ficha personalizada criada com estrutura base.'
    );
  }

  async function handleImportPersonalCharacterToSession(char: CharacterSheet) {
    const clonedBlocks = char.blocks.map((b, i) => ({
      ...b,
      id: `blk_${Date.now().toString(36)}_${i}`,
    }));
    const id = await onCreateSheet({
      ownerUid: currentUserUid || undefined,
      ownerName: currentUserName || undefined,
      visibility: 'private',
      name: char.name,
      subtitle: char.subtitle,
      bio: char.bio || '',
      systemName: char.templateId || 'Sistema Livre',
      mode: char.mode || 'modular',
      avatarUrl: char.avatarUrl || '',
      avatarMediaId: char.avatarMediaId || '',
      pdfUrl: char.pdfUrl || '',
      pdfMediaId: char.pdfMediaId || '',
      pdfFileName: char.pdfFileName || '',
      blocks: clonedBlocks,
    });
    if (id) {
      setSelectedId(id);
      setShowNewDrawer(false);
      onNotify(`Personagem "${char.name}" importado para esta campanha!`);
    }
  }

  function handleSaveActiveToPersonalVault() {
    if (!activeSheet) return;
    const { list } = savePersonalCharacter(
      {
        name: activeSheet.name,
        subtitle: activeSheet.subtitle,
        bio: activeSheet.bio || '',
        templateId: activeSheet.templateId,
        mode: activeSheet.mode,
        avatarUrl: activeSheet.avatarUrl || '',
        avatarMediaId: activeSheet.avatarMediaId || '',
        pdfUrl: activeSheet.pdfUrl,
        pdfMediaId: activeSheet.pdfMediaId,
        pdfFileName: activeSheet.pdfFileName,
        blocks: activeSheet.blocks,
      },
      currentUserUid || 'local_player',
      currentUserName || 'Jogador'
    );
    setPersonalCharacters(list);
    onNotify(
      `Personagem "${activeSheet.name}" salvo em "Meus Personagens" (disponível fora de sessões)!`
    );
  }

  function handleClaimActiveSheet() {
    if (!activeSheet || !currentUserUid) return;
    patchSheet({
      ...activeSheet,
      ownerUid: currentUserUid,
      ownerName: currentUserName || 'Jogador',
      visibility: 'private',
    });
    onNotify(`Você reivindicou o personagem "${activeSheet.name}"!`);
  }

  function handleCreateNewSection(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSheet || !newSectionName.trim()) return;
    const sec = newSectionName.trim();
    const id = `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const starterBlock: SheetBlock = {
      id,
      type: 'text',
      section: sec,
      label: `Bloco em ${sec}`,
      text: '',
    };
    patchSheet({
      ...activeSheet,
      blocks: [...activeSheet.blocks, starterBlock],
    });
    setActiveSectionTab(sec);
    setNewSectionName('');
    setShowNewSectionInput(false);
    onNotify(`Aba "${sec}" adicionada à ficha.`);
  }

  function handleCommitRenameSection(oldSec: string) {
    if (!activeSheet) return;
    const nextSec = renameSectionValue.trim();
    setRenamingSectionName(null);
    if (!nextSec || nextSec === oldSec) return;
    const updatedBlocks = activeSheet.blocks.map((b) => {
      const curSec =
        (b.section || '').trim() ||
        (b.type === 'item'
          ? 'Combate & Ações'
          : b.type === 'attribute'
            ? 'Atributos'
            : b.type === 'bar' || b.type === 'counter' || b.type === 'checklist'
              ? 'Recursos'
              : 'Notas & História');
      if (curSec === oldSec) {
        return { ...b, section: nextSec };
      }
      return b;
    });
    patchSheet({ ...activeSheet, blocks: updatedBlocks });
    if (activeSectionTab === oldSec) {
      setActiveSectionTab(nextSec);
    }
    onNotify(`Seção renomeada para "${nextSec}".`);
  }

  async function handleDuplicateCurrent() {
    if (!activeSheet) return;
    const clonedBlocks = activeSheet.blocks.map((b, i) => ({
      ...b,
      id: `blk_${Date.now().toString(36)}_${i}`,
    }));
    const id = await onCreateSheet({
      name: `${activeSheet.name} (Cópia)`,
      subtitle: activeSheet.subtitle,
      bio: activeSheet.bio || '',
      systemName: activeSheet.templateId || 'Sistema Livre',
      mode: 'modular',
      blocks: clonedBlocks,
    });
    setSelectedId(id);
    setShowNewDrawer(false);
    onNotify('Ficha duplicada como modelo.');
  }

  function openSaveTemplateBox() {
    if (!activeSheet) return;
    setTplName((prev) => prev || `Modelo — ${activeSheet.templateId || activeSheet.name}`);
    setTplSystem((prev) => prev || activeSheet.templateId || campaignSystem || 'Sistema Próprio');
    setShowSaveTemplateBox((v) => !v);
  }

  function buildTemplatePayloadFromActive(): Omit<
    CustomSheetTemplate,
    'id' | 'campaignId' | 'gmUid' | 'createdAt' | 'updatedAt'
  > | null {
    if (!activeSheet) return null;
    const defaultCrit = getSheetDefaultCritSettings(activeSheet, campaignSystem);
    const firstAttrDice =
      activeSheet.blocks.find((b) => b.type === 'attribute' && b.diceType)?.diceType || '1d20';
    return {
      creatorUid: currentUserUid || activeSheet.ownerUid,
      creatorName: currentUserName || activeSheet.ownerName || 'Mestre',
      name: (tplName.trim() || `Modelo — ${activeSheet.name}`).slice(0, 100),
      systemName: (
        tplSystem.trim() ||
        activeSheet.templateId ||
        campaignSystem ||
        'Sistema Próprio'
      ).slice(0, 80),
      description: tplDescription.trim().slice(0, 400),
      defaultDiceType: firstAttrDice,
      defaultCritMin: defaultCrit.critMin,
      defaultFumbleMax: defaultCrit.fumbleMax,
      blocks: activeSheet.blocks.slice(0, 100),
      sharedWithCampaign: Boolean(tplShareWithCampaign && onSaveCampaignTemplate),
    };
  }

  async function handleSaveCurrentAsTemplate(e: React.FormEvent) {
    e.preventDefault();
    const payload = buildTemplatePayloadFromActive();
    if (!payload) return;
    setSavingTemplate(true);
    try {
      let savedId = `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      if (tplShareWithCampaign && onSaveCampaignTemplate) {
        savedId = await onSaveCampaignTemplate(payload);
      }
      const localRecord: CustomSheetTemplate = {
        id: savedId,
        ...payload,
        updatedAt: Date.now(),
      };
      setLocalTemplates(saveLocalCustomTemplate(localRecord));
      setShowSaveTemplateBox(false);
      setTplName('');
      setTplDescription('');
      onNotify(
        tplShareWithCampaign && onSaveCampaignTemplate
          ? 'Modelo salvo e compartilhado com todos os jogadores da campanha!'
          : 'Modelo salvo na sua biblioteca pessoal.'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Não foi possível salvar o modelo.');
    } finally {
      setSavingTemplate(false);
    }
  }

  async function handleCopyTemplateCode(tpl: CustomSheetTemplate) {
    try {
      const code = encodeTemplateShareCode(tpl);
      await navigator.clipboard.writeText(code);
      setCopiedTemplateId(tpl.id);
      window.setTimeout(() => {
        setCopiedTemplateId((cur) => (cur === tpl.id ? null : cur));
      }, 2200);
      onNotify('Código FOLIO-TPL copiado! Envie para outro mestre ou campanha.');
    } catch {
      onNotify('Não foi possível copiar automaticamente. Tente baixar o arquivo .json.');
    }
  }

  function handleDownloadTemplateJson(tpl: CustomSheetTemplate) {
    const cleanJson = JSON.stringify(
      {
        v: 1,
        name: tpl.name,
        systemName: tpl.systemName,
        description: tpl.description,
        creatorName: tpl.creatorName,
        defaultDiceType: tpl.defaultDiceType,
        defaultCritMin: tpl.defaultCritMin,
        defaultFumbleMax: tpl.defaultFumbleMax,
        blocks: tpl.blocks,
      },
      null,
      2
    );
    const blob = new Blob([cleanJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeSlug = tpl.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48);
    a.href = url;
    a.download = `${safeSlug || 'modelo-ficha'}.folio-template.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onNotify('Arquivo .json do modelo baixado.');
  }

  async function handleCreateSheetFromTemplate(tpl: CustomSheetTemplate) {
    setCreatingFromTemplateId(tpl.id);
    try {
      const blocks = buildSheetBlocksFromTemplate(tpl);
      const characterName = newName.trim() || `${tpl.name} — Personagem`;
      const id = await onCreateSheet({
        name: characterName.slice(0, 100),
        subtitle: tpl.systemName || 'Sistema Personalizado',
        systemName: tpl.systemName || 'Sistema Personalizado',
        mode: 'modular',
        blocks,
      });
      if (id) {
        setSelectedId(id);
        setNewName('');
        setShowNewDrawer(false);
        onNotify(`Ficha criada a partir do modelo "${tpl.name}"!`);
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar ficha pelo modelo.');
    } finally {
      setCreatingFromTemplateId(null);
    }
  }

  async function handlePublishLocalToCampaign(tpl: CustomSheetTemplate) {
    if (!onSaveCampaignTemplate) return;
    try {
      await onSaveCampaignTemplate({
        creatorUid: currentUserUid || tpl.creatorUid,
        creatorName: currentUserName || tpl.creatorName || 'Mestre',
        name: tpl.name,
        systemName: tpl.systemName,
        description: tpl.description,
        defaultDiceType: tpl.defaultDiceType,
        defaultCritMin: tpl.defaultCritMin,
        defaultFumbleMax: tpl.defaultFumbleMax,
        blocks: tpl.blocks,
        sharedWithCampaign: true,
      });
      onNotify(`Modelo "${tpl.name}" compartilhado com toda a campanha!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Não foi possível compartilhar o modelo.');
    }
  }

  async function handleImportTemplateSubmit() {
    if (!importTemplateText.trim()) return;
    try {
      const decoded = decodeTemplateImport(
        importTemplateText,
        currentUserUid || 'local',
        currentUserName || 'Mestre'
      );
      if (importShareWithCampaign && onSaveCampaignTemplate) {
        const remoteId = await onSaveCampaignTemplate({
          creatorUid: currentUserUid || decoded.creatorUid,
          creatorName: decoded.creatorName,
          name: decoded.name,
          systemName: decoded.systemName,
          description: decoded.description,
          defaultDiceType: decoded.defaultDiceType,
          defaultCritMin: decoded.defaultCritMin,
          defaultFumbleMax: decoded.defaultFumbleMax,
          blocks: decoded.blocks,
          sharedWithCampaign: true,
        });
        decoded.id = remoteId;
        decoded.sharedWithCampaign = true;
      }
      setLocalTemplates(saveLocalCustomTemplate(decoded));
      setImportTemplateText('');
      setShowImportTemplateBox(false);
      onNotify(`Modelo "${decoded.name}" importado! Clique em "Usar modelo" para criar sua ficha.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao importar modelo.');
    }
  }

  async function handleImportTemplateJsonFile(file: File | undefined) {
    if (!file) return;
    try {
      const text = await file.text();
      setImportTemplateText(text);
      setShowImportTemplateBox(true);
    } catch {
      onNotify('Não foi possível ler o arquivo selecionado.');
    }
  }

  const dedupedLocalTemplates = useMemo(() => {
    const campaignIds = new Set(campaignTemplates.map((t) => t.id));
    return localTemplates.filter((t) => !campaignIds.has(t.id));
  }, [campaignTemplates, localTemplates]);

  async function handleSmartPdfImport(file: File | undefined) {
    if (!file) return;
    if (file.size > 11 * 1024 * 1024) {
      onNotify('O PDF ultrapassa o limite de 11 MB.');
      return;
    }

    setImportingPdf(true);
    setImportStatus('Lendo PDF e montando atributos e rolagens...');
    try {
      const [uploadRes, parsed] = await Promise.all([
        uploadMediaFile(file, uploadContext),
        parseSheetPdfInBrowser(file),
      ]);

      const id = await onCreateSheet({
        name: parsed.characterName || file.name.replace(/\.pdf$/i, ''),
        subtitle: parsed.subtitle || parsed.systemName,
        systemName: parsed.systemName || 'Importado de PDF',
        mode: 'modular',
        pdfUrl: uploadRes.url,
        pdfMediaId: uploadRes.mediaId,
        pdfFileName: uploadRes.fileName,
        blocks: parsed.blocks,
      });

      setSelectedId(id);
      setShowNewDrawer(false);
      onNotify(`Ficha montada automaticamente (${parsed.systemName})!`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao importar ficha PDF.');
    } finally {
      setImportingPdf(false);
      setImportStatus('');
    }
  }

  function patchSheet(next: CharacterSheet) {
    lastLocalEditAtRef.current = Date.now();
    setOptimisticById((prev) => ({ ...prev, [next.id]: next }));
    void onUpdateSheet(next);
  }

  const systemProfile = useMemo(
    () => analyzeSheetSystem(activeSheet, campaignSystem),
    [activeSheet, campaignSystem]
  );

  const sheetDefaultCrit = useMemo(
    () => getSheetDefaultCritSettings(activeSheet, campaignSystem),
    [activeSheet, campaignSystem]
  );

  const quickAttrSuggestions = useMemo(
    () =>
      getSystemFieldSuggestions(quickAttrName, activeSheet, 'attribute', campaignSystem).slice(
        0,
        5
      ),
    [quickAttrName, activeSheet, campaignSystem]
  );

  const missingBarSuggestions = useMemo(
    () => getSystemFieldSuggestions('', activeSheet, 'bar', campaignSystem).slice(0, 4),
    [activeSheet, campaignSystem]
  );

  function updateBlock(blockId: string, patch: Partial<SheetBlock>) {
    if (!activeSheet) return;
    const mapped = activeSheet.blocks.map((b) => {
      if (b.id !== blockId) return b;
      const merged = { ...b, ...patch };
      // Automatically keep item/attribute formula in sync when attribute link, diceType, or bonus changes
      if (
        (merged.type === 'item' || merged.type === 'attribute') &&
        ('linkedAttribute' in patch ||
          'secondaryAttribute' in patch ||
          'diceType' in patch ||
          'bonus' in patch ||
          (merged.type === 'attribute' && 'label' in patch))
      ) {
        merged.formula = buildAutoItemFormula({
          diceType: merged.diceType || '1d20',
          linkedAttribute:
            merged.type === 'attribute' ? merged.label : merged.linkedAttribute,
          secondaryAttribute: merged.secondaryAttribute,
          bonus: merged.bonus,
        });
      }
      return merged;
    });
    // Auto-recalculate any dynamic modifier attributes (`valueFormula`) and resource bars (`maxFormula`)
    const blocks =
      'value' in patch ||
      'valueFormula' in patch ||
      'maxFormula' in patch ||
      'label' in patch
        ? recalculateDerivedBars(mapped)
        : mapped;
    patchSheet({ ...activeSheet, blocks });
  }

  function handleQuickAddAttribute(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSheet || !quickAttrName.trim()) return;
    const label = quickAttrName.trim();
    const existingAttr = sheetAttributes[0];
    const dicePreset = existingAttr?.diceType || systemProfile.baseDie || '1d20';
    const newBlock: SheetBlock = {
      id: `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'attribute',
      section: activeSectionTab !== 'all' ? activeSectionTab : 'Atributos',
      label,
      value: quickAttrVal,
      diceType: dicePreset,
      formula: buildAutoItemFormula({
        diceType: dicePreset,
        linkedAttribute: label,
      }),
    };
    const nextBlocks = recalculateDerivedBars([...activeSheet.blocks, newBlock]);
    patchSheet({ ...activeSheet, blocks: nextBlocks });
    setQuickAttrName('');
    onNotify(`Atributo "${label}" adicionado.`);
  }

  function handleAddRecommendedBar(rec: {
    name: string;
    maxFormula?: string;
    derivedHint?: string;
  }) {
    if (!activeSheet) return;
    const newBar: SheetBlock = {
      id: `bar_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'bar',
      section: activeSectionTab !== 'all' ? activeSectionTab : 'Recursos',
      label: rec.name,
      current: 10,
      max: 10,
      barColor: /san|mana|esfor/i.test(rec.name) ? '#34517a' : '#8f2d2d',
      maxFormula: rec.maxFormula,
      derivedHint: rec.derivedHint,
    };
    const nextBlocks = recalculateDerivedBars([...activeSheet.blocks, newBar]);
    patchSheet({ ...activeSheet, blocks: nextBlocks });
    onNotify(`Recurso "${rec.name}" adicionado com cálculo automático.`);
  }

  function handleCreateCustomItem(e: React.FormEvent) {
    e.preventDefault();
    if (!activeSheet || !itemName.trim()) return;
    const label = itemName.trim();
    const formula = buildAutoItemFormula({
      diceType: itemDice,
      linkedAttribute: itemAttr1,
      secondaryAttribute: itemAttr2,
      bonus: itemBonus,
    });
    const newBlock: SheetBlock = {
      id: `itm_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'item',
      section: activeSectionTab !== 'all' ? activeSectionTab : 'Combate & Ações',
      label,
      linkedAttribute: itemAttr1,
      secondaryAttribute: itemAttr2,
      diceType: itemDice,
      bonus: itemBonus,
      critMin: itemCritMin,
      critMultiplier: itemCritMult,
      formula,
      damageLabel: 'Dano',
      damageFormula: itemDamage.trim(),
      text: itemNotes.trim(),
    };
    patchSheet({ ...activeSheet, blocks: [...activeSheet.blocks, newBlock] });
    setItemName('');
    setItemBonus(0);
    setItemCritMin(sheetDefaultCrit.critMin);
    setItemCritMult(2);
    setItemDamage('');
    setItemNotes('');
    setShowItemCreator(false);
    onNotify(`Item "${label}" adicionado com rolagem automática!`);
  }

  function addBlock(type: SheetBlockType, explicitSection?: string) {
    if (!activeSheet) return;
    const id = `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const firstAttr = sheetAttributes[0]?.label || '';
    const inferredDice = sheetAttributes[0]?.diceType || '1d20';
    const targetSec =
      explicitSection?.trim() ||
      addBlockTargetSection.trim() ||
      (activeSectionTab !== 'all' ? activeSectionTab : '');

    const defaults: Record<SheetBlockType, SheetBlock> = {
      bar: {
        id,
        type: 'bar',
        section: targetSec || 'Recursos',
        label: 'Recurso (Vida / Mana / Sanidade)',
        current: 10,
        max: 10,
        barColor: '#8f2d2d',
      },
      attribute: {
        id,
        type: 'attribute',
        section: targetSec || 'Atributos',
        label: 'Novo Atributo / Modificador',
        value: inferredDice === '1d100' ? 50 : 2,
        diceType: inferredDice,
        formula: buildAutoItemFormula({
          diceType: inferredDice,
          linkedAttribute: 'Novo Atributo / Modificador',
        }),
      },
      item: {
        id,
        type: 'item',
        section: targetSec || 'Combate & Ações',
        label: 'Novo Botão de Rolagem / Ação',
        linkedAttribute: firstAttr,
        secondaryAttribute: '',
        diceType: inferredDice,
        bonus: 0,
        formula: buildAutoItemFormula({
          diceType: inferredDice,
          linkedAttribute: firstAttr,
          bonus: 0,
        }),
        damageLabel: 'Dano',
        damageFormula: firstAttr ? `1d8 + {${firstAttr}}` : '1d8',
        text: '',
      },
      counter: {
        id,
        type: 'counter',
        section: targetSec || 'Recursos',
        label: 'Contador de Cargas / Munição',
        count: 3,
        maxCount: 6,
      },
      checklist: {
        id,
        type: 'checklist',
        section: targetSec || 'Recursos',
        label: 'Rastreador / Caixas de Seleção',
        checklistItems: [
          { id: `chk_${id}_1`, label: 'Espaço 1 / Condição', checked: false },
          { id: `chk_${id}_2`, label: 'Espaço 2', checked: false },
          { id: `chk_${id}_3`, label: 'Espaço 3', checked: false },
        ],
      },
      text: {
        id,
        type: 'text',
        section: targetSec || 'Notas & História',
        label: 'Bloco de Documento Interativo',
        text: 'Escreva notas ou fórmulas clicáveis como [1d20 + 2] para rolar direto no chat.',
      },
      callout: {
        id,
        type: 'callout',
        section: targetSec || 'Notas & História',
        label: 'Caixa de Destaque / Passiva',
        calloutTone: 'amber',
        text: 'Regra ou talento especial. Você pode incluir rolagens clicáveis como [2d6 + 3].',
      },
      table: {
        id,
        type: 'table',
        section: targetSec || 'Inventário & Tabelas',
        label: 'Tabela Interativa (Armas / Magias / Itens)',
        tableHeaders: ['Nome', 'Rolagem / Efeito', 'Notas'],
        tableRows: [
          ['Ataque Rápido', firstAttr ? `1d20 + {${firstAttr}}` : '1d20 + 3', 'Alcance curto'],
          ['Dano Base', firstAttr ? `1d8 + {${firstAttr}}` : '1d8 + 2', 'Cortante'],
        ],
      },
      divider: {
        id,
        type: 'divider',
        section: targetSec || 'Notas & História',
        label: 'Subseção / Divisor',
        text: '',
      },
    };
    const nextBlocks = recalculateDerivedBars([...activeSheet.blocks, defaults[type]]);
    patchSheet({ ...activeSheet, blocks: nextBlocks });
    if (type === 'item' || type === 'attribute') {
      setExpandedItemConfigId(id);
    }
  }

  function removeBlock(blockId: string) {
    if (!activeSheet) return;
    patchSheet({
      ...activeSheet,
      blocks: activeSheet.blocks.filter((b) => b.id !== blockId),
    });
  }

  function moveBlock(idx: number, dir: -1 | 1) {
    if (!activeSheet) return;
    const target = idx + dir;
    if (target < 0 || target >= activeSheet.blocks.length) return;
    const copy = [...activeSheet.blocks];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    patchSheet({ ...activeSheet, blocks: copy });
  }

  async function handleAvatarUpload(file: File | undefined) {
    if (!file || !activeSheet) return;
    setUploadingAvatar(true);
    try {
      const res = await uploadMediaFile(file, {
        ...uploadContext,
        optimizeFor: 'token',
      });
      setAvatarResolvedUrl(res.previewUrl);
      await onUpdateSheet({
        ...activeSheet,
        avatarMediaId: res.mediaId,
        avatarUrl: res.url,
      });
      onNotify(
        res.compressionSummary
          ? `Retrato atualizado (${res.compressionSummary}).`
          : `Retrato atualizado: ${res.fileName}`
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao enviar foto do personagem.');
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handlePdfUploadToActive(file: File | undefined, autoBuildBlocks: boolean) {
    if (!file || !activeSheet) return;
    setUploadingPdf(true);
    try {
      if (autoBuildBlocks) {
        const [res, parsed] = await Promise.all([
          uploadMediaFile(file, uploadContext),
          parseSheetPdfInBrowser(file).catch(() => null),
        ]);
        if (parsed) {
          await onUpdateSheet({
            ...activeSheet,
            name: parsed.characterName || activeSheet.name,
            subtitle: parsed.subtitle || activeSheet.subtitle,
            templateId: parsed.systemName || activeSheet.templateId,
            mode: 'modular',
            pdfMediaId: res.mediaId,
            pdfUrl: res.url,
            pdfFileName: res.fileName,
            blocks: parsed.blocks,
          });
          onNotify(`PDF lido e ficha montada (${parsed.systemName})!`);
          return;
        }
        await onUpdateSheet({
          ...activeSheet,
          mode: 'pdf',
          pdfMediaId: res.mediaId,
          pdfUrl: res.url,
          pdfFileName: res.fileName,
        });
        onNotify(`PDF anexado: ${res.fileName}`);
        return;
      }

      const res = await uploadMediaFile(file, uploadContext);
      await onUpdateSheet({
        ...activeSheet,
        mode: 'pdf',
        pdfMediaId: res.mediaId,
        pdfUrl: res.url,
        pdfFileName: res.fileName,
      });
      onNotify(`PDF anexado: ${res.fileName}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao anexar PDF.');
    } finally {
      setUploadingPdf(false);
    }
  }

  function toggleSectionCollapsed(section: string) {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  }

  function toggleSectionHidden(section: string) {
    setHiddenSections((prev) => ({ ...prev, [section]: !prev[section] }));
  }

  function handleDragPortraitToCanvas(e: React.DragEvent) {
    if (!activeSheet || !canDragToCanvas) return;
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData(
      'application/x-folio-sheet-token',
      JSON.stringify({
        sheetId: activeSheet.id,
        name: activeSheet.name,
        layerKind: 'token',
        tokenCategory: 'player',
        shape: 'circle',
        imageUrl: activeSheet.avatarUrl || '',
        mediaId: activeSheet.avatarMediaId || '',
        notes: activeSheet.subtitle || '',
        sizePx: 58,
        widthPx: 58,
        heightPx: 58,
        color: '#2f5d46',
        outlineStyle: 'solid',
        outlineColor: '#2f5d46',
      })
    );
  }

  function renderActiveSheetBody(isA4View: boolean) {
    if (!activeSheet) return null;

    if (activeSheet.mode === 'pdf') {
      return (
        <div className="space-y-3 h-full flex flex-col">
          <div className="grid grid-cols-1 gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3.5 py-2 text-xs font-semibold vtt-accent-btn cursor-pointer flex items-center gap-1.5 whitespace-nowrap">
                <Sparkles className="w-3.5 h-3.5" />
                {uploadingPdf ? 'Lendo PDF...' : 'Enviar PDF e Auto-montar Blocos'}
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  disabled={uploadingPdf}
                  onChange={(e) => {
                    void handlePdfUploadToActive(e.target.files?.[0], true);
                    e.target.value = '';
                  }}
                />
              </label>
              <label className="px-3 py-2 text-xs border vtt-border vtt-surface cursor-pointer flex items-center gap-1.5 whitespace-nowrap">
                <Upload className="w-3.5 h-3.5" />
                Só anexar PDF
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  disabled={uploadingPdf}
                  onChange={(e) => {
                    void handlePdfUploadToActive(e.target.files?.[0], false);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            <input
              type="text"
              value={activeSheet.pdfUrl}
              onChange={(e) =>
                patchSheet({
                  ...activeSheet,
                  pdfUrl: e.target.value,
                  pdfFileName: e.target.value ? 'PDF externo' : '',
                })
              }
              placeholder="Ou cole o link direto de um PDF (opcional)"
              className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
            />
          </div>

          {pdfResolvedUrl ? (
            <div className="space-y-2 flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between text-xs vtt-muted shrink-0">
                <span className="truncate">{activeSheet.pdfFileName || 'Ficha PDF'}</span>
                <a
                  href={pdfResolvedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline whitespace-nowrap shrink-0"
                >
                  Abrir em nova aba
                </a>
              </div>
              <iframe
                src={pdfResolvedUrl}
                title={`PDF de ${activeSheet.name}`}
                className={`w-full border vtt-border bg-white ${
                  isA4View ? 'flex-1 min-h-[68vh]' : 'h-[520px]'
                }`}
              />
            </div>
          ) : (
            <div className="border vtt-border p-8 text-center space-y-2 vtt-canvas">
              <FileText className="w-7 h-7 mx-auto vtt-muted" />
              <p className="text-xs font-semibold">Nenhum PDF anexado</p>
              <p className="text-[11px] vtt-muted">
                Envie o PDF da ficha do seu sistema para consultá-lo aqui ou convertê-lo em blocos interativos com botões de rolagem.
              </p>
            </div>
          )}
        </div>
      );
    }

    const renderTextWithInlineDiceChips = (rawText: string, defaultLabel: string) => {
      if (!rawText || !rawText.trim()) return null;
      const segments = tokenizeTextWithInlineDice(rawText);
      const rollSegments = segments.filter((s) => s.type === 'roll') as Array<{
        type: 'roll';
        rawText: string;
        formula: string;
        label?: string;
      }>;
      if (rollSegments.length === 0) return null;
      return (
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <span className="text-[10px] font-semibold uppercase tracking-wider vtt-muted">
            Dados Clicáveis:
          </span>
          {rollSegments.map((seg, i) => (
            <button
              key={`${seg.formula}_${i}`}
              type="button"
              onClick={() =>
                void onRollFromSheet({
                  sheetName: activeSheet.name,
                  label: seg.label || defaultLabel,
                  formula: seg.formula,
                  blocks: activeSheet.blocks,
                  critMin: sheetDefaultCrit.critMin,
                  critMultiplier: sheetDefaultCrit.critMultiplier,
                  fumbleMax: sheetDefaultCrit.fumbleMax,
                })
              }
              className="px-2 py-0.5 text-[11px] font-mono font-semibold border border-amber-500/60 vtt-surface hover:vtt-accent-btn transition-colors inline-flex items-center gap-1"
              title={`Rolar ${seg.formula} no chat da campanha`}
            >
              <Dices className="w-3 h-3 vtt-accent-text" />
              <span>{seg.label ? `${seg.label}: ${seg.formula}` : seg.formula}</span>
            </button>
          ))}
        </div>
      );
    };

    const allGroups = groupedBlocks.filter((g) => !hiddenSections[g.section]);
    const visibleGroups =
      activeSectionTab === 'all'
        ? allGroups
        : allGroups.filter((g) => g.section === activeSectionTab);

    return (
      <div className="space-y-4">
        {/* Quest Portal-Style Section / Category Tabs + Create Custom Tab */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b vtt-border">
            <button
              type="button"
              onClick={() => setActiveSectionTab('all')}
              className={`px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap transition-colors ${
                activeSectionTab === 'all'
                  ? 'vtt-accent-btn border-transparent'
                  : 'vtt-border vtt-canvas vtt-muted hover:opacity-100'
              }`}
            >
              Tudo ({activeSheet.blocks.length})
            </button>
            {groupedBlocks.map((g) => (
              <button
                key={g.section}
                type="button"
                onClick={() => setActiveSectionTab(g.section)}
                className={`px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap transition-colors ${
                  activeSectionTab === g.section
                    ? 'vtt-accent-btn border-transparent'
                    : 'vtt-border vtt-canvas vtt-muted hover:opacity-100'
                }`}
              >
                {g.section}{' '}
                <span className="opacity-75 tabular-nums">({g.items.length})</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowNewSectionInput((v) => !v)}
              className="px-2.5 py-1.5 text-[11px] font-semibold border border-dashed vtt-border vtt-surface hover:vtt-subtle flex items-center gap-1 whitespace-nowrap shrink-0"
              title="Criar uma nova aba ou categoria personalizada nesta ficha"
            >
              <Plus className="w-3 h-3 vtt-accent-text" />
              <span>Nova Aba</span>
            </button>
          </div>

          {showNewSectionInput && (
            <form
              onSubmit={handleCreateNewSection}
              className="p-2.5 border vtt-border vtt-canvas flex items-center gap-2"
            >
              <input
                type="text"
                value={newSectionName}
                onChange={(e) => setNewSectionName(e.target.value)}
                maxLength={48}
                placeholder="Nome da nova aba/categoria (ex: Magias, Inventário, História, Passivas)..."
                className="flex-1 px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
              />
              <button
                type="submit"
                disabled={!newSectionName.trim()}
                className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn disabled:opacity-45 whitespace-nowrap"
              >
                Criar Aba
              </button>
              <button
                type="button"
                onClick={() => setShowNewSectionInput(false)}
                className="px-2 py-1.5 text-xs border vtt-border vtt-surface"
              >
                Cancelar
              </button>
            </form>
          )}

          {/* Compact Sub-bar: Quick Add, Save Template, Save Personal Vault & PDF Export */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowQuickTools((v) => !v)}
              className="px-2.5 py-1.5 text-[11px] font-semibold vtt-accent-btn flex items-center gap-1.5 whitespace-nowrap"
            >
              {showQuickTools ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
              <Swords className="w-3 h-3" />
              + Item / Atributo Rápido
            </button>

            <div className="flex items-center gap-1.5 flex-wrap">
              {!isOutOfSessionVault && (
                <button
                  type="button"
                  onClick={handleSaveActiveToPersonalVault}
                  className="px-2.5 py-1.5 text-[11px] border vtt-border vtt-canvas vtt-muted hover:opacity-100 flex items-center gap-1 whitespace-nowrap"
                  title="Salvar cópia deste personagem em Meus Personagens para editar fora de sessões ou usar em outras mesas"
                >
                  <UserCheck className="w-3 h-3 vtt-accent-text" />
                  <span>Salvar Personagem</span>
                </button>
              )}

              <button
                type="button"
                onClick={openSaveTemplateBox}
                className={`px-2.5 py-1.5 text-[11px] border flex items-center gap-1 whitespace-nowrap ${
                  showSaveTemplateBox
                    ? 'vtt-subtle border-amber-500/60 font-semibold'
                    : 'vtt-border vtt-canvas vtt-muted hover:opacity-100'
                }`}
                title="Converter esta ficha em um template compartilhável com outros usuários"
              >
                <BookmarkPlus className="w-3 h-3" />
                <span>Virar Template</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportCharacterSheetToPdf(activeSheet);
                  onNotify('Preparando exportação da ficha em formato PDF (Folha A4)...');
                }}
                className="px-2.5 py-1.5 text-[11px] border vtt-border vtt-canvas vtt-muted hover:opacity-100 flex items-center gap-1 whitespace-nowrap"
                title="Exportar ou imprimir esta ficha em formato PDF A4"
              >
                <Download className="w-3 h-3 vtt-accent-text" />
                <span>Exportar PDF</span>
              </button>

              <button
                type="button"
                onClick={() => setShowSectionFilterBar((v) => !v)}
                className={`px-2 py-1.5 text-[11px] border flex items-center gap-1 whitespace-nowrap ${
                  showSectionFilterBar
                    ? 'vtt-subtle border-amber-500/60 font-semibold'
                    : 'vtt-border vtt-canvas vtt-muted hover:opacity-100'
                }`}
                title="Escolher quais seções da ficha ficam visíveis"
              >
                <SlidersHorizontal className="w-3 h-3" />
                <span>Abas</span>
              </button>
            </div>
          </div>

          {/* Save Active Sheet as Shareable System Template */}
          {showSaveTemplateBox && (
            <form
              onSubmit={handleSaveCurrentAsTemplate}
              className="p-3 border vtt-border vtt-canvas space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span className="text-xs font-bold">Salvar como Modelo de Sistema</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowSaveTemplateBox(false)}
                  className="p-0.5 vtt-muted hover:opacity-100"
                  aria-label="Fechar"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] vtt-muted leading-snug">
                Salva todos os atributos, fórmulas e habilidades já programadas. Seus jogadores criam a ficha em 1 clique sem precisar configurar matemática.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  maxLength={100}
                  placeholder="Nome do modelo (ex: Ficha Base Ordem)"
                  className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
                />
                <input
                  type="text"
                  value={tplSystem}
                  onChange={(e) => setTplSystem(e.target.value)}
                  maxLength={80}
                  placeholder="Sistema (ex: Ordem Paranormal, D&D 5e)"
                  className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
                />
              </div>
              <input
                type="text"
                value={tplDescription}
                onChange={(e) => setTplDescription(e.target.value)}
                maxLength={300}
                placeholder="Descrição curta opcional (ex: Já calcula PV, SAN e ataques com crítico)"
                className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
              />
              {onSaveCampaignTemplate && (
                <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tplShareWithCampaign}
                    onChange={(e) => setTplShareWithCampaign(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <span>Compartilhar com todos os jogadores desta campanha</span>
                </label>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const draft = buildTemplatePayloadFromActive();
                      if (!draft) return;
                      void handleCopyTemplateCode({ id: 'draft', ...draft });
                    }}
                    className="px-2 py-1 text-[11px] border vtt-border vtt-surface flex items-center gap-1 whitespace-nowrap"
                    title="Copiar código para colar em outra campanha"
                  >
                    <Copy className="w-3 h-3" />
                    Copiar Código
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const draft = buildTemplatePayloadFromActive();
                      if (!draft) return;
                      handleDownloadTemplateJson({ id: 'draft', ...draft });
                    }}
                    className="px-2 py-1 text-[11px] border vtt-border vtt-surface flex items-center gap-1 whitespace-nowrap"
                    title="Baixar arquivo .json para backup ou envio"
                  >
                    <Download className="w-3 h-3" />
                    .JSON
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={savingTemplate}
                  className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn disabled:opacity-50 whitespace-nowrap"
                >
                  {savingTemplate ? 'Salvando...' : 'Salvar Modelo'}
                </button>
              </div>
            </form>
          )}

          {/* Toggleable Section Visibility Pills */}
          {showSectionFilterBar && groupedBlocks.length > 0 && (
            <div className="p-2.5 border vtt-border vtt-canvas space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase tracking-wider font-semibold vtt-muted">
                  Mostrar / Ocultar Subabas da Ficha
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setHiddenSections({});
                    setCollapsedSections({});
                  }}
                  className="text-[10px] vtt-accent-text hover:underline"
                >
                  Mostrar todas
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {groupedBlocks.map((g) => {
                  const isHidden = Boolean(hiddenSections[g.section]);
                  return (
                    <button
                      key={g.section}
                      type="button"
                      onClick={() => toggleSectionHidden(g.section)}
                      className={`px-2 py-1 text-[11px] border flex items-center gap-1 transition-colors ${
                        isHidden
                          ? 'vtt-canvas vtt-border vtt-muted opacity-55 line-through'
                          : 'vtt-surface vtt-border font-semibold'
                      }`}
                    >
                      {isHidden ? (
                        <EyeOff className="w-3 h-3" />
                      ) : (
                        <Eye className="w-3 h-3 vtt-accent-text" />
                      )}
                      <span>{g.section}</span>
                      <span className="text-[10px] vtt-muted tabular-nums">({g.items.length})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Collapsible Quick Item / Attribute Creator */}
          {showQuickTools && (
            <div className="space-y-2 border vtt-border p-3 vtt-canvas">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowItemCreator((v) => !v)}
                  className="flex-1 py-2 px-3 text-xs font-semibold vtt-accent-btn flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <Swords className="w-3.5 h-3.5" />
                  {showItemCreator ? 'Ocultar criador de item' : '+ Novo Item / Habilidade com Atributo'}
                </button>
              </div>

              {showItemCreator && (
                <form
                  onSubmit={handleCreateCustomItem}
                  className="border vtt-border p-3 vtt-surface space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold font-typewriter flex items-center gap-1.5">
                      <Swords className="w-3.5 h-3.5 vtt-accent-text" />
                      Novo Item, Arma ou Habilidade
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowItemCreator(false)}
                      className="text-[11px] vtt-muted"
                    >
                      Fechar
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    placeholder="Nome (ex: Espada Longa, Revólver, Feitiço, Furtividade)"
                    className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold block">Rolar com Atributo</span>
                      <select
                        value={itemAttr1}
                        onChange={(e) => setItemAttr1(e.target.value)}
                        className="w-full px-2 py-2 text-xs border vtt-border vtt-canvas"
                      >
                        <option value="">Sem atributo</option>
                        {sheetAttributes.map((attr) => (
                          <option key={attr.id} value={attr.label}>
                            {attr.label} ({attr.value ?? 0})
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold block">
                        2º Atributo / Perícia (opc.)
                      </span>
                      <select
                        value={itemAttr2}
                        onChange={(e) => setItemAttr2(e.target.value)}
                        className="w-full px-2 py-2 text-xs border vtt-border vtt-canvas"
                      >
                        <option value="">Nenhum</option>
                        {sheetAttributes.map((attr) => (
                          <option key={attr.id} value={attr.label}>
                            + {attr.label} ({attr.value ?? 0})
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <label className="col-span-2 space-y-1">
                      <span className="text-[11px] font-semibold block">Regra do Dado</span>
                      <select
                        value={itemDice}
                        onChange={(e) => setItemDice(e.target.value)}
                        className="w-full px-2 py-2 text-xs border vtt-border vtt-canvas"
                      >
                        {ITEM_DICE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="space-y-1">
                      <span className="text-[11px] font-semibold block">Bônus Extra</span>
                      <input
                        type="number"
                        value={itemBonus}
                        onChange={(e) => setItemBonus(Number(e.target.value))}
                        className="w-full px-2 py-2 text-xs border vtt-border vtt-canvas text-center tabular-nums"
                      />
                    </label>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold">
                        Rolagem de Dano / Efeito (opcional)
                      </span>
                      {sheetAttributes.length > 0 && (
                        <div className="flex items-center gap-1 overflow-x-auto">
                          {sheetAttributes.slice(0, 3).map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              onClick={() =>
                                setItemDamage((prev) =>
                                  prev ? `${prev} + {${a.label}}` : `1d8 + {${a.label}}`
                                )
                              }
                              className="px-1.5 py-0.5 text-[10px] border vtt-border vtt-canvas whitespace-nowrap"
                              title={`Somar ${a.label} no dano`}
                            >
                              + {a.label}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold block">Margem de Crítico</span>
                        <select
                          value={itemCritMin}
                          onChange={(e) => setItemCritMin(Number(e.target.value))}
                          className="w-full px-2 py-1.5 text-xs border vtt-border vtt-canvas"
                        >
                          <option value={20}>20 (Padrão)</option>
                          <option value={19}>19–20</option>
                          <option value={18}>18–20</option>
                          <option value={17}>17–20</option>
                          <option value={16}>16–20</option>
                          <option value={15}>15–20</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-[11px] font-semibold block">Multiplicador</span>
                        <select
                          value={itemCritMult}
                          onChange={(e) => setItemCritMult(Number(e.target.value))}
                          className="w-full px-2 py-1.5 text-xs border vtt-border vtt-canvas"
                        >
                          <option value={2}>x2</option>
                          <option value={3}>x3</option>
                          <option value={4}>x4</option>
                        </select>
                      </label>
                    </div>

                    <FormulaAutocompleteInput
                      value={itemDamage}
                      onChange={setItemDamage}
                      sheet={activeSheet}
                      campaignSystem={campaignSystem}
                      mode="roll"
                      placeholder="Ex: 1d8 + for (digite para autocompletar)"
                      className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-canvas font-mono"
                    />
                  </div>

                  <input
                    type="text"
                    value={itemNotes}
                    onChange={(e) => setItemNotes(e.target.value)}
                    placeholder="Notas curtas (ex: Alcance médio, crítico 19-20)"
                    className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-canvas"
                  />

                  <button
                    type="submit"
                    disabled={!itemName.trim()}
                    className="w-full py-2 text-xs font-semibold vtt-accent-btn disabled:opacity-50"
                  >
                    Adicionar à Ficha
                  </button>
                </form>
              )}

              {/* Quick 1-Line Add Attribute Form with System Autocomplete */}
              <div className="space-y-1.5">
                <form onSubmit={handleQuickAddAttribute} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={quickAttrName}
                    onChange={(e) => setQuickAttrName(e.target.value)}
                    placeholder="Novo atributo rápido (digite 'for', 'vig', 'des'...)..."
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
                  />
                  <input
                    type="number"
                    value={quickAttrVal}
                    onChange={(e) => setQuickAttrVal(Number(e.target.value))}
                    className="w-14 px-2 py-1.5 text-xs text-center tabular-nums border vtt-border vtt-surface"
                    title="Valor do atributo"
                  />
                  <button
                    type="submit"
                    disabled={!quickAttrName.trim()}
                    className="px-2.5 py-1.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    + Atributo
                  </button>
                </form>

                {quickAttrName.trim().length > 0 && quickAttrSuggestions.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] vtt-muted">Sugestões ({systemProfile.name}):</span>
                    {quickAttrSuggestions.map((sug) => (
                      <button
                        key={sug.name}
                        type="button"
                        onClick={() => setQuickAttrName(sug.name)}
                        className="px-2 py-0.5 text-[10px] border vtt-border vtt-canvas hover:vtt-subtle"
                      >
                        {sug.name} <span className="vtt-muted">({sug.abbr})</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* System Intelligence Summary (Detected Rules & Auto-Derived Resources) */}
              <details className="border vtt-border vtt-canvas">
                <summary className="px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer list-none flex items-center justify-between gap-2 hover:vtt-subtle">
                  <span className="inline-flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 vtt-accent-text" />
                    Sistema Detectado: {systemProfile.name}
                  </span>
                  <span className="text-[10px] vtt-muted font-mono">
                    {systemProfile.baseDie} · Crít {sheetDefaultCrit.critMin}+
                  </span>
                </summary>
                <div className="p-2.5 border-t vtt-border space-y-2 text-[11px]">
                  <p className="vtt-muted leading-snug">
                    Digite abreviações como <code className="font-mono vtt-accent-text">for</code>,{' '}
                    <code className="font-mono vtt-accent-text">vig</code> ou{' '}
                    <code className="font-mono vtt-accent-text">des</code> em qualquer fórmula de
                    rolagem ou barra para autocompletar com os valores da ficha.
                  </p>
                  {systemProfile.derivedRules.length > 0 && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase vtt-muted">
                        Relações do Sistema
                      </span>
                      {systemProfile.derivedRules.map((rule) => (
                        <div
                          key={rule.resourceName}
                          className="flex items-center justify-between gap-2 px-2 py-1 border vtt-border vtt-surface"
                        >
                          <div className="min-w-0">
                            <span className="font-semibold">{rule.resourceName}</span>
                            <span className="vtt-muted"> · {rule.explanation}</span>
                          </div>
                          <code className="text-[10px] font-mono vtt-accent-text shrink-0">
                            {rule.suggestedFormula}
                          </code>
                        </div>
                      ))}
                    </div>
                  )}
                  {missingBarSuggestions.length > 0 && (
                    <div className="flex items-center gap-1.5 flex-wrap pt-1">
                      <span className="text-[10px] vtt-muted">Adicionar recurso automático:</span>
                      {missingBarSuggestions.map((barRec) => (
                        <button
                          key={barRec.name}
                          type="button"
                          onClick={() => handleAddRecommendedBar(barRec)}
                          className="px-2 py-0.5 text-[10px] font-medium border vtt-border vtt-surface hover:vtt-subtle"
                        >
                          + {barRec.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </details>
            </div>
          )}
        </div>

        {/* Collapsible Grouped Sheet Sections (2-column grid in A4 mode!) */}
        <div className={isA4View ? 'grid grid-cols-1 md:grid-cols-2 gap-5 items-start' : 'space-y-4'}>
          {visibleGroups.map((group) => {
            const isCollapsed = Boolean(collapsedSections[group.section]);
            const isRenamingThisSection = renamingSectionName === group.section;
            return (
              <section key={group.section} className="border vtt-border vtt-surface/60">
                <div className="w-full px-3 py-2 flex items-center justify-between gap-2 vtt-subtle">
                  {isRenamingThisSection ? (
                    <div className="flex items-center gap-1.5 flex-1 min-w-0">
                      <input
                        type="text"
                        value={renameSectionValue}
                        onChange={(e) => setRenameSectionValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCommitRenameSection(group.section);
                          if (e.key === 'Escape') setRenamingSectionName(null);
                        }}
                        className="flex-1 px-2 py-0.5 text-xs font-bold border vtt-border vtt-canvas"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleCommitRenameSection(group.section)}
                        className="px-2 py-0.5 text-[10px] font-semibold vtt-accent-btn"
                      >
                        Salvar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => toggleSectionCollapsed(group.section)}
                      className="flex-1 flex items-center gap-1.5 text-left min-w-0"
                    >
                      {isCollapsed ? (
                        <ChevronRight className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                      )}
                      <span className="text-[11px] font-bold uppercase tracking-wider truncate">
                        {group.section}
                      </span>
                    </button>
                  )}

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!isRenamingThisSection && (
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingSectionName(group.section);
                          setRenameSectionValue(group.section);
                        }}
                        className="text-[10px] vtt-muted hover:opacity-100 underline"
                        title="Renomear esta seção/aba"
                      >
                        Renomear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAddBlockTargetSection(group.section);
                        setShowAddBlockMenu(true);
                      }}
                      className="px-1.5 py-0.5 text-[10px] font-semibold border vtt-border vtt-canvas hover:vtt-surface"
                      title={`Adicionar novo elemento em ${group.section}`}
                    >
                      + Elemento
                    </button>
                    <span className="text-[10px] vtt-muted tabular-nums">
                      {group.items.length}
                    </span>
                  </div>
                </div>

                {!isCollapsed && (
                  <div className="p-2.5 space-y-2.5">
                    {group.items.map(({ block, index }) => {
                      const isItemExpanded = expandedItemConfigId === block.id;
                      const autoItemFormula =
                        block.formula ||
                        buildAutoItemFormula({
                          diceType: block.diceType || '1d20',
                          linkedAttribute:
                            block.type === 'attribute' ? block.label : block.linkedAttribute,
                          secondaryAttribute: block.secondaryAttribute,
                          bonus: block.bonus,
                        });
                      const rollPreview =
                        block.type === 'attribute' || block.type === 'item'
                          ? previewFormulaBonus(autoItemFormula, activeSheet.blocks)
                          : null;
                      const dmgPreview =
                        block.type === 'item' && block.damageFormula
                          ? previewFormulaBonus(block.damageFormula, activeSheet.blocks)
                          : null;

                      if (block.type === 'divider') {
                        return (
                          <div
                            key={block.id}
                            className="pt-2 pb-1 border-b-2 vtt-border flex items-center justify-between gap-2"
                          >
                            <div className="flex-1 min-w-0 flex items-center gap-2">
                              <input
                                type="text"
                                value={block.label}
                                onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                                className="text-xs font-bold uppercase tracking-wider font-typewriter bg-transparent border-b border-transparent focus:border-current"
                                placeholder="Título do Divisor..."
                              />
                              <input
                                type="text"
                                value={block.text || ''}
                                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                                className="flex-1 text-[11px] vtt-muted bg-transparent border-b border-transparent focus:border-current min-w-0"
                                placeholder="Subtítulo opcional..."
                              />
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => moveBlock(index, -1)}
                                disabled={index === 0}
                                className="p-1 vtt-muted hover:opacity-100 disabled:opacity-30"
                                aria-label="Mover para cima"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(index, 1)}
                                disabled={index === activeSheet.blocks.length - 1}
                                className="p-1 vtt-muted hover:opacity-100 disabled:opacity-30"
                                aria-label="Mover para baixo"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeBlock(block.id)}
                                className="p-1 vtt-muted hover:text-red-700"
                                aria-label="Remover divisor"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={block.id} className="border vtt-border p-3 space-y-2.5 vtt-canvas">
                          {/* Block Header */}
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-1 min-w-0">
                              <input
                                type="text"
                                value={block.label}
                                onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                                className="flex-1 text-xs font-bold bg-transparent border-b border-transparent focus:border-current min-w-0"
                              />
                              {block.vttRole && block.vttRole !== 'none' && (
                                <span className="px-1.5 py-0.5 text-[9px] font-mono uppercase tracking-wider border border-amber-500/60 vtt-accent-text shrink-0">
                                  VTT:{' '}
                                  {block.vttRole === 'hp'
                                    ? 'VIDA'
                                    : block.vttRole === 'ac'
                                      ? 'CA/DEF'
                                      : block.vttRole === 'initiative'
                                        ? 'INIC'
                                        : 'MANA'}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-0.5 shrink-0">
                              {(block.type === 'item' ||
                                block.type === 'attribute' ||
                                block.type === 'bar' ||
                                block.type === 'callout') && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedItemConfigId((cur) =>
                                      cur === block.id ? null : block.id
                                    )
                                  }
                                  className={`p-1 ${
                                    isItemExpanded ? 'vtt-accent-text' : 'vtt-muted hover:opacity-100'
                                  }`}
                                  title="Configurar fórmulas, modificador dinâmico, vínculo VTT ou seção"
                                >
                                  <SlidersHorizontal className="w-3 h-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => moveBlock(index, -1)}
                                disabled={index === 0}
                                className="p-1 vtt-muted hover:opacity-100 disabled:opacity-30"
                                aria-label="Mover para cima"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveBlock(index, 1)}
                                disabled={index === activeSheet.blocks.length - 1}
                                className="p-1 vtt-muted hover:opacity-100 disabled:opacity-30"
                                aria-label="Mover para baixo"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeBlock(block.id)}
                                className="p-1 vtt-muted hover:text-red-700"
                                aria-label="Remover bloco"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>

                          {/* Resource Bar */}
                          {block.type === 'bar' && (
                            <div className="space-y-2">
                              <div className="h-2.5 w-full vtt-subtle overflow-hidden border vtt-border">
                                <div
                                  className="h-full transition-all duration-150"
                                  style={{
                                    width: `${Math.max(
                                      0,
                                      Math.min(
                                        100,
                                        ((block.current || 0) / Math.max(1, block.max || 1)) * 100
                                      )
                                    )}%`,
                                    backgroundColor: block.barColor || 'var(--accent-primary)',
                                  }}
                                />
                              </div>
                              <div className="flex items-center gap-1 flex-wrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, {
                                      current: Math.max(0, (block.current || 0) - 5),
                                    })
                                  }
                                  className="px-2 py-1 text-[11px] border vtt-border tabular-nums"
                                >
                                  -5
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, {
                                      current: Math.max(0, (block.current || 0) - 1),
                                    })
                                  }
                                  className="p-1.5 border vtt-border"
                                  aria-label="Diminuir 1"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <input
                                  type="number"
                                  value={block.current ?? 0}
                                  onChange={(e) =>
                                    updateBlock(block.id, { current: Number(e.target.value) })
                                  }
                                  className="w-14 px-1.5 py-1 text-xs text-center font-bold tabular-nums border vtt-border vtt-surface"
                                />
                                <span className="text-xs vtt-muted">/</span>
                                <input
                                  type="number"
                                  value={block.max ?? 10}
                                  onChange={(e) =>
                                    updateBlock(block.id, {
                                      max: Math.max(1, Number(e.target.value)),
                                    })
                                  }
                                  className="w-14 px-1.5 py-1 text-xs text-center tabular-nums border vtt-border vtt-surface"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, { current: (block.current || 0) + 1 })
                                  }
                                  className="p-1.5 border vtt-border"
                                  aria-label="Aumentar 1"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, { current: (block.current || 0) + 5 })
                                  }
                                  className="px-2 py-1 text-[11px] border vtt-border tabular-nums"
                                >
                                  +5
                                </button>
                              </div>
                              {(block.derivedHint || block.maxFormula) && !isItemExpanded && (
                                <p className="text-[10px] vtt-muted truncate">
                                  {block.maxFormula
                                    ? `Máx automático: ${block.maxFormula}`
                                    : block.derivedHint}
                                </p>
                              )}
                              {isItemExpanded && (
                                <div className="pt-2 border-t vtt-border space-y-2">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-semibold vtt-muted">
                                      Fórmula Automática do Máximo
                                    </span>
                                    <FormulaHelperPopover
                                      value={block.maxFormula || ''}
                                      onChange={(nextVal) =>
                                        updateBlock(block.id, { maxFormula: nextVal })
                                      }
                                      sheet={activeSheet}
                                      mode="derived"
                                      compact
                                    />
                                  </div>
                                  <FormulaAutocompleteInput
                                    value={block.maxFormula || ''}
                                    onChange={(nextVal) =>
                                      updateBlock(block.id, { maxFormula: nextVal })
                                    }
                                    sheet={activeSheet}
                                    campaignSystem={campaignSystem}
                                    mode="derived"
                                    placeholder="Digite 'vig', 'con', 'pre' ou use o Assistente..."
                                    className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface font-mono"
                                  />
                                  <label className="flex items-center justify-between gap-2 text-[10px] vtt-muted">
                                    <span>Vínculo com a Mesa (VTT / Token / Combate):</span>
                                    <select
                                      value={block.vttRole || ''}
                                      onChange={(e) =>
                                        updateBlock(block.id, {
                                          vttRole: (e.target.value || undefined) as
                                            | SheetBlockVttRole
                                            | undefined,
                                        })
                                      }
                                      className="px-2 py-1 text-xs border vtt-border vtt-surface"
                                    >
                                      <option value="">Automático pelo nome</option>
                                      <option value="hp">Vida Principal (PV do Token)</option>
                                      <option value="mana">Mana / PE / Sanidade</option>
                                      <option value="none">Não vincular ao Token</option>
                                    </select>
                                  </label>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Rollable Attribute / Skill / Dynamic Modifier */}
                          {block.type === 'attribute' && (
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <div className="flex items-center border vtt-border vtt-surface">
                                  <button
                                    type="button"
                                    disabled={Boolean(block.valueFormula?.trim())}
                                    onClick={() =>
                                      updateBlock(block.id, { value: (block.value ?? 0) - 1 })
                                    }
                                    className="px-2 py-1.5 text-xs vtt-muted hover:opacity-100 disabled:opacity-30"
                                  >
                                    -
                                  </button>
                                  <input
                                    type="number"
                                    readOnly={Boolean(block.valueFormula?.trim())}
                                    value={block.value ?? 0}
                                    onChange={(e) =>
                                      updateBlock(block.id, { value: Number(e.target.value) })
                                    }
                                    className="w-12 py-1.5 text-sm font-bold text-center tabular-nums bg-transparent"
                                    aria-label={`Valor de ${block.label}`}
                                  />
                                  <button
                                    type="button"
                                    disabled={Boolean(block.valueFormula?.trim())}
                                    onClick={() =>
                                      updateBlock(block.id, { value: (block.value ?? 0) + 1 })
                                    }
                                    className="px-2 py-1.5 text-xs vtt-muted hover:opacity-100 disabled:opacity-30"
                                  >
                                    +
                                  </button>
                                </div>

                                <select
                                  value={block.diceType || '1d20'}
                                  onChange={(e) =>
                                    updateBlock(block.id, { diceType: e.target.value })
                                  }
                                  className="flex-1 min-w-0 px-2 py-2 text-xs border vtt-border vtt-surface"
                                  title="Tipo de dado deste atributo"
                                >
                                  {ITEM_DICE_OPTIONS.map((opt) => (
                                    <option key={opt.id} value={opt.id}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>

                                <button
                                  type="button"
                                  onClick={() =>
                                    void onRollFromSheet({
                                      sheetName: activeSheet.name,
                                      label: block.label,
                                      formula: autoItemFormula,
                                      blocks: activeSheet.blocks,
                                      critMin: block.critMin ?? sheetDefaultCrit.critMin,
                                      critMultiplier:
                                        block.critMultiplier ?? sheetDefaultCrit.critMultiplier,
                                      fumbleMax: block.fumbleMax ?? sheetDefaultCrit.fumbleMax,
                                    })
                                  }
                                  className="px-3 py-2 text-xs font-semibold vtt-accent-btn flex items-center gap-1.5 whitespace-nowrap shrink-0"
                                >
                                  <Dices className="w-3.5 h-3.5" />
                                  Rolar
                                </button>
                              </div>

                              {block.valueFormula?.trim() && !isItemExpanded && (
                                <p className="text-[10px] font-mono vtt-accent-text truncate">
                                  Modificador Dinâmico: {block.valueFormula} ={' '}
                                  {(block.value ?? 0) >= 0
                                    ? `+${block.value ?? 0}`
                                    : block.value ?? 0}
                                </p>
                              )}

                              {rollPreview &&
                                (rollPreview.variables.length >= 2 || Boolean(block.formula)) && (
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] vtt-muted font-mono tabular-nums">
                                    <span className="font-semibold text-stone-800 dark:text-stone-200">
                                      Prévia: {rollPreview.simplifiedFormula}
                                    </span>
                                    {rollPreview.variables.length > 0 && (
                                      <span className="opacity-85">
                                        (
                                        {rollPreview.variables
                                          .map(
                                            (v) =>
                                              `${v.name} ${v.value >= 0 ? `+${v.value}` : v.value}`
                                          )
                                          .join(' · ')}
                                        )
                                      </span>
                                    )}
                                  </div>
                                )}

                              {isItemExpanded && (
                                <div className="space-y-2 pt-1.5 border-t vtt-border">
                                  <div className="space-y-1">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[10px] font-semibold vtt-muted">
                                        Modificador Dinâmico (calcula valor automaticamente)
                                      </span>
                                      <FormulaHelperPopover
                                        value={block.valueFormula || ''}
                                        onChange={(nextVal) =>
                                          updateBlock(block.id, { valueFormula: nextVal })
                                        }
                                        sheet={activeSheet}
                                        mode="derived"
                                        compact
                                      />
                                    </div>
                                    <FormulaAutocompleteInput
                                      value={block.valueFormula || ''}
                                      onChange={(nextVal) =>
                                        updateBlock(block.id, { valueFormula: nextVal })
                                      }
                                      sheet={activeSheet}
                                      campaignSystem={campaignSystem}
                                      mode="derived"
                                      placeholder="Ex: floor(({Força} - 10) / 2) ou 10 + {Agilidade} (deixe vazio p/ manual)"
                                      className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface font-mono"
                                    />
                                  </div>

                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-[10px] font-semibold vtt-muted">
                                      Fórmula de rolagem customizada
                                    </span>
                                    <FormulaHelperPopover
                                      value={block.formula || autoItemFormula}
                                      onChange={(nextVal) =>
                                        updateBlock(block.id, { formula: nextVal })
                                      }
                                      sheet={activeSheet}
                                      mode="roll"
                                      compact
                                    />
                                  </div>
                                  <FormulaAutocompleteInput
                                    value={block.formula || autoItemFormula}
                                    onChange={(nextVal) =>
                                      updateBlock(block.id, { formula: nextVal })
                                    }
                                    sheet={activeSheet}
                                    campaignSystem={campaignSystem}
                                    mode="roll"
                                    placeholder="Fórmula customizada (digite 'for', 'des', '4d6k3'...)..."
                                    className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface font-mono"
                                  />
                                  <div className="grid grid-cols-3 gap-1.5">
                                    <label className="space-y-0.5">
                                      <span className="text-[10px] vtt-muted">Margem Crítico</span>
                                      <input
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={block.critMin ?? sheetDefaultCrit.critMin}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            critMin: Number(e.target.value) || undefined,
                                          })
                                        }
                                        className="w-full px-2 py-1 text-xs border vtt-border vtt-surface text-center tabular-nums"
                                      />
                                    </label>
                                    <label className="space-y-0.5">
                                      <span className="text-[10px] vtt-muted">Falha Crítica</span>
                                      <input
                                        type="number"
                                        min={1}
                                        max={100}
                                        value={block.fumbleMax ?? sheetDefaultCrit.fumbleMax}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            fumbleMax: Number(e.target.value) || undefined,
                                          })
                                        }
                                        className="w-full px-2 py-1 text-xs border vtt-border vtt-surface text-center tabular-nums"
                                      />
                                    </label>
                                    <label className="space-y-0.5">
                                      <span className="text-[10px] vtt-muted">Vínculo VTT</span>
                                      <select
                                        value={block.vttRole || ''}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            vttRole: (e.target.value || undefined) as
                                              | SheetBlockVttRole
                                              | undefined,
                                          })
                                        }
                                        className="w-full px-1.5 py-1 text-xs border vtt-border vtt-surface"
                                      >
                                        <option value="">Padrão</option>
                                        <option value="ac">CA / Defesa</option>
                                        <option value="initiative">Iniciativa</option>
                                        <option value="none">Sem vínculo</option>
                                      </select>
                                    </label>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Universal Custom Item / Weapon / Ability linked to Chosen Attributes */}
                          {block.type === 'item' && (
                            <div className="space-y-2">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 text-[11px] vtt-muted flex-wrap">
                                  <span>
                                    Usa:{' '}
                                    <strong className="text-stone-900 dark:text-stone-100">
                                      {block.linkedAttribute || 'Dado puro'}
                                      {block.secondaryAttribute
                                        ? ` + ${block.secondaryAttribute}`
                                        : ''}
                                    </strong>
                                  </span>
                                  {block.bonus ? (
                                    <span>
                                      · Bônus{' '}
                                      <strong className="tabular-nums">
                                        {block.bonus > 0 ? `+${block.bonus}` : block.bonus}
                                      </strong>
                                    </span>
                                  ) : null}
                                  {(block.critMin || block.critMultiplier) && (
                                    <span className="font-mono text-[10px] vtt-accent-text">
                                      · Crít {block.critMin ?? 20}
                                      {(block.critMin ?? 20) < 20 ? '–20' : ''}
                                      {block.critMultiplier ? `/x${block.critMultiplier}` : ''}
                                    </span>
                                  )}
                                  <span className="font-mono text-[10px] tabular-nums">
                                    ({rollPreview ? rollPreview.simplifiedFormula : autoItemFormula})
                                  </span>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onRollFromSheet({
                                        sheetName: activeSheet.name,
                                        label: block.label,
                                        formula: autoItemFormula,
                                        blocks: activeSheet.blocks,
                                        critMin: block.critMin ?? sheetDefaultCrit.critMin,
                                        critMultiplier:
                                          block.critMultiplier ?? sheetDefaultCrit.critMultiplier,
                                        fumbleMax: block.fumbleMax ?? sheetDefaultCrit.fumbleMax,
                                      })
                                    }
                                    className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn flex items-center gap-1.5 whitespace-nowrap"
                                  >
                                    <Dices className="w-3.5 h-3.5" />
                                    Rolar
                                  </button>

                                  {block.damageFormula && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void onRollFromSheet({
                                          sheetName: activeSheet.name,
                                          label: `${block.label} (${block.damageLabel || 'Dano'})`,
                                          formula: block.damageFormula || '1d6',
                                          blocks: activeSheet.blocks,
                                          critMultiplier: block.critMultiplier,
                                        })
                                      }
                                      className="px-2.5 py-1.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle flex items-center gap-1 whitespace-nowrap"
                                    >
                                      <Zap className="w-3.5 h-3.5 vtt-accent-text" />
                                      {block.damageLabel || 'Dano'}
                                    </button>
                                  )}
                                </div>
                              </div>

                              {rollPreview &&
                                (rollPreview.variables.length >= 2 ||
                                  (rollPreview.variables.length >= 1 &&
                                    (block.bonus ?? 0) !== 0) ||
                                  (dmgPreview && dmgPreview.variables.length > 0)) && (
                                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10px] vtt-muted font-mono tabular-nums px-2 py-1 vtt-subtle/60 border vtt-border">
                                    <span>
                                      Soma:{' '}
                                      <strong className="text-stone-900 dark:text-stone-100">
                                        {rollPreview.simplifiedFormula}
                                      </strong>
                                      {rollPreview.variables.length > 0 && (
                                        <>
                                          {' '}
                                          (
                                          {rollPreview.variables
                                            .map(
                                              (v) =>
                                                `${v.name} ${v.value >= 0 ? `+${v.value}` : v.value}`
                                            )
                                            .join(' + ')}
                                          {block.bonus
                                            ? ` ${block.bonus > 0 ? `+ ${block.bonus}` : `- ${Math.abs(block.bonus)}`}`
                                            : ''}
                                          )
                                        </>
                                      )}
                                    </span>
                                    {dmgPreview && dmgPreview.variables.length > 0 && (
                                      <span>
                                        · {block.damageLabel || 'Dano'}:{' '}
                                        <strong className="text-stone-900 dark:text-stone-100">
                                          {dmgPreview.simplifiedFormula}
                                        </strong>
                                      </span>
                                    )}
                                  </div>
                                )}

                              {block.text && !isItemExpanded && (
                                <p className="text-[11px] vtt-muted leading-relaxed">
                                  {block.text}
                                </p>
                              )}

                              {isItemExpanded && (
                                <div className="pt-2 border-t vtt-border space-y-2">
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <label className="space-y-0.5">
                                      <span className="text-[10px] vtt-muted">Atributo Principal</span>
                                      <select
                                        value={block.linkedAttribute || ''}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            linkedAttribute: e.target.value,
                                          })
                                        }
                                        className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface"
                                      >
                                        <option value="">Sem atributo</option>
                                        {sheetAttributes.map((attr) => (
                                          <option key={attr.id} value={attr.label}>
                                            {attr.label} ({attr.value ?? 0})
                                          </option>
                                        ))}
                                      </select>
                                    </label>

                                    <label className="space-y-0.5">
                                      <span className="text-[10px] vtt-muted">2º Atributo (opc.)</span>
                                      <select
                                        value={block.secondaryAttribute || ''}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            secondaryAttribute: e.target.value,
                                          })
                                        }
                                        className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface"
                                      >
                                        <option value="">Nenhum</option>
                                        {sheetAttributes.map((attr) => (
                                          <option key={attr.id} value={attr.label}>
                                            + {attr.label} ({attr.value ?? 0})
                                          </option>
                                        ))}
                                      </select>
                                    </label>
                                  </div>

                                  <div className="grid grid-cols-3 gap-1.5">
                                    <label className="col-span-2 space-y-0.5">
                                      <span className="text-[10px] vtt-muted">Dado</span>
                                      <select
                                        value={block.diceType || '1d20'}
                                        onChange={(e) =>
                                          updateBlock(block.id, { diceType: e.target.value })
                                        }
                                        className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface"
                                      >
                                        {ITEM_DICE_OPTIONS.map((opt) => (
                                          <option key={opt.id} value={opt.id}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                    </label>

                                    <label className="space-y-0.5">
                                      <span className="text-[10px] vtt-muted">Bônus</span>
                                      <input
                                        type="number"
                                        value={block.bonus ?? 0}
                                        onChange={(e) =>
                                          updateBlock(block.id, { bonus: Number(e.target.value) })
                                        }
                                        className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface text-center tabular-nums"
                                      />
                                    </label>
                                  </div>

                                  <div className="space-y-1">
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] vtt-muted">
                                        Fórmula de Dano / Efeito
                                      </span>
                                      {sheetAttributes.length > 0 && (
                                        <div className="flex items-center gap-1">
                                          {sheetAttributes.slice(0, 3).map((a) => (
                                            <button
                                              key={a.id}
                                              type="button"
                                              onClick={() =>
                                                updateBlock(block.id, {
                                                  damageFormula: block.damageFormula
                                                    ? `${block.damageFormula} + {${a.label}}`
                                                    : `1d8 + {${a.label}}`,
                                                })
                                              }
                                              className="px-1.5 py-0.5 text-[10px] border vtt-border vtt-surface"
                                            >
                                              + {a.label}
                                            </button>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-1.5">
                                      <label className="space-y-0.5">
                                        <span className="text-[10px] vtt-muted">Margem Crítico</span>
                                        <select
                                          value={block.critMin ?? sheetDefaultCrit.critMin}
                                          onChange={(e) =>
                                            updateBlock(block.id, {
                                              critMin: Number(e.target.value),
                                            })
                                          }
                                          className="w-full px-2 py-1 text-xs border vtt-border vtt-surface"
                                        >
                                          <option value={20}>20 (Padrão)</option>
                                          <option value={19}>19–20</option>
                                          <option value={18}>18–20</option>
                                          <option value={17}>17–20</option>
                                          <option value={16}>16–20</option>
                                          <option value={15}>15–20</option>
                                        </select>
                                      </label>
                                      <label className="space-y-0.5">
                                        <span className="text-[10px] vtt-muted">Multiplicador</span>
                                        <select
                                          value={block.critMultiplier ?? 2}
                                          onChange={(e) =>
                                            updateBlock(block.id, {
                                              critMultiplier: Number(e.target.value),
                                            })
                                          }
                                          className="w-full px-2 py-1 text-xs border vtt-border vtt-surface"
                                        >
                                          <option value={2}>x2</option>
                                          <option value={3}>x3</option>
                                          <option value={4}>x4</option>
                                        </select>
                                      </label>
                                    </div>

                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] vtt-muted">
                                          Fórmula de Ataque / Teste
                                        </span>
                                        <FormulaHelperPopover
                                          value={block.formula || autoItemFormula}
                                          onChange={(nextVal) =>
                                            updateBlock(block.id, { formula: nextVal })
                                          }
                                          sheet={activeSheet}
                                          mode="roll"
                                          compact
                                        />
                                      </div>
                                      <FormulaAutocompleteInput
                                        value={block.formula || autoItemFormula}
                                        onChange={(nextVal) =>
                                          updateBlock(block.id, { formula: nextVal })
                                        }
                                        sheet={activeSheet}
                                        campaignSystem={campaignSystem}
                                        mode="roll"
                                        placeholder="Ex: 1d20 + {Força} + {Proficiência} ou 2d20k1"
                                        className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface font-mono"
                                      />
                                    </div>

                                    <div className="space-y-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] vtt-muted">
                                          Fórmula de Dano / Efeito
                                        </span>
                                        <FormulaHelperPopover
                                          value={block.damageFormula || ''}
                                          onChange={(nextVal) =>
                                            updateBlock(block.id, { damageFormula: nextVal })
                                          }
                                          sheet={activeSheet}
                                          mode="roll"
                                          compact
                                        />
                                      </div>
                                      <FormulaAutocompleteInput
                                        value={block.damageFormula || ''}
                                        onChange={(nextVal) =>
                                          updateBlock(block.id, { damageFormula: nextVal })
                                        }
                                        sheet={activeSheet}
                                        campaignSystem={campaignSystem}
                                        mode="roll"
                                        placeholder="Ex: 1d8 + {Força} [Cortante]"
                                        className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface font-mono"
                                      />
                                    </div>
                                  </div>

                                  <input
                                    type="text"
                                    value={block.text || ''}
                                    onChange={(e) =>
                                      updateBlock(block.id, { text: e.target.value })
                                    }
                                    placeholder="Descrição ou propriedades do item..."
                                    className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Counter / Checkbox Slots */}
                          {block.type === 'counter' && (
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {Array.from({
                                  length: Math.min(20, Math.max(1, block.maxCount || 5)),
                                }).map((_, i) => {
                                  const filled = i < (block.count || 0);
                                  return (
                                    <button
                                      key={i}
                                      type="button"
                                      onClick={() =>
                                        updateBlock(block.id, {
                                          count:
                                            filled && i === (block.count || 0) - 1 ? i : i + 1,
                                        })
                                      }
                                      className={`w-6 h-6 border transition-colors ${
                                        filled
                                          ? 'vtt-accent-btn border-transparent'
                                          : 'vtt-surface vtt-border'
                                      }`}
                                      aria-label={`Marcador ${i + 1}`}
                                    />
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-1 text-[11px] vtt-muted tabular-nums">
                                <span>
                                  {block.count || 0}/{block.maxCount || 5}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, {
                                      maxCount: Math.max(1, (block.maxCount || 5) - 1),
                                    })
                                  }
                                  className="px-1.5 py-0.5 border vtt-border"
                                >
                                  -
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(block.id, {
                                      maxCount: Math.min(20, (block.maxCount || 5) + 1),
                                    })
                                  }
                                  className="px-1.5 py-0.5 border vtt-border"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Checklist / Named Trackers (Conditions, Spell Slots, Ammo) */}
                          {block.type === 'checklist' && (
                            <div className="space-y-2">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {(block.checklistItems || []).map((item) => (
                                  <div
                                    key={item.id}
                                    className={`px-2 py-1.5 border flex items-center justify-between gap-2 ${
                                      item.checked
                                        ? 'vtt-subtle border-amber-500/60'
                                        : 'vtt-surface vtt-border'
                                    }`}
                                  >
                                    <label className="flex items-center gap-2 text-xs cursor-pointer flex-1 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={item.checked}
                                        onChange={(e) => {
                                          const nextItems = (block.checklistItems || []).map(
                                            (it) =>
                                              it.id === item.id
                                                ? { ...it, checked: e.target.checked }
                                                : it
                                          );
                                          updateBlock(block.id, { checklistItems: nextItems });
                                        }}
                                        className="accent-amber-600 shrink-0"
                                      />
                                      <span
                                        className={`truncate ${
                                          item.checked ? 'line-through opacity-75' : ''
                                        }`}
                                      >
                                        {item.label}
                                      </span>
                                    </label>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextItems = (block.checklistItems || []).filter(
                                          (it) => it.id !== item.id
                                        );
                                        updateBlock(block.id, { checklistItems: nextItems });
                                      }}
                                      className="p-0.5 vtt-muted hover:text-red-500 shrink-0"
                                      aria-label={`Remover ${item.label}`}
                                    >
                                      <X className="w-3 h-3" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={newChecklistLabelByBlock[block.id] || ''}
                                  onChange={(e) =>
                                    setNewChecklistLabelByBlock((prev) => ({
                                      ...prev,
                                      [block.id]: e.target.value,
                                    }))
                                  }
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      const val = (
                                        newChecklistLabelByBlock[block.id] || ''
                                      ).trim();
                                      if (!val) return;
                                      const nextItems = [
                                        ...(block.checklistItems || []),
                                        {
                                          id: `chk_${Date.now().toString(36)}_${Math.random()
                                            .toString(36)
                                            .slice(2, 5)}`,
                                          label: val,
                                          checked: false,
                                        },
                                      ];
                                      updateBlock(block.id, { checklistItems: nextItems });
                                      setNewChecklistLabelByBlock((prev) => ({
                                        ...prev,
                                        [block.id]: '',
                                      }));
                                    }
                                  }}
                                  placeholder="Nova condição, magia ou item de caixa..."
                                  className="flex-1 px-2 py-1 text-xs border vtt-border vtt-surface"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const val = (newChecklistLabelByBlock[block.id] || '').trim();
                                    if (!val) return;
                                    const nextItems = [
                                      ...(block.checklistItems || []),
                                      {
                                        id: `chk_${Date.now().toString(36)}_${Math.random()
                                          .toString(36)
                                          .slice(2, 5)}`,
                                        label: val,
                                        checked: false,
                                      },
                                    ];
                                    updateBlock(block.id, { checklistItems: nextItems });
                                    setNewChecklistLabelByBlock((prev) => ({
                                      ...prev,
                                      [block.id]: '',
                                    }));
                                  }}
                                  className="px-2.5 py-1 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle whitespace-nowrap"
                                >
                                  + Caixa
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Interactive RPG Table (with Clickable Dice Formula Cells) */}
                          {block.type === 'table' && (
                            <div className="space-y-2 overflow-x-auto">
                              <table className="w-full text-xs border-collapse border vtt-border">
                                <thead>
                                  <tr className="vtt-subtle">
                                    {(block.tableHeaders || ['Nome', 'Rolagem', 'Notas']).map(
                                      (hdr, colIdx) => (
                                        <th
                                          key={colIdx}
                                          className="border vtt-border p-1.5 text-left"
                                        >
                                          <input
                                            type="text"
                                            value={hdr}
                                            onChange={(e) => {
                                              const nextHeaders = [
                                                ...(block.tableHeaders || [
                                                  'Nome',
                                                  'Rolagem',
                                                  'Notas',
                                                ]),
                                              ];
                                              nextHeaders[colIdx] = e.target.value;
                                              updateBlock(block.id, {
                                                tableHeaders: nextHeaders,
                                              });
                                            }}
                                            className="w-full font-bold bg-transparent text-[11px] uppercase tracking-wider"
                                          />
                                        </th>
                                      )
                                    )}
                                    <th className="border vtt-border p-1 w-7" />
                                  </tr>
                                </thead>
                                <tbody>
                                  {(block.tableRows || []).map((row, rowIdx) => (
                                    <tr key={rowIdx} className="vtt-surface">
                                      {(block.tableHeaders || ['Nome', 'Rolagem', 'Notas']).map(
                                        (_, colIdx) => {
                                          const cellVal = row[colIdx] || '';
                                          const cellDice = tokenizeTextWithInlineDice(
                                            cellVal
                                          ).find((s) => s.type === 'roll') as
                                            | {
                                                type: 'roll';
                                                formula: string;
                                                label?: string;
                                              }
                                            | undefined;
                                          return (
                                            <td
                                              key={colIdx}
                                              className="border vtt-border p-1.5 align-middle"
                                            >
                                              <div className="flex items-center gap-1">
                                                <input
                                                  type="text"
                                                  value={cellVal}
                                                  onChange={(e) => {
                                                    const nextRows = (
                                                      block.tableRows || []
                                                    ).map((r, rIdx) => {
                                                      if (rIdx !== rowIdx) return r;
                                                      const copy = [...r];
                                                      copy[colIdx] = e.target.value;
                                                      return copy;
                                                    });
                                                    updateBlock(block.id, {
                                                      tableRows: nextRows,
                                                    });
                                                  }}
                                                  placeholder="Texto ou 1d20+{Força}..."
                                                  className="flex-1 min-w-[70px] bg-transparent text-xs"
                                                />
                                                {cellDice && (
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      void onRollFromSheet({
                                                        sheetName: activeSheet.name,
                                                        label:
                                                          row[0]?.trim() ||
                                                          cellDice.label ||
                                                          block.label,
                                                        formula: cellDice.formula,
                                                        blocks: activeSheet.blocks,
                                                        critMin: sheetDefaultCrit.critMin,
                                                        critMultiplier:
                                                          sheetDefaultCrit.critMultiplier,
                                                        fumbleMax: sheetDefaultCrit.fumbleMax,
                                                      })
                                                    }
                                                    className="px-1.5 py-0.5 text-[10px] font-mono font-semibold vtt-accent-btn inline-flex items-center gap-1 shrink-0"
                                                    title={`Rolar ${cellDice.formula}`}
                                                  >
                                                    <Dices className="w-3 h-3" />
                                                    <span>Rolar</span>
                                                  </button>
                                                )}
                                              </div>
                                            </td>
                                          );
                                        }
                                      )}
                                      <td className="border vtt-border p-1 text-center">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const nextRows = (block.tableRows || []).filter(
                                              (_, rIdx) => rIdx !== rowIdx
                                            );
                                            updateBlock(block.id, { tableRows: nextRows });
                                          }}
                                          className="p-0.5 vtt-muted hover:text-red-500"
                                          aria-label="Remover linha"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cols = (
                                      block.tableHeaders || ['Nome', 'Rolagem', 'Notas']
                                    ).length;
                                    const nextRows = [
                                      ...(block.tableRows || []),
                                      Array.from({ length: cols }, () => ''),
                                    ];
                                    updateBlock(block.id, { tableRows: nextRows });
                                  }}
                                  className="px-2.5 py-1 text-[11px] font-semibold border vtt-border vtt-surface hover:vtt-subtle"
                                >
                                  + Linha
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const curHeaders = block.tableHeaders || [
                                      'Nome',
                                      'Rolagem',
                                      'Notas',
                                    ];
                                    if (curHeaders.length >= 6) return;
                                    const nextHeaders = [
                                      ...curHeaders,
                                      `Coluna ${curHeaders.length + 1}`,
                                    ];
                                    const nextRows = (block.tableRows || []).map((r) => [
                                      ...r,
                                      '',
                                    ]);
                                    updateBlock(block.id, {
                                      tableHeaders: nextHeaders,
                                      tableRows: nextRows,
                                    });
                                  }}
                                  className="px-2.5 py-1 text-[11px] border vtt-border vtt-surface hover:vtt-subtle"
                                >
                                  + Coluna
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Callout / Highlight Box with Inline Clickable Dice */}
                          {block.type === 'callout' && (
                            <div
                              className={`p-2.5 border-l-4 space-y-2 ${
                                block.calloutTone === 'crimson'
                                  ? 'border-l-red-500 bg-red-500/10'
                                  : block.calloutTone === 'emerald'
                                    ? 'border-l-emerald-500 bg-emerald-500/10'
                                    : block.calloutTone === 'sky'
                                      ? 'border-l-sky-500 bg-sky-500/10'
                                      : block.calloutTone === 'neutral'
                                        ? 'border-l-stone-400 vtt-subtle'
                                        : 'border-l-amber-500 bg-amber-500/10'
                              }`}
                            >
                              {isItemExpanded && (
                                <div className="flex items-center gap-1.5 pb-1">
                                  <span className="text-[10px] vtt-muted">Cor do destaque:</span>
                                  {(
                                    [
                                      ['amber', 'Âmbar'],
                                      ['crimson', 'Carmesim'],
                                      ['emerald', 'Esmeralda'],
                                      ['sky', 'Azul'],
                                      ['neutral', 'Neutro'],
                                    ] as Array<[SheetCalloutTone, string]>
                                  ).map(([toneId, toneLabel]) => (
                                    <button
                                      key={toneId}
                                      type="button"
                                      onClick={() =>
                                        updateBlock(block.id, { calloutTone: toneId })
                                      }
                                      className={`px-2 py-0.5 text-[10px] border ${
                                        (block.calloutTone || 'amber') === toneId
                                          ? 'vtt-accent-btn border-transparent'
                                          : 'vtt-border vtt-surface'
                                      }`}
                                    >
                                      {toneLabel}
                                    </button>
                                  ))}
                                </div>
                              )}
                              <textarea
                                value={block.text || ''}
                                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                                rows={2}
                                placeholder="Destaque regras, talentos, passivas ou rolagens como [1d20 + {Força}]..."
                                className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface/80 resize-y leading-relaxed"
                              />
                              {renderTextWithInlineDiceChips(block.text || '', block.label)}
                            </div>
                          )}

                          {/* Free Document Text with Clickable Inline Dice Formulas */}
                          {block.type === 'text' && (
                            <div className="space-y-1.5">
                              <textarea
                                value={block.text || ''}
                                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                                rows={isA4View ? 4 : 3}
                                placeholder="Escreva habilidades, história ou insira fórmulas como [1d20 + {Força}] ou 2d6 + 3 para criar botões de rolagem..."
                                className="w-full px-2.5 py-2 text-xs border vtt-border vtt-surface resize-y leading-relaxed"
                              />
                              {renderTextWithInlineDiceChips(block.text || '', block.label)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {/* Collapsible Add Block Sub-menu (Quest Portal Document & RPG Widgets) */}
        <div className="border-t vtt-border pt-3 space-y-2.5">
          <button
            type="button"
            onClick={() => setShowAddBlockMenu((v) => !v)}
            className="w-full py-2.5 px-3 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-between"
          >
            <span className="flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 vtt-accent-text" />
              Adicionar elemento ou widget na ficha
              {activeSectionTab !== 'all' ? ` (em ${activeSectionTab})` : ''}
            </span>
            {showAddBlockMenu ? (
              <ChevronDown className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {showAddBlockMenu && (
            <div className="p-3 border vtt-border vtt-canvas space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider vtt-muted">
                  Inserir na aba / seção:
                </span>
                <input
                  type="text"
                  value={
                    addBlockTargetSection ||
                    (activeSectionTab !== 'all' ? activeSectionTab : '')
                  }
                  onChange={(e) => setAddBlockTargetSection(e.target.value)}
                  placeholder="Automático (ou digite nome da seção)..."
                  className="px-2 py-1 text-xs border vtt-border vtt-surface w-48"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => addBlock('item')}
                  className="py-2 px-2.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Swords className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Botão de Rolagem / Ação</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('attribute')}
                  className="py-2 px-2.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Sparkles className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Atributo / Mod. Dinâmico</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('bar')}
                  className="py-2 px-2.5 text-xs border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Plus className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Barra (Vida / Mana / SAN)</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('checklist')}
                  className="py-2 px-2.5 text-xs border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Check className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Caixas de Seleção / Slots</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('counter')}
                  className="py-2 px-2.5 text-xs border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Plus className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Contador / Munição</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('table')}
                  className="py-2 px-2.5 text-xs border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Layers className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Tabela Interativa</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('callout')}
                  className="py-2 px-2.5 text-xs border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Zap className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Caixa de Destaque</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('divider')}
                  className="py-2 px-2.5 text-xs border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-start gap-1.5 text-left"
                >
                  <Minus className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Divisor de Subseção</span>
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('text')}
                  className="col-span-2 py-2 px-2.5 text-xs border vtt-border vtt-surface hover:vtt-subtle flex items-center justify-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span>+ Texto & Notas com Fórmulas Clicáveis</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Sheet selector + Fullscreen A4 + Create button */}
      <div className="p-3 border-b vtt-border flex items-center gap-1.5 vtt-subtle">
        <select
          value={activeSheet?.id || ''}
          onChange={(e) => setSelectedId(e.target.value)}
          className="flex-1 px-2.5 py-2 text-xs border vtt-border vtt-surface min-w-0"
          aria-label="Selecionar ficha"
        >
          {sheets.length === 0 && <option value="">Nenhuma ficha criada</option>}
          {sheets.map((s) => {
            const visLabel =
              s.visibility === 'claimable'
                ? ' [Reivindicável]'
                : s.visibility === 'public'
                  ? ' [Pública]'
                  : s.visibility === 'gm_hidden'
                    ? ' [Oculta]'
                    : '';
            const ownerSuffix =
              s.ownerName && s.ownerUid !== currentUserUid ? ` (${s.ownerName})` : '';
            return (
              <option key={s.id} value={s.id}>
                {s.name}
                {s.templateId ? ` · ${s.templateId}` : ''}
                {visLabel}
                {ownerSuffix}
              </option>
            );
          })}
        </select>
        {activeSheet && onProjectToTv && (
          <button
            type="button"
            onClick={() => onProjectToTv(activeSheet)}
            className="px-2.5 py-2 text-xs font-semibold border vtt-border vtt-surface hover:vtt-canvas flex items-center gap-1 whitespace-nowrap shrink-0"
            title="Apresentar personagem na TV com animação estilo JRPG"
          >
            <Monitor className="w-3.5 h-3.5 vtt-accent-text" />
            <span>TV</span>
          </button>
        )}
        {activeSheet && (
          <button
            type="button"
            onClick={() => setShowA4Modal(true)}
            className="px-2.5 py-2 text-xs font-semibold border vtt-border vtt-surface hover:vtt-canvas flex items-center gap-1 whitespace-nowrap shrink-0"
            title="Abrir ficha completa em tamanho folha A4"
          >
            <Maximize2 className="w-3.5 h-3.5 vtt-accent-text" />
            <span>A4</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            setNewCreationTab('scratch');
            setShowNewDrawer((v) => !v);
          }}
          className="px-2.5 py-2 text-xs font-semibold vtt-accent-btn flex items-center gap-1 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Nova
        </button>
      </div>

      {/* Universal Custom RPG Sheet Builder, Personal Vault, Shareable Templates & PDF Importer Drawer */}
      {showNewDrawer && (
        <div className="p-3.5 border-b vtt-border vtt-canvas space-y-3 overflow-y-auto max-h-[82vh]">
          {/* Clean 4-Tab Bar (Default: Criar do Zero) */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 flex-1">
              <button
                type="button"
                onClick={() => setNewCreationTab('scratch')}
                className={`px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap flex items-center gap-1 ${
                  newCreationTab === 'scratch'
                    ? 'vtt-accent-btn border-transparent'
                    : 'vtt-border vtt-surface vtt-muted hover:opacity-100'
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>Criar do Zero</span>
              </button>
              {!isOutOfSessionVault && (
                <button
                  type="button"
                  onClick={() => setNewCreationTab('personal')}
                  className={`px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap flex items-center gap-1 ${
                    newCreationTab === 'personal'
                      ? 'vtt-accent-btn border-transparent'
                      : 'vtt-border vtt-surface vtt-muted hover:opacity-100'
                  }`}
                >
                  <BookmarkPlus className="w-3 h-3" />
                  <span>Meus Personagens ({personalCharacters.length})</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setNewCreationTab('templates')}
                className={`px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap flex items-center gap-1 ${
                  newCreationTab === 'templates'
                    ? 'vtt-accent-btn border-transparent'
                    : 'vtt-border vtt-surface vtt-muted hover:opacity-100'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>
                  Modelos ({campaignTemplates.length + dedupedLocalTemplates.length})
                </span>
              </button>
              <button
                type="button"
                onClick={() => setNewCreationTab('pdf')}
                className={`px-2.5 py-1.5 text-[11px] font-semibold border whitespace-nowrap flex items-center gap-1 ${
                  newCreationTab === 'pdf'
                    ? 'vtt-accent-btn border-transparent'
                    : 'vtt-border vtt-surface vtt-muted hover:opacity-100'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                <span>Ler PDF</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowNewDrawer(false)}
              className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100 shrink-0"
              aria-label="Fechar"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* TAB 1 (DEFAULT): CRIAR DO ZERO */}
          {newCreationTab === 'scratch' && (
            <form onSubmit={handleCreateBlank} className="space-y-3 border vtt-border vtt-surface p-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs font-bold font-typewriter">
                    Criar Ficha do Zero (Editor Visual Personalizável)
                  </p>
                  <p className="text-[11px] vtt-muted leading-snug">
                    Monte sua ficha livremente bloco a bloco, com abas próprias, fórmulas clicáveis e vínculo com a mesa.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold">Nome do Personagem *</span>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    maxLength={100}
                    placeholder="Ex: Kaelen, Investigador..."
                    className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold">Sistema ou Subtítulo</span>
                  <input
                    type="text"
                    value={newSystem}
                    onChange={(e) => setNewSystem(e.target.value)}
                    maxLength={80}
                    placeholder="Ex: Sistema Próprio, Ordem, D&D..."
                    className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                  />
                </label>
              </div>

              {/* Scratch Mode Switcher: Em Branco (Do Zero) vs. Com Estrutura Base */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold block">Ponto de Partida</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setScratchStructureMode('empty')}
                    className={`p-2.5 text-left border transition-colors ${
                      scratchStructureMode === 'empty'
                        ? 'vtt-accent-btn border-transparent'
                        : 'vtt-canvas vtt-border'
                    }`}
                  >
                    <p className="text-xs font-semibold">Em Branco (Criar do Zero)</p>
                    <p
                      className={`text-[10px] leading-snug ${
                        scratchStructureMode === 'empty' ? 'opacity-90' : 'vtt-muted'
                      }`}
                    >
                      Cria suas abas personalizadas para você adicionar cada bloco, texto, tabela e atributo do seu jeito.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScratchStructureMode('guided')}
                    className={`p-2.5 text-left border transition-colors ${
                      scratchStructureMode === 'guided'
                        ? 'vtt-accent-btn border-transparent'
                        : 'vtt-canvas vtt-border'
                    }`}
                  >
                    <p className="text-xs font-semibold">Com Atributos Pré-Configurados</p>
                    <p
                      className={`text-[10px] leading-snug ${
                        scratchStructureMode === 'guided' ? 'opacity-90' : 'vtt-muted'
                      }`}
                    >
                      Inicia já com atributos roláveis e tipo de dado principal (d20, d100, pool de dados).
                    </p>
                  </button>
                </div>
              </div>

              {scratchStructureMode === 'empty' ? (
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold">
                    Abas / Seções Iniciais da Ficha (separadas por vírgula)
                  </span>
                  <input
                    type="text"
                    value={scratchSectionsCsv}
                    onChange={(e) => setScratchSectionsCsv(e.target.value)}
                    placeholder="Atributos, Combate, Inventário, História"
                    className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                  />
                  <span className="text-[10px] vtt-muted block">
                    Você poderá criar novas abas, renomear categorias e adicionar widgets a qualquer momento.
                  </span>
                </label>
              ) : (
                <div className="space-y-2.5 pt-1">
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-semibold block">
                      Como funcionam os dados do seu sistema?
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {SYSTEM_DICE_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setNewSystemPreset(preset.id);
                            if (preset.id === '1d100') {
                              setNewAttrsCsv('Força, Destreza, Inteligência, Poder, Investigação');
                            }
                          }}
                          className={`p-2 text-left border transition-colors ${
                            newSystemPreset === preset.id
                              ? 'vtt-accent-btn border-transparent'
                              : 'vtt-canvas vtt-border'
                          }`}
                        >
                          <p className="text-[11px] font-semibold">{preset.label}</p>
                          <p
                            className={`text-[10px] truncate ${
                              newSystemPreset === preset.id ? 'opacity-90' : 'vtt-muted'
                            }`}
                          >
                            {preset.shortDesc}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold">
                      Atributos iniciais (separados por vírgula)
                    </span>
                    <input
                      type="text"
                      value={newAttrsCsv}
                      onChange={(e) => setNewAttrsCsv(e.target.value)}
                      placeholder="Força, Agilidade, Intelecto, Vigor, Presença"
                      className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                    />
                  </label>
                </div>
              )}

              {/* Visibility & Player Binding (when inside a campaign session) */}
              {!isOutOfSessionVault && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t vtt-border">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-semibold">Visibilidade da Ficha</span>
                    <select
                      value={newInitialVisibility}
                      onChange={(e) =>
                        setNewInitialVisibility(e.target.value as SheetVisibility)
                      }
                      className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-canvas"
                    >
                      <option value="private">Privada (Só Dono e Mestre)</option>
                      <option value="public">Pública para o Grupo</option>
                      {isGM && (
                        <option value="claimable">
                          Reivindicável (Claimable — Jogadores podem pegar)
                        </option>
                      )}
                      {isGM && (
                        <option value="gm_hidden">Oculta (Somente Mestre / NPC Secreto)</option>
                      )}
                    </select>
                  </label>

                  {isGM && campaignMembers.length > 0 && (
                    <label className="block space-y-1">
                      <span className="text-[11px] font-semibold">Vincular a Jogador</span>
                      <select
                        value={newAssignedPlayerUid}
                        onChange={(e) => setNewAssignedPlayerUid(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-canvas"
                      >
                        <option value="">Mestre / Sem vínculo fixo</option>
                        {campaignMembers.map((m) => (
                          <option key={m.uid} value={m.uid}>
                            {m.displayName} ({m.role === 'gm' ? 'Mestre' : 'Jogador'})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                {activeSheet ? (
                  <button
                    type="button"
                    onClick={() => void handleDuplicateCurrent()}
                    className="px-3 py-1.5 text-xs border vtt-border vtt-canvas flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Duplicar ficha atual
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewDrawer(false)}
                    className="px-3 py-1.5 text-xs border vtt-border"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={!newName.trim() || importingPdf}
                    className="px-4 py-1.5 text-xs font-semibold vtt-accent-btn disabled:opacity-50"
                  >
                    {scratchStructureMode === 'empty'
                      ? 'Criar Ficha do Zero'
                      : 'Criar com Estrutura'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* TAB 2: MEUS PERSONAGENS (OUT-OF-SESSION VAULT) */}
          {newCreationTab === 'personal' && !isOutOfSessionVault && (
            <div className="border vtt-border vtt-surface p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold font-typewriter">
                    Meus Personagens (Criados Fora da Sessão)
                  </p>
                  <p className="text-[11px] vtt-muted leading-snug">
                    Traga personagens que você criou no Lobby ou salvou de outras campanhas direto para esta sessão.
                  </p>
                </div>
              </div>

              {personalCharacters.length === 0 ? (
                <div className="p-4 border vtt-border vtt-canvas text-center space-y-1.5">
                  <p className="text-xs font-semibold">Nenhum personagem salvo fora de sessão</p>
                  <p className="text-[11px] vtt-muted">
                    Você pode criar personagens no Lobby antes da sessão começar ou clicar em{' '}
                    <strong>Salvar em Meus Personagens</strong> em qualquer ficha ativa.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {personalCharacters.map((char) => (
                    <div
                      key={char.id}
                      className="p-2.5 border vtt-border vtt-canvas flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{char.name}</p>
                        <p className="text-[10px] vtt-muted truncate">
                          {char.subtitle || 'Sem classe'} · {char.templateId || 'Sistema Livre'} ·{' '}
                          {char.blocks.length} elementos
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleImportPersonalCharacterToSession(char)}
                        className="px-3 py-1.5 text-[11px] font-semibold vtt-accent-btn whitespace-nowrap shrink-0"
                      >
                        Trazer para a Mesa
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MODELOS PRONTOS & TEMPLATES COMPARTILHÁVEIS */}
          {newCreationTab === 'templates' && (
            <div className="border vtt-border vtt-surface p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <p className="text-xs font-bold font-typewriter">
                    Modelos Prontos da Mesa & Sistemas Salvos
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowImportTemplateBox((v) => !v)}
                  className="px-2 py-1 text-[11px] border vtt-border vtt-canvas flex items-center gap-1 whitespace-nowrap"
                >
                  <Upload className="w-3 h-3" />
                  {showImportTemplateBox ? 'Fechar importação' : 'Importar código / .json'}
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-[10px] font-semibold vtt-muted">
                  Nome do Personagem ao usar modelo (opcional)
                </span>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={100}
                  placeholder="Deixe em branco para usar o nome padrão do modelo..."
                  className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-canvas"
                />
              </label>

              {showImportTemplateBox && (
                <div className="p-2.5 border vtt-border vtt-canvas space-y-2">
                  <p className="text-[11px] vtt-muted leading-snug">
                    Cole um código <span className="font-mono">FOLIO-TPL:...</span> recebido de outro usuário ou carregue um arquivo <span className="font-mono">.json</span>.
                  </p>
                  <textarea
                    value={importTemplateText}
                    onChange={(e) => setImportTemplateText(e.target.value)}
                    rows={3}
                    placeholder="Cole aqui o código FOLIO-TPL:... ou JSON do modelo"
                    className="w-full px-2.5 py-1.5 text-[11px] font-mono border vtt-border vtt-surface resize-y"
                  />
                  {onSaveCampaignTemplate && (
                    <label className="flex items-center gap-2 text-[11px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={importShareWithCampaign}
                        onChange={(e) => setImportShareWithCampaign(e.target.checked)}
                        className="accent-amber-600"
                      />
                      <span>Também compartilhar com os jogadores desta campanha</span>
                    </label>
                  )}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label className="px-2.5 py-1 text-[11px] border vtt-border vtt-surface cursor-pointer flex items-center gap-1 whitespace-nowrap">
                      <FileUp className="w-3 h-3" />
                      Carregar .json
                      <input
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={(e) => {
                          void handleImportTemplateJsonFile(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={!importTemplateText.trim()}
                      onClick={() => void handleImportTemplateSubmit()}
                      className="px-3 py-1 text-xs font-semibold vtt-accent-btn disabled:opacity-50 whitespace-nowrap"
                    >
                      Importar Modelo
                    </button>
                  </div>
                </div>
              )}

              {campaignTemplates.length === 0 && dedupedLocalTemplates.length === 0 ? (
                <p className="text-[11px] vtt-muted leading-relaxed">
                  Nenhum modelo salvo ainda. Monte uma ficha do zero e clique em <strong>Virar Template</strong> na barra da ficha para transformá-la em um modelo reutilizável.
                </p>
              ) : (
                <div className="space-y-2">
                  {campaignTemplates.map((tpl) => {
                    const canDelete =
                      Boolean(onDeleteCampaignTemplate) &&
                      (canManageCampaignTemplates ||
                        (Boolean(currentUserUid) && tpl.creatorUid === currentUserUid));
                    return (
                      <div
                        key={tpl.id}
                        className="p-2.5 border vtt-border vtt-canvas flex flex-col gap-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-bold truncate">{tpl.name}</p>
                            <p className="text-[10px] vtt-muted truncate">
                              Da campanha · {tpl.systemName} · por {tpl.creatorName} ·{' '}
                              {tpl.blocks.length} blocos
                            </p>
                            {tpl.description && (
                              <p className="text-[10px] vtt-muted mt-0.5 line-clamp-2">
                                {tpl.description}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => void handleCopyTemplateCode(tpl)}
                              className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100"
                              title="Copiar código para outra campanha"
                            >
                              {copiedTemplateId === tpl.id ? (
                                <Check className="w-3 h-3 text-emerald-500" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadTemplateJson(tpl)}
                              className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100"
                              title="Baixar arquivo .json do template"
                            >
                              <Download className="w-3 h-3" />
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => void onDeleteCampaignTemplate?.(tpl.id)}
                                className="p-1.5 border vtt-border vtt-surface vtt-muted hover:text-red-500"
                                title="Remover modelo da campanha"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={creatingFromTemplateId === tpl.id}
                              onClick={() => void handleCreateSheetFromTemplate(tpl)}
                              className="px-2.5 py-1 text-[11px] font-semibold vtt-accent-btn disabled:opacity-50 whitespace-nowrap"
                            >
                              {creatingFromTemplateId === tpl.id ? 'Criando...' : 'Usar modelo'}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {dedupedLocalTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="p-2.5 border vtt-border vtt-canvas flex flex-col gap-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold truncate">{tpl.name}</p>
                          <p className="text-[10px] vtt-muted truncate">
                            Biblioteca pessoal · {tpl.systemName} · {tpl.blocks.length} blocos
                          </p>
                          {tpl.description && (
                            <p className="text-[10px] vtt-muted mt-0.5 line-clamp-2">
                              {tpl.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {onSaveCampaignTemplate && (
                            <button
                              type="button"
                              onClick={() => void handlePublishLocalToCampaign(tpl)}
                              className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100"
                              title="Compartilhar este modelo com todos os jogadores desta campanha"
                            >
                              <Share2 className="w-3 h-3" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleCopyTemplateCode(tpl)}
                            className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100"
                            title="Copiar código para outra campanha"
                          >
                            {copiedTemplateId === tpl.id ? (
                              <Check className="w-3 h-3 text-emerald-500" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDownloadTemplateJson(tpl)}
                            className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100"
                            title="Baixar arquivo .json do template"
                          >
                            <Download className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setLocalTemplates(deleteLocalCustomTemplate(tpl.id))}
                            className="p-1.5 border vtt-border vtt-surface vtt-muted hover:text-red-500"
                            title="Remover da biblioteca pessoal"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={creatingFromTemplateId === tpl.id}
                            onClick={() => void handleCreateSheetFromTemplate(tpl)}
                            className="px-2.5 py-1 text-[11px] font-semibold vtt-accent-btn disabled:opacity-50 whitespace-nowrap"
                          >
                            {creatingFromTemplateId === tpl.id ? 'Criando...' : 'Usar modelo'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: LER PDF (AUTO-MONTAR) */}
          {newCreationTab === 'pdf' && (
            <div className="border vtt-border vtt-surface p-4 space-y-2.5">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="space-y-1 max-w-sm">
                  <p className="text-xs font-bold font-typewriter flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                    Gerar Ficha Automaticamente Lendo PDF
                  </p>
                  <p className="text-[11px] vtt-muted leading-relaxed">
                    Envie uma ficha em PDF de qualquer sistema. O leitor extrai automaticamente atributos, perícias e barras de vida para você jogar imediatamente.
                  </p>
                </div>
                <label className="py-2 px-3.5 text-xs font-semibold vtt-accent-btn cursor-pointer flex items-center gap-1.5 whitespace-nowrap">
                  {importingPdf ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{importStatus || 'Lendo PDF...'}</span>
                    </>
                  ) : (
                    <>
                      <FileUp className="w-3.5 h-3.5" />
                      <span>Escolher PDF da Ficha</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    disabled={importingPdf}
                    onChange={(e) => {
                      void handleSmartPdfImport(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Active Sheet Content */}
      {!activeSheet ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <FileText className="w-8 h-8 vtt-muted" />
          <div className="space-y-1.5 max-w-xs">
            <p className="text-sm font-bold font-typewriter">Editor Visual de Fichas</p>
            <p className="text-xs vtt-muted leading-relaxed">
              Crie fichas do zero organizando abas, textos com fórmulas clicáveis, modificadores dinâmicos e tabelas, ou importe um PDF.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setNewCreationTab('scratch');
                setShowNewDrawer(true);
              }}
              className="px-4 py-2.5 text-xs font-semibold vtt-accent-btn"
            >
              + Criar Ficha do Zero
            </button>
            <label className="px-4 py-2.5 text-xs font-semibold border vtt-border vtt-surface cursor-pointer flex items-center gap-1.5">
              {importingPdf ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {importStatus || 'Lendo PDF...'}
                </>
              ) : (
                <>
                  <FileUp className="w-3.5 h-3.5" />
                  Importar PDF
                </>
              )}
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                disabled={importingPdf}
                onChange={(e) => {
                  void handleSmartPdfImport(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </label>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Claimable Sheet Banner for Players */}
          {!isOutOfSessionVault &&
            activeSheet.visibility === 'claimable' &&
            activeSheet.ownerUid !== currentUserUid && (
              <div className="p-3 border border-amber-500/70 bg-amber-500/10 flex items-center justify-between gap-3 flex-wrap">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-bold font-typewriter flex items-center gap-1.5">
                    <Hand className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                    Personagem Disponível para Reivindicar (Claimable)
                  </p>
                  <p className="text-[11px] vtt-muted leading-snug">
                    O Mestre disponibilizou esta ficha pronta para o grupo. Reivindique-a para vinculá-la ao seu jogador.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClaimActiveSheet}
                  className="px-3 py-1.5 text-xs font-semibold vtt-accent-btn whitespace-nowrap shrink-0"
                >
                  Reivindicar Personagem para Mim
                </button>
              </div>
            )}

          {/* Character Header with Local Portrait Photo Upload + Drag to Tabletop */}
          <div className="space-y-3 border-b vtt-border pb-3.5">
            <div className="flex items-start gap-3">
              <div
                draggable={canDragToCanvas}
                onDragStart={handleDragPortraitToCanvas}
                className={`relative shrink-0 ${
                  canDragToCanvas ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
                title={
                  canDragToCanvas
                    ? 'Clique para trocar foto · Arraste este retrato direto para o mapa!'
                    : 'Enviar foto do personagem'
                }
              >
                <label className="relative w-14 h-14 border vtt-border vtt-subtle overflow-hidden cursor-pointer group flex items-center justify-center">
                  {avatarResolvedUrl ? (
                    <img
                      src={avatarResolvedUrl}
                      alt={activeSheet.name}
                      draggable={false}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Camera className="w-5 h-5 vtt-muted group-hover:opacity-100" />
                  )}
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Upload className="w-4 h-4 text-white" />
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingAvatar}
                    onChange={(e) => {
                      void handleAvatarUpload(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>

              <div className="flex-1 space-y-1 min-w-0">
                <input
                  type="text"
                  value={activeSheet.name}
                  onChange={(e) => patchSheet({ ...activeSheet, name: e.target.value })}
                  className="w-full text-base font-bold font-typewriter bg-transparent border-b border-transparent focus:border-current pb-0.5"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={activeSheet.subtitle}
                    onChange={(e) => patchSheet({ ...activeSheet, subtitle: e.target.value })}
                    placeholder="Classe, arquétipo ou origem"
                    className="flex-1 text-xs vtt-muted bg-transparent border-b border-transparent focus:border-current min-w-0"
                  />
                  <input
                    type="text"
                    value={activeSheet.templateId || ''}
                    onChange={(e) => patchSheet({ ...activeSheet, templateId: e.target.value })}
                    placeholder="Sistema"
                    className="w-24 text-[11px] vtt-muted text-right bg-transparent border-b border-transparent focus:border-current shrink-0"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={() => void onDeleteSheet(activeSheet.id)}
                className="p-1.5 vtt-muted hover:text-red-700 shrink-0"
                title="Excluir ficha"
                aria-label="Excluir ficha"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* VTT Integration Summary Strip (Linked HP, AC/Defesa & 1-Click Initiative Roll) */}
            <div className="p-2 border vtt-border vtt-canvas flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="px-2 py-0.5 text-[11px] font-mono border vtt-border vtt-surface inline-flex items-center gap-1"
                  title="Vinculado automaticamente aos tokens da cena e ao Rastreador de Combate"
                >
                  <span className="font-semibold text-red-500">PV:</span>
                  <span className="font-bold tabular-nums">
                    {vttStats.hpCurrent}/{vttStats.hpMax}
                  </span>
                </span>
                {vttStats.manaBlock && (
                  <span className="px-2 py-0.5 text-[11px] font-mono border vtt-border vtt-surface inline-flex items-center gap-1">
                    <span className="font-semibold text-sky-400">
                      {vttStats.manaBlock.label.slice(0, 8)}:
                    </span>
                    <span className="font-bold tabular-nums">
                      {vttStats.manaBlock.current ?? 0}/{vttStats.manaBlock.max ?? 10}
                    </span>
                  </span>
                )}
                <span
                  className="px-2 py-0.5 text-[11px] font-mono border vtt-border vtt-surface inline-flex items-center gap-1"
                  title="Classe de Armadura / Defesa vinculada à mesa (configure em qualquer atributo)"
                >
                  <Shield className="w-3 h-3 vtt-accent-text" />
                  <span className="font-semibold">CA/Def:</span>
                  <span className="font-bold tabular-nums">{vttStats.acValue ?? '—'}</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  void onRollFromSheet({
                    sheetName: activeSheet.name,
                    label: 'Iniciativa',
                    formula: vttStats.initiativeFormula,
                    blocks: activeSheet.blocks,
                    critMin: sheetDefaultCrit.critMin,
                    critMultiplier: sheetDefaultCrit.critMultiplier,
                    fumbleMax: sheetDefaultCrit.fumbleMax,
                  })
                }
                className="px-2.5 py-1 text-[11px] font-semibold border vtt-border vtt-surface hover:vtt-accent-btn transition-colors inline-flex items-center gap-1 whitespace-nowrap"
                title={`Rolar Iniciativa (${vttStats.initiativeFormula}) para o chat e combate`}
              >
                <Dices className="w-3 h-3 vtt-accent-text" />
                <span>Iniciativa ({vttStats.initiativeFormula})</span>
              </button>
            </div>

            {/* Player Binding & Visibility Controls (Campaign Session Mode) */}
            {!isOutOfSessionVault && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {/* Player Link / Owner Control */}
                <div className="px-2.5 py-1.5 border vtt-border vtt-canvas flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider vtt-muted flex items-center gap-1 shrink-0">
                    <UserCheck className="w-3 h-3 vtt-accent-text" />
                    <span>Jogador:</span>
                  </span>
                  {isGM && campaignMembers.length > 0 ? (
                    <select
                      value={activeSheet.ownerUid || ''}
                      onChange={(e) => {
                        const targetUid = e.target.value;
                        const member = campaignMembers.find((m) => m.uid === targetUid);
                        patchSheet({
                          ...activeSheet,
                          ownerUid: member ? member.uid : currentUserUid || activeSheet.ownerUid,
                          ownerName: member ? member.displayName : 'Mestre',
                        });
                        onNotify(
                          member
                            ? `Ficha vinculada ao jogador ${member.displayName}.`
                            : 'Ficha vinculada ao Mestre.'
                        );
                      }}
                      className="flex-1 min-w-0 px-1.5 py-0.5 text-[11px] font-semibold border vtt-border vtt-surface truncate"
                      title="Vincular esta ficha a um jogador da campanha"
                    >
                      <option value={activeSheet.gmUid || currentUserUid || ''}>
                        Mestre (Sem jogador fixo)
                      </option>
                      {campaignMembers.map((m) => (
                        <option key={m.uid} value={m.uid}>
                          {m.displayName} {m.role === 'gm' ? '(Mestre)' : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-[11px] font-semibold truncate">
                      {activeSheet.ownerName ||
                        (activeSheet.ownerUid === currentUserUid ? 'Você' : 'Mestre')}
                    </span>
                  )}
                </div>

                {/* Sheet Visibility Control */}
                <div className="px-2.5 py-1.5 border vtt-border vtt-canvas flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-semibold uppercase tracking-wider vtt-muted flex items-center gap-1 shrink-0">
                    {activeSheet.visibility === 'public' ? (
                      <Globe className="w-3 h-3 text-emerald-500" />
                    ) : activeSheet.visibility === 'claimable' ? (
                      <Hand className="w-3 h-3 vtt-accent-text" />
                    ) : (
                      <Lock className="w-3 h-3 vtt-muted" />
                    )}
                    <span>Visibilidade:</span>
                  </span>
                  <select
                    value={activeSheet.visibility || 'private'}
                    onChange={(e) => {
                      const nextVis = e.target.value as SheetVisibility;
                      patchSheet({ ...activeSheet, visibility: nextVis });
                      onNotify(
                        nextVis === 'public'
                          ? 'Ficha agora está pública para o grupo.'
                          : nextVis === 'claimable'
                            ? 'Ficha configurada como Reivindicável (Claimable) para os jogadores!'
                            : nextVis === 'gm_hidden'
                              ? 'Ficha oculta (somente o Mestre vê).'
                              : 'Ficha configurada como privada.'
                      );
                    }}
                    disabled={!isGM && activeSheet.ownerUid !== currentUserUid}
                    className="flex-1 min-w-0 px-1.5 py-0.5 text-[11px] font-semibold border vtt-border vtt-surface truncate disabled:opacity-60"
                  >
                    <option value="private">Privada (Dono & Mestre)</option>
                    <option value="public">Pública para o Grupo</option>
                    {(isGM || activeSheet.visibility === 'claimable') && (
                      <option value="claimable">Reivindicável (Claimable)</option>
                    )}
                    {(isGM || activeSheet.visibility === 'gm_hidden') && (
                      <option value="gm_hidden">Oculta (Só Mestre)</option>
                    )}
                  </select>
                </div>
              </div>
            )}

            {/* Character Bio (shown during JRPG TV Presentation) */}
            <div className="border vtt-border vtt-canvas">
              <button
                type="button"
                onClick={() => setShowBioEditor((v) => !v)}
                className="w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-left"
              >
                <span className="text-[11px] font-semibold flex items-center gap-1.5">
                  {showBioEditor ? (
                    <ChevronDown className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  )}
                  Bio do Personagem
                </span>
                <span className="text-[10px] vtt-muted tabular-nums">
                  {(activeSheet.bio || '').length}/1200
                </span>
              </button>
              {showBioEditor && (
                <div className="px-2.5 pb-2.5">
                  <textarea
                    value={activeSheet.bio || ''}
                    onChange={(e) =>
                      patchSheet({ ...activeSheet, bio: e.target.value.slice(0, 1200) })
                    }
                    rows={3}
                    maxLength={1200}
                    placeholder="História, título ou frase marcante do personagem (aparece automaticamente na apresentação estilo JRPG na TV)..."
                    className="w-full px-2.5 py-2 text-xs border vtt-border vtt-surface resize-y leading-relaxed"
                  />
                </div>
              )}
            </div>

            {/* Draggable Token Strip for GM to drag character straight onto the tabletop */}
            {canDragToCanvas && (
              <div
                draggable
                onDragStart={handleDragPortraitToCanvas}
                className="px-2.5 py-1.5 border border-dashed border-amber-500/60 vtt-canvas flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing hover:vtt-subtle transition-colors"
                title="Arraste e solte direto no mapa para colocar o token deste personagem!"
              >
                <span className="text-[11px] font-semibold flex items-center gap-1.5 truncate">
                  <GripVertical className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                  <span className="truncate">Arrastar token de {activeSheet.name} para o mapa</span>
                </span>
                <span className="text-[10px] vtt-muted whitespace-nowrap shrink-0">Player</span>
              </div>
            )}

            <div className="flex items-center gap-1 p-1 vtt-subtle border vtt-border">
              <button
                type="button"
                onClick={() => patchSheet({ ...activeSheet, mode: 'modular' })}
                className={`flex-1 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  activeSheet.mode === 'modular' ? 'vtt-accent-btn' : 'vtt-muted'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                Ficha Interativa
              </button>
              <button
                type="button"
                onClick={() => patchSheet({ ...activeSheet, mode: 'pdf' })}
                className={`flex-1 py-1.5 text-xs font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap ${
                  activeSheet.mode === 'pdf' ? 'vtt-accent-btn' : 'vtt-muted'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                PDF Original
              </button>
            </div>
          </div>

          {renderActiveSheetBody(false)}
        </div>
      )}

      {/* Fullscreen A4 Paper Character Sheet Modal (Available for GM & Players) */}
      {showA4Modal && activeSheet && (
        <div
          className="fixed inset-0 z-[70] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setShowA4Modal(false)}
        >
          <div
            className="w-full max-w-[850px] h-[92vh] vtt-surface border vtt-border shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* A4 Sheet Paper Header */}
            <div className="px-6 py-4 border-b vtt-border vtt-subtle flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 border vtt-border vtt-canvas overflow-hidden shrink-0 flex items-center justify-center">
                  {avatarResolvedUrl ? (
                    <img
                      src={avatarResolvedUrl}
                      alt={activeSheet.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FileText className="w-5 h-5 vtt-muted" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-widest vtt-muted">
                    Ficha Completa · Modo Folha A4 {activeSheet.templateId ? `· ${activeSheet.templateId}` : ''}
                  </p>
                  <h2 className="text-lg font-bold font-typewriter truncate">
                    {activeSheet.name}
                  </h2>
                  {activeSheet.subtitle && (
                    <p className="text-xs vtt-muted truncate">{activeSheet.subtitle}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="flex items-center border vtt-border vtt-canvas p-0.5">
                  <button
                    type="button"
                    onClick={() => patchSheet({ ...activeSheet, mode: 'modular' })}
                    className={`px-2.5 py-1 text-xs font-semibold ${
                      activeSheet.mode === 'modular' ? 'vtt-accent-btn' : 'vtt-muted'
                    }`}
                  >
                    Interativa
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSheet({ ...activeSheet, mode: 'pdf' })}
                    className={`px-2.5 py-1 text-xs font-semibold ${
                      activeSheet.mode === 'pdf' ? 'vtt-accent-btn' : 'vtt-muted'
                    }`}
                  >
                    PDF
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setShowA4Modal(false)}
                  className="p-2 border vtt-border vtt-canvas hover:vtt-subtle"
                  title="Fechar modo A4"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* A4 Sheet Body */}
            <div className="flex-1 overflow-y-auto p-6 sm:p-8 vtt-canvas space-y-5">
              {/* Character Bio in A4 Full Paper View */}
              <div className="border vtt-border vtt-surface p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold font-typewriter">Biografia do Personagem</span>
                  <span className="text-[11px] vtt-muted tabular-nums">
                    {(activeSheet.bio || '').length}/1200
                  </span>
                </div>
                <textarea
                  value={activeSheet.bio || ''}
                  onChange={(e) =>
                    patchSheet({ ...activeSheet, bio: e.target.value.slice(0, 1200) })
                  }
                  rows={3}
                  maxLength={1200}
                  placeholder="História, origem, personalidade ou frase de destaque exibida na TV..."
                  className="w-full px-3 py-2 text-xs sm:text-sm border vtt-border vtt-canvas resize-y leading-relaxed"
                />
              </div>

              {renderActiveSheetBody(true)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
