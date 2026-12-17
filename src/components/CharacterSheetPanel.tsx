import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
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
  Filter,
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
  Redo2,
  Search,
  Share2,
  Shield,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
  Undo2,
  Upload,
  UserCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type {
  CampaignMember,
  CharacterSheet,
  ChatAttachment,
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
  buildChatAttachmentFromItemBlock,
  buildChatAttachmentFromTableRow,
} from '../lib/sheetChatShare';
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
import {
  buildOfficialSystemSheet,
  detectOfficialSystemId,
  OFFICIAL_SYSTEM_TEMPLATES,
  type OfficialSystemId,
} from '../lib/officialSystemTemplates';
import { FormulaAutocompleteInput } from './FormulaAutocompleteInput';
import { FormulaHelperPopover } from './FormulaHelperPopover';
import { SystemQuickAddModal, getQuickAddButtonLabel } from './SystemQuickAddModal';
import { DnD5eBuilderModal } from './DnD5eBuilderModal';
import { Tormenta20BuilderModal } from './Tormenta20BuilderModal';
import { CoC7eBuilderModal } from './CoC7eBuilderModal';
import { CyberpunkRedBuilderModal } from './CyberpunkRedBuilderModal';
import { SheetConditionsTab } from './SheetConditionsTab';
import {
  applyConditionsStateToBlocks,
  applyConditionsToRoll,
  computeConditionSummary,
  readSheetConditionsState,
  type ConditionRollKind,
} from '../lib/sheetConditions';
import {
  deleteLocalDnD5eHomebrew,
  loadLocalDnD5eHomebrews,
  mergeDnD5eRulesets,
  saveLocalDnD5eHomebrew,
  syncDnD5eLevelChangeOnBlocks,
  type DnD5eBackgroundRule,
  type DnD5eClassRule,
  type DnD5eHomebrewCategory,
  type DnD5eHomebrewDoc,
  type DnD5eSpeciesRule,
} from '../lib/dnd5eRules';
import {
  deleteLocalT20Homebrew,
  loadLocalT20Homebrews,
  mergeT20Rulesets,
  saveLocalT20Homebrew,
  syncT20LevelChangeOnBlocks,
  type T20ClassRule,
  type T20HomebrewCategory,
  type T20HomebrewDoc,
  type T20OriginRule,
  type T20RaceRule,
} from '../lib/tormenta20Rules';
import {
  deleteLocalCoC7eHomebrew,
  loadLocalCoC7eHomebrews,
  mergeCoC7eOccupations,
  saveLocalCoC7eHomebrew,
  syncCoC7eDerivedFieldsOnBlocks,
  type CoC7eHomebrewDoc,
  type CoC7eOccupationRule,
} from '../lib/coc7eRules';
import {
  deleteLocalCpRedHomebrew,
  loadLocalCpRedHomebrews,
  mergeCpRedRoles,
  saveLocalCpRedHomebrew,
  syncCpRedRankChangeOnBlocks,
  type CpRedHomebrewDoc,
  type CpRedRoleRule,
} from '../lib/cyberpunkRedRules';
import {
  deleteCampaignHomebrewRule,
  deletePersonalHomebrewRule,
  saveCampaignHomebrewRule,
  savePersonalHomebrewRule,
  subscribeCampaignHomebrewRules,
  subscribePersonalHomebrewRules,
  type CloudHomebrewDoc,
} from '../lib/vttService';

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
  onShareToChat?: (attachment: ChatAttachment, introText?: string) => Promise<void>;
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

export const VARIABLE_BOX_BORDER_COLORS: Array<{
  id: string;
  label: string;
  color: string;
}> = [
  { id: '', label: 'Padrão', color: '' },
  { id: '#d97706', label: 'Dourado', color: '#d97706' },
  { id: '#dc2626', label: 'Rubi', color: '#dc2626' },
  { id: '#059669', label: 'Esmeralda', color: '#059669' },
  { id: '#0284c7', label: 'Safira', color: '#0284c7' },
  { id: '#7c3aed', label: 'Ametista', color: '#7c3aed' },
  { id: '#94a3b8', label: 'Prata', color: '#94a3b8' },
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

  const topVariableBoxes: SheetBlock[] = [
    {
      id: `blk_${ts}_var_lvl`,
      type: 'attribute',
      section: 'Recursos',
      label: 'Nível',
      value: 1,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
      boxBorderColor: '#d97706',
    },
    {
      id: `blk_${ts}_var_ac`,
      type: 'attribute',
      section: 'Recursos',
      label: 'Defesa / CA',
      vttRole: 'ac',
      value: 10,
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
    },
    {
      id: `blk_${ts}_var_class`,
      type: 'attribute',
      section: 'Recursos',
      label: 'Classe / Origem',
      value: 0,
      text: 'Aventureiro',
      boxOnly: true,
      boxMode: 'text',
      boxCols: 3,
    },
  ];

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

  return [...topVariableBoxes, ...bars, ...attrs, starterItem];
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
  onShareToChat,
  onNotify,
}: CharacterSheetPanelProps) {
  const [selectedId, setSelectedId] = useState<string>('');
  const [showNewDrawer, setShowNewDrawer] = useState(false);
  const [newCreationTab, setNewCreationTab] = useState<
    'scratch' | 'systems' | 'personal' | 'templates' | 'pdf'
  >('scratch');
  const [creatingOfficialSystemId, setCreatingOfficialSystemId] =
    useState<OfficialSystemId | null>(null);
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
  const [showSheetOptions, setShowSheetOptions] = useState(false);
  const [showScratchAdvanced, setShowScratchAdvanced] = useState(false);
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
  const [inlineEditLabelId, setInlineEditLabelId] = useState<string | null>(null);
  const [inlineEditValueId, setInlineEditValueId] = useState<string | null>(null);
  const [openSectionQuickAdd, setOpenSectionQuickAdd] = useState<string | null>(null);
  const [showPortraitModal, setShowPortraitModal] = useState(false);

  // PDF import state
  const [importingPdf, setImportingPdf] = useState(false);
  const [importStatus, setImportStatus] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [pdfResolvedUrl, setPdfResolvedUrl] = useState('');
  const [avatarResolvedUrl, setAvatarResolvedUrl] = useState('');
  const [avatarUrlsBySheetId, setAvatarUrlsBySheetId] = useState<Record<string, string>>({});
  const [optimisticById, setOptimisticById] = useState<Record<string, CharacterSheet>>({});
  const lastLocalEditAtRef = useRef<number>(0);

  // Undo / Redo history per sheet
  const MAX_HISTORY = 35;
  const [historyById, setHistoryById] = useState<
    Record<string, { past: CharacterSheet[]; future: CharacterSheet[] }>
  >({});
  const lastHistoryCommitAtRef = useRef<number>(0);

  // Bento-Box Drag-and-Drop (Sections & Blocks) + Per-Sheet Bento Column Spans
  const [bentoSpanBySection, setBentoSpanBySection] = useState<Record<string, 4 | 6 | 12>>({});
  const dragPayloadRef = useRef<
    { kind: 'section'; section: string } | { kind: 'block'; blockId: string } | null
  >(null);
  const [dragOverSection, setDragOverSection] = useState<string | null>(null);
  const [dragOverBlockId, setDragOverBlockId] = useState<string | null>(null);

  // Quick Search, Trained-Only Filter & System-Aware Quick Add Modal
  const [sheetSearchQuery, setSheetSearchQuery] = useState('');
  const [onlyTrainedSkills, setOnlyTrainedSkills] = useState(false);
  const [showSystemQuickAdd, setShowSystemQuickAdd] = useState(false);
  const [showDnD5eBuilder, setShowDnD5eBuilder] = useState(false);
  const [showT20Builder, setShowT20Builder] = useState(false);
  const [showCoC7eBuilder, setShowCoC7eBuilder] = useState(false);
  const [showCpRedBuilder, setShowCpRedBuilder] = useState(false);

  // Multi-System Personal + Campaign Homebrew Rules (2 shared cloud listeners + per-system local cache)
  const [localDnDHomebrews, setLocalDnDHomebrews] = useState<DnD5eHomebrewDoc[]>(() =>
    loadLocalDnD5eHomebrews(currentUserUid)
  );
  const [localT20Homebrews, setLocalT20Homebrews] = useState<T20HomebrewDoc[]>(() =>
    loadLocalT20Homebrews(currentUserUid)
  );
  const [localCoC7eHomebrews, setLocalCoC7eHomebrews] = useState<CoC7eHomebrewDoc[]>(() =>
    loadLocalCoC7eHomebrews(currentUserUid)
  );
  const [localCpRedHomebrews, setLocalCpRedHomebrews] = useState<CpRedHomebrewDoc[]>(() =>
    loadLocalCpRedHomebrews(currentUserUid)
  );
  const [cloudPersonalHomebrews, setCloudPersonalHomebrews] = useState<CloudHomebrewDoc[]>([]);
  const [cloudCampaignHomebrews, setCloudCampaignHomebrews] = useState<CloudHomebrewDoc[]>([]);

  const isRealCampaignContext = Boolean(
    !isOutOfSessionVault &&
      uploadContext.campaignId &&
      uploadContext.campaignId !== 'personal_vault' &&
      uploadContext.campaignId !== 'personal_studio'
  );

  useEffect(() => {
    setLocalDnDHomebrews(loadLocalDnD5eHomebrews(currentUserUid));
    setLocalT20Homebrews(loadLocalT20Homebrews(currentUserUid));
    setLocalCoC7eHomebrews(loadLocalCoC7eHomebrews(currentUserUid));
    setLocalCpRedHomebrews(loadLocalCpRedHomebrews(currentUserUid));
    if (!currentUserUid || currentUserUid === 'local_player') {
      setCloudPersonalHomebrews([]);
      return;
    }
    return subscribePersonalHomebrewRules(currentUserUid, (items) => {
      setCloudPersonalHomebrews(items);
    });
  }, [currentUserUid]);

  useEffect(() => {
    if (!isRealCampaignContext) {
      setCloudCampaignHomebrews([]);
      return;
    }
    return subscribeCampaignHomebrewRules(uploadContext.campaignId, (items) => {
      setCloudCampaignHomebrews(items);
    });
  }, [isRealCampaignContext, uploadContext.campaignId]);

  const allDnD5eHomebrewDocs = useMemo(() => {
    const map = new Map<string, DnD5eHomebrewDoc>();
    for (const item of cloudCampaignHomebrews) {
      if (item.systemId === 'dnd5e_2024') map.set(item.id, item as DnD5eHomebrewDoc);
    }
    for (const item of cloudPersonalHomebrews) {
      if (item.systemId === 'dnd5e_2024' && !map.has(item.id)) {
        map.set(item.id, item as DnD5eHomebrewDoc);
      }
    }
    for (const item of localDnDHomebrews) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [cloudCampaignHomebrews, cloudPersonalHomebrews, localDnDHomebrews]);

  const allT20HomebrewDocs = useMemo(() => {
    const map = new Map<string, T20HomebrewDoc>();
    for (const item of cloudCampaignHomebrews) {
      if (item.systemId === 'tormenta20_jda') map.set(item.id, item as T20HomebrewDoc);
    }
    for (const item of cloudPersonalHomebrews) {
      if (item.systemId === 'tormenta20_jda' && !map.has(item.id)) {
        map.set(item.id, item as T20HomebrewDoc);
      }
    }
    for (const item of localT20Homebrews) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [cloudCampaignHomebrews, cloudPersonalHomebrews, localT20Homebrews]);

  const allCoC7eHomebrewDocs = useMemo(() => {
    const map = new Map<string, CoC7eHomebrewDoc>();
    for (const item of cloudCampaignHomebrews) {
      if (item.systemId === 'coc_7e_ptbr') map.set(item.id, item as CoC7eHomebrewDoc);
    }
    for (const item of cloudPersonalHomebrews) {
      if (item.systemId === 'coc_7e_ptbr' && !map.has(item.id)) {
        map.set(item.id, item as CoC7eHomebrewDoc);
      }
    }
    for (const item of localCoC7eHomebrews) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [cloudCampaignHomebrews, cloudPersonalHomebrews, localCoC7eHomebrews]);

  const allCpRedHomebrewDocs = useMemo(() => {
    const map = new Map<string, CpRedHomebrewDoc>();
    for (const item of cloudCampaignHomebrews) {
      if (item.systemId === 'cyberpunk_red') map.set(item.id, item as CpRedHomebrewDoc);
    }
    for (const item of cloudPersonalHomebrews) {
      if (item.systemId === 'cyberpunk_red' && !map.has(item.id)) {
        map.set(item.id, item as CpRedHomebrewDoc);
      }
    }
    for (const item of localCpRedHomebrews) {
      if (!map.has(item.id)) map.set(item.id, item);
    }
    return Array.from(map.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  }, [cloudCampaignHomebrews, cloudPersonalHomebrews, localCpRedHomebrews]);

  const dnd5eRuleset = useMemo(
    () => mergeDnD5eRulesets(allDnD5eHomebrewDocs),
    [allDnD5eHomebrewDocs]
  );

  const t20Ruleset = useMemo(
    () => mergeT20Rulesets(allT20HomebrewDocs),
    [allT20HomebrewDocs]
  );

  const coc7eOccupations = useMemo(
    () => mergeCoC7eOccupations(allCoC7eHomebrewDocs),
    [allCoC7eHomebrewDocs]
  );

  const cpRedRoles = useMemo(
    () => mergeCpRedRoles(allCpRedHomebrewDocs),
    [allCpRedHomebrewDocs]
  );

  async function handleSaveDnD5eHomebrew(params: {
    id?: string;
    category: DnD5eHomebrewCategory;
    name: string;
    scope: 'personal' | 'campaign';
    payload: DnD5eClassRule | DnD5eSpeciesRule | DnD5eBackgroundRule;
  }): Promise<DnD5eHomebrewDoc | null> {
    const payloadJson = JSON.stringify(params.payload);
    const uid = currentUserUid || 'local_player';
    const creatorName = currentUserName || (isGM ? 'Mestre' : 'Jogador');

    if (params.scope === 'campaign' && isRealCampaignContext && uploadContext.gmUid) {
      try {
        const saved = (await saveCampaignHomebrewRule({
          campaignId: uploadContext.campaignId,
          gmUid: uploadContext.gmUid,
          creatorUid: uid,
          creatorName,
          id: params.id,
          systemId: 'dnd5e_2024',
          category: params.category,
          name: params.name,
          payloadJson,
        })) as DnD5eHomebrewDoc;
        onNotify(`Homebrew "${saved.name}" salvo e compartilhado com a campanha!`);
        return saved;
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao salvar Homebrew na campanha.');
        return null;
      }
    }

    const localDoc: DnD5eHomebrewDoc = {
      id: params.id || `hb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      systemId: 'dnd5e_2024',
      category: params.category,
      name: params.name,
      scope: 'personal',
      creatorUid: uid,
      creatorName,
      payloadJson,
      updatedAtMs: Date.now(),
    };

    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        const saved = (await savePersonalHomebrewRule({
          userId: currentUserUid,
          creatorName,
          id: localDoc.id,
          systemId: 'dnd5e_2024',
          category: params.category,
          name: params.name,
          payloadJson,
        })) as DnD5eHomebrewDoc;
        setLocalDnDHomebrews(saveLocalDnD5eHomebrew(saved, currentUserUid));
        onNotify(`Homebrew "${saved.name}" salvo na sua conta (nuvem)!`);
        return saved;
      } catch {
        setLocalDnDHomebrews(saveLocalDnD5eHomebrew(localDoc, currentUserUid));
        onNotify(`Homebrew "${localDoc.name}" salvo localmente!`);
        return localDoc;
      }
    }

    setLocalDnDHomebrews(saveLocalDnD5eHomebrew(localDoc, uid));
    onNotify(`Homebrew "${localDoc.name}" salvo!`);
    return localDoc;
  }

  async function handleDeleteDnD5eHomebrew(docItem: DnD5eHomebrewDoc) {
    if (docItem.scope === 'campaign' && isRealCampaignContext) {
      try {
        await deleteCampaignHomebrewRule(uploadContext.campaignId, docItem.id);
        onNotify(`Homebrew "${docItem.name}" removido da campanha.`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao remover Homebrew.');
      }
      return;
    }

    setLocalDnDHomebrews(deleteLocalDnD5eHomebrew(docItem.id, currentUserUid || 'local_player'));
    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        await deletePersonalHomebrewRule(currentUserUid, docItem.id);
      } catch {
        // Ignore if only local
      }
    }
    onNotify(`Homebrew "${docItem.name}" excluído.`);
  }

  async function handleSaveT20Homebrew(params: {
    id?: string;
    category: T20HomebrewCategory;
    name: string;
    scope: 'personal' | 'campaign';
    payload: T20ClassRule | T20RaceRule | T20OriginRule;
  }): Promise<T20HomebrewDoc | null> {
    const payloadJson = JSON.stringify(params.payload);
    const uid = currentUserUid || 'local_player';
    const creatorName = currentUserName || (isGM ? 'Mestre' : 'Jogador');

    if (params.scope === 'campaign' && isRealCampaignContext && uploadContext.gmUid) {
      try {
        const saved = (await saveCampaignHomebrewRule({
          campaignId: uploadContext.campaignId,
          gmUid: uploadContext.gmUid,
          creatorUid: uid,
          creatorName,
          id: params.id,
          systemId: 'tormenta20_jda',
          category: params.category,
          name: params.name,
          payloadJson,
        })) as T20HomebrewDoc;
        onNotify(`Homebrew T20 "${saved.name}" salvo na campanha!`);
        return saved;
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao salvar Homebrew na campanha.');
        return null;
      }
    }

    const localDoc: T20HomebrewDoc = {
      id: params.id || `hb_t20_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      systemId: 'tormenta20_jda',
      category: params.category,
      name: params.name,
      scope: 'personal',
      creatorUid: uid,
      creatorName,
      payloadJson,
      updatedAtMs: Date.now(),
    };

    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        const saved = (await savePersonalHomebrewRule({
          userId: currentUserUid,
          creatorName,
          id: localDoc.id,
          systemId: 'tormenta20_jda',
          category: params.category,
          name: params.name,
          payloadJson,
        })) as T20HomebrewDoc;
        setLocalT20Homebrews(saveLocalT20Homebrew(saved, currentUserUid));
        onNotify(`Homebrew T20 "${saved.name}" salvo na sua conta (nuvem)!`);
        return saved;
      } catch {
        setLocalT20Homebrews(saveLocalT20Homebrew(localDoc, currentUserUid));
        onNotify(`Homebrew T20 "${localDoc.name}" salvo localmente!`);
        return localDoc;
      }
    }

    setLocalT20Homebrews(saveLocalT20Homebrew(localDoc, uid));
    onNotify(`Homebrew T20 "${localDoc.name}" salvo!`);
    return localDoc;
  }

  async function handleDeleteT20Homebrew(docItem: T20HomebrewDoc) {
    if (docItem.scope === 'campaign' && isRealCampaignContext) {
      try {
        await deleteCampaignHomebrewRule(uploadContext.campaignId, docItem.id);
        onNotify(`Homebrew "${docItem.name}" removido da campanha.`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao remover Homebrew.');
      }
      return;
    }

    setLocalT20Homebrews(deleteLocalT20Homebrew(docItem.id, currentUserUid || 'local_player'));
    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        await deletePersonalHomebrewRule(currentUserUid, docItem.id);
      } catch {
        // Ignore if only local
      }
    }
    onNotify(`Homebrew "${docItem.name}" excluído.`);
  }

  async function handleSaveCoC7eHomebrew(params: {
    id?: string;
    name: string;
    scope: 'personal' | 'campaign';
    payload: CoC7eOccupationRule;
  }): Promise<CoC7eHomebrewDoc | null> {
    const payloadJson = JSON.stringify(params.payload);
    const uid = currentUserUid || 'local_player';
    const creatorName = currentUserName || (isGM ? 'Mestre' : 'Jogador');

    if (params.scope === 'campaign' && isRealCampaignContext && uploadContext.gmUid) {
      try {
        const saved = (await saveCampaignHomebrewRule({
          campaignId: uploadContext.campaignId,
          gmUid: uploadContext.gmUid,
          creatorUid: uid,
          creatorName,
          id: params.id,
          systemId: 'coc_7e_ptbr',
          category: 'occupation',
          name: params.name,
          payloadJson,
        })) as CoC7eHomebrewDoc;
        onNotify(`Ocupação Homebrew "${saved.name}" salva na campanha!`);
        return saved;
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao salvar Ocupação na campanha.');
        return null;
      }
    }

    const localDoc: CoC7eHomebrewDoc = {
      id: params.id || `hb_coc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      systemId: 'coc_7e_ptbr',
      category: 'occupation',
      name: params.name,
      scope: 'personal',
      creatorUid: uid,
      creatorName,
      payloadJson,
      updatedAtMs: Date.now(),
    };

    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        const saved = (await savePersonalHomebrewRule({
          userId: currentUserUid,
          creatorName,
          id: localDoc.id,
          systemId: 'coc_7e_ptbr',
          category: 'occupation',
          name: params.name,
          payloadJson,
        })) as CoC7eHomebrewDoc;
        setLocalCoC7eHomebrews(saveLocalCoC7eHomebrew(saved, currentUserUid));
        onNotify(`Ocupação Homebrew "${saved.name}" salva na sua conta (nuvem)!`);
        return saved;
      } catch {
        setLocalCoC7eHomebrews(saveLocalCoC7eHomebrew(localDoc, currentUserUid));
        onNotify(`Ocupação Homebrew "${localDoc.name}" salva localmente!`);
        return localDoc;
      }
    }

    setLocalCoC7eHomebrews(saveLocalCoC7eHomebrew(localDoc, uid));
    onNotify(`Ocupação Homebrew "${localDoc.name}" salva!`);
    return localDoc;
  }

  async function handleDeleteCoC7eHomebrew(docItem: CoC7eHomebrewDoc) {
    if (docItem.scope === 'campaign' && isRealCampaignContext) {
      try {
        await deleteCampaignHomebrewRule(uploadContext.campaignId, docItem.id);
        onNotify(`Ocupação "${docItem.name}" removida da campanha.`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao remover Ocupação.');
      }
      return;
    }

    setLocalCoC7eHomebrews(deleteLocalCoC7eHomebrew(docItem.id, currentUserUid || 'local_player'));
    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        await deletePersonalHomebrewRule(currentUserUid, docItem.id);
      } catch {
        // Ignore if only local
      }
    }
    onNotify(`Ocupação "${docItem.name}" excluída.`);
  }

  async function handleSaveCpRedHomebrew(params: {
    id?: string;
    name: string;
    scope: 'personal' | 'campaign';
    payload: CpRedRoleRule;
  }): Promise<CpRedHomebrewDoc | null> {
    const payloadJson = JSON.stringify(params.payload);
    const uid = currentUserUid || 'local_player';
    const creatorName = currentUserName || (isGM ? 'Mestre' : 'Jogador');

    if (params.scope === 'campaign' && isRealCampaignContext && uploadContext.gmUid) {
      try {
        const saved = (await saveCampaignHomebrewRule({
          campaignId: uploadContext.campaignId,
          gmUid: uploadContext.gmUid,
          creatorUid: uid,
          creatorName,
          id: params.id,
          systemId: 'cyberpunk_red',
          category: 'role',
          name: params.name,
          payloadJson,
        })) as CpRedHomebrewDoc;
        onNotify(`Role Homebrew "${saved.name}" salva na campanha!`);
        return saved;
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao salvar Role na campanha.');
        return null;
      }
    }

    const localDoc: CpRedHomebrewDoc = {
      id: params.id || `hb_cp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      systemId: 'cyberpunk_red',
      category: 'role',
      name: params.name,
      scope: 'personal',
      creatorUid: uid,
      creatorName,
      payloadJson,
      updatedAtMs: Date.now(),
    };

    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        const saved = (await savePersonalHomebrewRule({
          userId: currentUserUid,
          creatorName,
          id: localDoc.id,
          systemId: 'cyberpunk_red',
          category: 'role',
          name: params.name,
          payloadJson,
        })) as CpRedHomebrewDoc;
        setLocalCpRedHomebrews(saveLocalCpRedHomebrew(saved, currentUserUid));
        onNotify(`Role Homebrew "${saved.name}" salva na sua conta (nuvem)!`);
        return saved;
      } catch {
        setLocalCpRedHomebrews(saveLocalCpRedHomebrew(localDoc, currentUserUid));
        onNotify(`Role Homebrew "${localDoc.name}" salva localmente!`);
        return localDoc;
      }
    }

    setLocalCpRedHomebrews(saveLocalCpRedHomebrew(localDoc, uid));
    onNotify(`Role Homebrew "${localDoc.name}" salva!`);
    return localDoc;
  }

  async function handleDeleteCpRedHomebrew(docItem: CpRedHomebrewDoc) {
    if (docItem.scope === 'campaign' && isRealCampaignContext) {
      try {
        await deleteCampaignHomebrewRule(uploadContext.campaignId, docItem.id);
        onNotify(`Role "${docItem.name}" removida da campanha.`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Erro ao remover Role.');
      }
      return;
    }

    setLocalCpRedHomebrews(deleteLocalCpRedHomebrew(docItem.id, currentUserUid || 'local_player'));
    if (currentUserUid && currentUserUid !== 'local_player') {
      try {
        await deletePersonalHomebrewRule(currentUserUid, docItem.id);
      } catch {
        // Ignore if only local
      }
    }
    onNotify(`Role "${docItem.name}" excluída.`);
  }

  const baseSheet = selectedId ? sheets.find((s) => s.id === selectedId) || null : null;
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

  // Reset selectedId cleanly if the open sheet was deleted; never auto-open a sheet on mount
  useEffect(() => {
    if (selectedId && !sheets.some((s) => s.id === selectedId)) {
      setSelectedId('');
    }
  }, [sheets, selectedId]);

  // Resolve portrait URLs for all character icons in the gallery and session icon bar
  const sheetAvatarSignature = useMemo(
    () => sheets.map((s) => `${s.id}:${s.avatarMediaId || ''}:${s.avatarUrl || ''}`).join('|'),
    [sheets]
  );

  useEffect(() => {
    let alive = true;
    const loadAllAvatars = async () => {
      const next: Record<string, string> = {};
      await Promise.all(
        sheets.map(async (s) => {
          if (!s.avatarMediaId && !s.avatarUrl) return;
          try {
            const url = await resolveMediaUrl(
              s.avatarMediaId || '',
              s.avatarUrl || '',
              uploadContext.campaignId
            );
            if (url) next[s.id] = url;
          } catch {
            // ignore broken/unresolvable avatar
          }
        })
      );
      if (alive) setAvatarUrlsBySheetId(next);
    };
    void loadAllAvatars();
    return () => {
      alive = false;
    };
  }, [sheetAvatarSignature, uploadContext.campaignId]);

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

  const detectedSystemId = useMemo(
    () => detectOfficialSystemId(activeSheet?.templateId, activeSheet?.blocks || []),
    [activeSheet?.templateId, activeSheet?.blocks]
  );

  const activeConditionsState = useMemo(
    () => readSheetConditionsState(activeSheet?.blocks || []),
    [activeSheet?.blocks]
  );

  const activeConditionSummary = useMemo(
    () => computeConditionSummary(detectedSystemId, activeConditionsState),
    [detectedSystemId, activeConditionsState]
  );

  const activeConditionCount =
    activeConditionSummary.activeConditions.length +
    (detectedSystemId === 'dnd5e_2024' && activeConditionSummary.exhaustionLevel > 0 ? 1 : 0);

  function triggerSheetRoll(
    params: {
      sheetName: string;
      label: string;
      formula: string;
      blocks: SheetBlock[];
      critMin?: number;
      critMultiplier?: number;
      fumbleMax?: number;
    },
    rollKind: ConditionRollKind = 'other',
    blockSection?: string
  ) {
    const adjusted = applyConditionsToRoll({
      systemId: detectedSystemId,
      blocks: params.blocks,
      label: params.label,
      formula: params.formula,
      rollKind,
      blockSection,
    });
    return onRollFromSheet({
      ...params,
      label: adjusted.label,
      formula: adjusted.formula,
    });
  }

  function handleQuickRemoveCondition(conditionId: string) {
    if (!activeSheet) return;
    const nextState = {
      ...activeConditionsState,
      activeIds: activeConditionsState.activeIds.filter((id) => id !== conditionId),
    };
    const nextBlocks = applyConditionsStateToBlocks(
      activeSheet.blocks,
      nextState,
      detectedSystemId
    );
    patchSheet({ ...activeSheet, blocks: nextBlocks });
  }

  function handleQuickClearExhaustion() {
    if (!activeSheet) return;
    const nextState = {
      ...activeConditionsState,
      exhaustionLevel: 0,
    };
    const nextBlocks = applyConditionsStateToBlocks(
      activeSheet.blocks,
      nextState,
      detectedSystemId
    );
    patchSheet({ ...activeSheet, blocks: nextBlocks });
  }

  const hasFilterableSkills = useMemo(() => {
    if (!activeSheet) return false;
    return activeSheet.blocks.some((b) => {
      if (b.type === 'attribute' && typeof b.marked === 'boolean') return true;
      if (b.type === 'table' && b.tableHeaders) {
        return b.tableHeaders.some((h) => {
          const k = h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          return k === 'pontos' || k === 'nivel';
        });
      }
      return false;
    });
  }, [activeSheet]);

  // Load persisted Bento spans whenever active sheet switches
  useEffect(() => {
    if (!activeSheet?.id) {
      setBentoSpanBySection({});
      return;
    }
    try {
      const raw = localStorage.getItem(`vtt_bento_spans_${activeSheet.id}`);
      setBentoSpanBySection(raw ? (JSON.parse(raw) as Record<string, 4 | 6 | 12>) : {});
    } catch {
      setBentoSpanBySection({});
    }
    setSheetSearchQuery('');
    setOnlyTrainedSkills(false);
    setActiveSectionTab('all');
  }, [activeSheet?.id]);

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
      // Criar do Zero (Quest Portal style): start with Nível + variable boxes and clean custom category sections
      const ts = Date.now().toString(36);
      const secList = scratchSectionsCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const sections = secList.length > 0 ? secList : ['Principal'];
      initialBlocks = [
        {
          id: `blk_${ts}_var_lvl`,
          type: 'attribute',
          section: sections[0],
          label: 'Nível',
          value: 1,
          boxOnly: true,
          boxMode: 'number',
          boxCols: 3,
          boxBorderColor: '#d97706',
        },
        {
          id: `blk_${ts}_var_ac`,
          type: 'attribute',
          section: sections[0],
          label: 'Defesa / CA',
          vttRole: 'ac',
          value: 10,
          boxOnly: true,
          boxMode: 'number',
          boxCols: 3,
        },
        {
          id: `blk_${ts}_var_class`,
          type: 'attribute',
          section: sections[0],
          label: 'Classe / Origem',
          value: 0,
          text: 'Personalizado',
          boxOnly: true,
          boxMode: 'text',
          boxCols: 3,
        },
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
              ? 'Escreva livremente ou insira fórmulas clicáveis como [1d20 + {Nível}] ou [Espada: 1d8 + 3]. Use "+ Adicionar" para inserir Caixas de Variável (números ou texto lado a lado), atributos roláveis, barras e tabelas.'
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

  async function handleCreateOfficialSystemSheet(systemId: OfficialSystemId) {
    setCreatingOfficialSystemId(systemId);
    try {
      const { meta, blocks } = buildOfficialSystemSheet(systemId);
      const assignedMember =
        isGM && newAssignedPlayerUid
          ? campaignMembers.find((m) => m.uid === newAssignedPlayerUid)
          : undefined;

      const charName = newName.trim() || `Novo Personagem (${meta.shortName})`;
      const id = await onCreateSheet({
        ownerUid: assignedMember ? assignedMember.uid : currentUserUid || undefined,
        ownerName: assignedMember ? assignedMember.displayName : currentUserName || undefined,
        visibility: newInitialVisibility,
        name: charName,
        subtitle: meta.editionLabel,
        systemName: meta.name,
        mode: 'modular',
        blocks,
      });

      if (id) {
        setSelectedId(id);
        setActiveSectionTab('all');
        setNewName('');
        setNewSystem('');
        setShowNewDrawer(false);
        if (systemId === 'dnd5e_2024') {
          setShowDnD5eBuilder(true);
          onNotify(`Ficha D&D 5e (2024) criada! Escolha Classe, Espécie e Origem ou crie Homebrew.`);
        } else if (systemId === 'tormenta20_jda') {
          setShowT20Builder(true);
          onNotify(`Ficha Tormenta 20 (JdA) criada! Configure Raça, Origem, Classe e Divindade ou crie Homebrew.`);
        } else if (systemId === 'coc_7e_ptbr') {
          setShowCoC7eBuilder(true);
          onNotify(`Ficha Chamado de Cthulhu 7ª Ed. criada! Escolha Ocupação, Era e Idade ou crie Homebrew.`);
        } else if (systemId === 'cyberpunk_red') {
          setShowCpRedBuilder(true);
          onNotify(`Ficha Cyberpunk RED criada! Escolha sua Role, Rank e Lifepath ou crie Homebrew.`);
        } else {
          onNotify(`Ficha criada no sistema ${meta.name}!`);
        }
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Erro ao criar ficha do sistema.');
    } finally {
      setCreatingOfficialSystemId(null);
    }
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

  function patchSheet(
    next: CharacterSheet,
    options?: { skipHistory?: boolean; forceHistory?: boolean }
  ) {
    const prevSnapshot = activeSheet && activeSheet.id === next.id ? activeSheet : null;
    if (prevSnapshot && !options?.skipHistory) {
      const now = Date.now();
      const isStructural =
        Boolean(options?.forceHistory) ||
        prevSnapshot.blocks.length !== next.blocks.length ||
        prevSnapshot.blocks.some(
          (b, i) =>
            next.blocks[i]?.id !== b.id ||
            (next.blocks[i]?.section || '') !== (b.section || '')
        );
      const shouldPush = isStructural || now - lastHistoryCommitAtRef.current > 650;
      lastHistoryCommitAtRef.current = now;

      if (shouldPush) {
        setHistoryById((prev) => {
          const entry = prev[next.id] || { past: [], future: [] };
          const past = [...entry.past, prevSnapshot].slice(-MAX_HISTORY);
          return { ...prev, [next.id]: { past, future: [] } };
        });
      } else {
        setHistoryById((prev) => {
          const entry = prev[next.id];
          if (!entry || entry.future.length === 0) return prev;
          return { ...prev, [next.id]: { ...entry, future: [] } };
        });
      }
    }

    lastLocalEditAtRef.current = Date.now();
    setOptimisticById((prev) => ({ ...prev, [next.id]: next }));
    void onUpdateSheet(next);
  }

  const activeHistory = activeSheet ? historyById[activeSheet.id] : undefined;
  const canUndo = Boolean(activeHistory && activeHistory.past.length > 0);
  const canRedo = Boolean(activeHistory && activeHistory.future.length > 0);

  function handleUndo() {
    if (!activeSheet) return;
    const entry = historyById[activeSheet.id];
    if (!entry || entry.past.length === 0) return;
    const target = entry.past[entry.past.length - 1];
    const nextPast = entry.past.slice(0, -1);
    const nextFuture = [activeSheet, ...entry.future].slice(0, MAX_HISTORY);
    setHistoryById((prev) => ({
      ...prev,
      [activeSheet.id]: { past: nextPast, future: nextFuture },
    }));
    patchSheet(target, { skipHistory: true });
    onNotify('Alteração desfeita.');
  }

  function handleRedo() {
    if (!activeSheet) return;
    const entry = historyById[activeSheet.id];
    if (!entry || entry.future.length === 0) return;
    const [target, ...nextFuture] = entry.future;
    const nextPast = [...entry.past, activeSheet].slice(-MAX_HISTORY);
    setHistoryById((prev) => ({
      ...prev,
      [activeSheet.id]: { past: nextPast, future: nextFuture },
    }));
    patchSheet(target, { skipHistory: true });
    onNotify('Alteração refeita.');
  }

  // Global keyboard shortcuts for Undo (Ctrl/Cmd+Z) & Redo (Ctrl+Y / Cmd+Shift+Z)
  useEffect(() => {
    if (!activeSheet) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          handleUndo();
        }
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (canRedo) {
          e.preventDefault();
          handleRedo();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  function getDefaultBentoSpan(
    sectionName: string,
    items: Array<{ block: SheetBlock; index: number }>
  ): 4 | 6 | 12 {
    const hasWideTable = items.some(
      ({ block }) =>
        block.type === 'table' &&
        ((block.tableHeaders?.length || 0) >= 5 || (block.tableRows?.length || 0) >= 12)
    );
    if (hasWideTable || items.length >= 14) return 12;
    const norm = sectionName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (
      norm.includes('identidade') ||
      norm.includes('investigador') ||
      norm.includes('salvaguarda') ||
      norm.includes('caracteristica')
    ) {
      return 6;
    }
    return 6;
  }

  function getSectionBentoSpan(
    sectionName: string,
    items: Array<{ block: SheetBlock; index: number }>
  ): 4 | 6 | 12 {
    return bentoSpanBySection[sectionName] ?? getDefaultBentoSpan(sectionName, items);
  }

  function cycleSectionBentoSpan(
    sectionName: string,
    items: Array<{ block: SheetBlock; index: number }>
  ) {
    if (!activeSheet) return;
    const cur = getSectionBentoSpan(sectionName, items);
    const next: 4 | 6 | 12 = cur === 6 ? 12 : cur === 12 ? 4 : 6;
    const updated = { ...bentoSpanBySection, [sectionName]: next };
    setBentoSpanBySection(updated);
    try {
      localStorage.setItem(`vtt_bento_spans_${activeSheet.id}`, JSON.stringify(updated));
    } catch {
      // ignore storage quota errors
    }
  }

  function getBlockSectionName(block: SheetBlock): string {
    const defaultSec =
      block.type === 'item'
        ? 'Combate & Ações'
        : block.type === 'attribute'
          ? 'Atributos'
          : block.type === 'bar' || block.type === 'counter' || block.type === 'checklist'
            ? 'Recursos'
            : 'Notas & História';
    return (block.section || defaultSec).trim() || defaultSec;
  }

  function handleDropOnSection(targetSection: string) {
    const payload = dragPayloadRef.current;
    dragPayloadRef.current = null;
    setDragOverSection(null);
    setDragOverBlockId(null);
    if (!activeSheet || !payload) return;

    if (payload.kind === 'section') {
      const sourceSection = payload.section;
      if (sourceSection === targetSection) return;
      const sectionOrder = groupedBlocks.map((g) => g.section);
      const fromIdx = sectionOrder.indexOf(sourceSection);
      const toIdx = sectionOrder.indexOf(targetSection);
      if (fromIdx === -1 || toIdx === -1) return;

      const reorderedOrder = [...sectionOrder];
      const [moved] = reorderedOrder.splice(fromIdx, 1);
      reorderedOrder.splice(toIdx, 0, moved);

      const bySection = new Map<string, SheetBlock[]>();
      for (const blk of activeSheet.blocks) {
        const sec = getBlockSectionName(blk);
        const list = bySection.get(sec) || [];
        list.push(blk);
        bySection.set(sec, list);
      }

      const nextBlocks: SheetBlock[] = [];
      for (const sec of reorderedOrder) {
        const list = bySection.get(sec);
        if (list) nextBlocks.push(...list);
      }
      patchSheet({ ...activeSheet, blocks: nextBlocks }, { forceHistory: true });
      return;
    }

    if (payload.kind === 'block') {
      const movingBlock = activeSheet.blocks.find((b) => b.id === payload.blockId);
      if (!movingBlock) return;
      const remaining = activeSheet.blocks.filter((b) => b.id !== payload.blockId);
      let insertAt = remaining.length;
      for (let i = remaining.length - 1; i >= 0; i--) {
        if (getBlockSectionName(remaining[i]) === targetSection) {
          insertAt = i + 1;
          break;
        }
      }
      const movedCopy: SheetBlock = { ...movingBlock, section: targetSection };
      remaining.splice(insertAt, 0, movedCopy);
      patchSheet({ ...activeSheet, blocks: remaining }, { forceHistory: true });
    }
  }

  function handleDropOnBlock(targetBlockId: string, targetSection: string) {
    const payload = dragPayloadRef.current;
    dragPayloadRef.current = null;
    setDragOverSection(null);
    setDragOverBlockId(null);
    if (!activeSheet || !payload) return;

    if (payload.kind === 'section') {
      handleDropOnSection(targetSection);
      return;
    }

    if (payload.blockId === targetBlockId) return;
    const fromIdx = activeSheet.blocks.findIndex((b) => b.id === payload.blockId);
    const toIdxOrig = activeSheet.blocks.findIndex((b) => b.id === targetBlockId);
    if (fromIdx === -1 || toIdxOrig === -1) return;

    const movingBlock: SheetBlock = {
      ...activeSheet.blocks[fromIdx],
      section: targetSection,
    };
    const nextBlocks = [...activeSheet.blocks];
    nextBlocks.splice(fromIdx, 1);
    const nextTargetIdx = nextBlocks.findIndex((b) => b.id === targetBlockId);
    if (nextTargetIdx === -1) {
      nextBlocks.push(movingBlock);
    } else {
      const insertAt = fromIdx < toIdxOrig ? nextTargetIdx + 1 : nextTargetIdx;
      nextBlocks.splice(insertAt, 0, movingBlock);
    }
    patchSheet({ ...activeSheet, blocks: nextBlocks }, { forceHistory: true });
  }

  function handleStepSheetHp(delta: number) {
    if (!activeSheet || !vttStats.hpBlock) return;
    const cur = vttStats.hpBlock.current ?? 0;
    const maxVal = vttStats.hpBlock.max ?? 10;
    const nextCur = Math.max(0, Math.min(maxVal + 999, cur + delta));
    updateBlock(vttStats.hpBlock.id, { current: nextCur });
  }

  function handleStepSheetMana(delta: number) {
    if (!activeSheet || !vttStats.manaBlock) return;
    const cur = vttStats.manaBlock.current ?? 0;
    const maxVal = vttStats.manaBlock.max ?? 10;
    const nextCur = Math.max(0, Math.min(maxVal + 999, cur + delta));
    updateBlock(vttStats.manaBlock.id, { current: nextCur });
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
      // (Avoid overwriting custom formulas or double-counting `{outros}` on derived attributes!)
      const hasDerivedValFormula = Boolean(merged.valueFormula?.trim());
      if (
        merged.type === 'item' &&
        ('linkedAttribute' in patch ||
          'secondaryAttribute' in patch ||
          'diceType' in patch ||
          'bonus' in patch)
      ) {
        merged.formula = buildAutoItemFormula({
          diceType: merged.diceType || '1d20',
          linkedAttribute: merged.linkedAttribute,
          secondaryAttribute: merged.secondaryAttribute,
          bonus: merged.bonus,
        });
      } else if (
        merged.type === 'attribute' &&
        !merged.boxOnly &&
        ('diceType' in patch ||
          (!hasDerivedValFormula && 'bonus' in patch) ||
          ('label' in patch && !('formula' in patch)))
      ) {
        merged.formula = buildAutoItemFormula({
          diceType: merged.diceType || '1d20',
          linkedAttribute: merged.label,
          secondaryAttribute: merged.secondaryAttribute,
          bonus: hasDerivedValFormula ? 0 : merged.bonus,
        });
      }
      return merged;
    });
    // Auto-recalculate any dynamic modifier attributes (`valueFormula`), conditional rules, table vars, and resource bars (`maxFormula`)
    let blocks =
      'value' in patch ||
      'text' in patch ||
      'valueFormula' in patch ||
      'maxFormula' in patch ||
      'label' in patch ||
      'marked' in patch ||
      'bonus' in patch ||
      'current' in patch ||
      'max' in patch ||
      'count' in patch ||
      'tableRows' in patch ||
      'tableHeaders' in patch ||
      'checklistItems' in patch
        ? recalculateDerivedBars(mapped)
        : mapped;

    // Auto-trigger system-specific Level Up / Rank Up / Derived Stat sync without cross-system interference
    const editedBlock = blocks.find((b) => b.id === blockId);
    const editedNormLabel = (editedBlock?.label || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim();

    if (detectedSystemId === 'dnd5e_2024' && 'value' in patch && editedNormLabel === 'nivel') {
      const synced = syncDnD5eLevelChangeOnBlocks({
        blocks,
        nextLevel: Number(patch.value ?? 1),
        ruleset: dnd5eRuleset,
      });
      if (synced.applied) {
        blocks = synced.blocks;
        if (synced.newlyUnlocked.length > 0) {
          onNotify(
            `Nível ${synced.level}! Desbloqueado: ${synced.newlyUnlocked.slice(0, 3).join(' · ')}`
          );
        }
      }
    } else if (detectedSystemId === 'tormenta20_jda' && 'value' in patch && editedNormLabel === 'nivel') {
      blocks = syncT20LevelChangeOnBlocks(blocks, Number(patch.value ?? 1), t20Ruleset);
    } else if (
      detectedSystemId === 'coc_7e_ptbr' &&
      ('value' in patch || 'text' in patch) &&
      (editedNormLabel === 'idade' ||
        editedNormLabel === 'era' ||
        editedNormLabel === 'forca' ||
        editedNormLabel === 'tamanho' ||
        editedNormLabel === 'nivel de credito')
    ) {
      blocks = syncCoC7eDerivedFieldsOnBlocks(blocks);
    } else if (
      detectedSystemId === 'cyberpunk_red' &&
      'value' in patch &&
      editedNormLabel === 'role rank'
    ) {
      blocks = syncCpRedRankChangeOnBlocks(blocks, Number(patch.value ?? 4), cpRedRoles);
    }

    patchSheet({ ...activeSheet, blocks });
  }

  function addVariableBox(
    presetKind: 'number' | 'text' | 'level' = 'number',
    explicitSection?: string,
    insertAfterIndex?: number,
    cols: 1 | 2 | 3 | 4 = 3
  ) {
    if (!activeSheet) return;
    const id = `var_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const targetSec =
      explicitSection?.trim() ||
      addBlockTargetSection.trim() ||
      (activeSectionTab !== 'all' ? activeSectionTab : 'Atributos');

    const newBox: SheetBlock =
      presetKind === 'level'
        ? {
            id,
            type: 'attribute',
            section: targetSec,
            label: 'Nível',
            value: 1,
            boxOnly: true,
            boxMode: 'number',
            boxCols: cols,
            boxBorderColor: '#d97706',
          }
        : presetKind === 'text'
          ? {
              id,
              type: 'attribute',
              section: targetSec,
              label: 'Variável de Texto',
              value: 0,
              text: 'Valor',
              boxOnly: true,
              boxMode: 'text',
              boxCols: cols,
            }
          : {
              id,
              type: 'attribute',
              section: targetSec,
              label: 'Nova Variável',
              value: 10,
              boxOnly: true,
              boxMode: 'number',
              boxCols: cols,
            };

    const rawCopy = [...activeSheet.blocks];
    if (
      typeof insertAfterIndex === 'number' &&
      insertAfterIndex >= 0 &&
      insertAfterIndex < rawCopy.length
    ) {
      rawCopy.splice(insertAfterIndex + 1, 0, newBox);
    } else {
      rawCopy.push(newBox);
    }
    const nextBlocks = recalculateDerivedBars(rawCopy);
    patchSheet({ ...activeSheet, blocks: nextBlocks });
    setOpenSectionQuickAdd(null);
    if (presetKind !== 'level') {
      setInlineEditLabelId(id);
    }
  }

  function handleStepSheetLevel(delta: number) {
    if (!activeSheet) return;
    if (vttStats.levelBlock) {
      const nextLvl = Math.max(0, (vttStats.levelBlock.value ?? 1) + delta);
      updateBlock(vttStats.levelBlock.id, { value: nextLvl });
      return;
    }
    // If the sheet doesn't have a Nível block yet, create one at the top of the first section
    const id = `var_lvl_${Date.now().toString(36)}`;
    const firstSec = activeSheet.blocks[0]?.section || 'Atributos';
    const lvlBlock: SheetBlock = {
      id,
      type: 'attribute',
      section: firstSec,
      label: 'Nível',
      value: Math.max(1, 1 + delta),
      boxOnly: true,
      boxMode: 'number',
      boxCols: 3,
      boxBorderColor: '#d97706',
    };
    const nextBlocks = recalculateDerivedBars([lvlBlock, ...activeSheet.blocks]);
    patchSheet({ ...activeSheet, blocks: nextBlocks });
    onNotify('Caixa de Nível adicionada à ficha!');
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

  function addBlock(
    type: SheetBlockType,
    explicitSection?: string,
    insertAfterIndex?: number
  ) {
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
        label: 'Novo Recurso (PV / Mana / Sanidade)',
        current: 10,
        max: 10,
        barColor: '#8f2d2d',
      },
      attribute: {
        id,
        type: 'attribute',
        section: targetSec || 'Atributos',
        label: 'Novo Atributo / Perícia',
        value: inferredDice === '1d100' ? 50 : 2,
        diceType: inferredDice,
        formula: buildAutoItemFormula({
          diceType: inferredDice,
          linkedAttribute: 'Novo Atributo / Perícia',
        }),
      },
      item: {
        id,
        type: 'item',
        section: targetSec || 'Combate & Ações',
        label: 'Nova Ação / Rolagem',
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
        label: 'Bloco de Texto',
        text: '',
      },
      callout: {
        id,
        type: 'callout',
        section: targetSec || 'Notas & História',
        label: 'Destaque / Passiva',
        calloutTone: 'amber',
        text: '',
      },
      table: {
        id,
        type: 'table',
        section: targetSec || 'Inventário & Tabelas',
        label: 'Tabela Interativa',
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

    const rawCopy = [...activeSheet.blocks];
    if (
      typeof insertAfterIndex === 'number' &&
      insertAfterIndex >= 0 &&
      insertAfterIndex < rawCopy.length
    ) {
      rawCopy.splice(insertAfterIndex + 1, 0, defaults[type]);
    } else {
      rawCopy.push(defaults[type]);
    }

    const nextBlocks = recalculateDerivedBars(rawCopy);
    patchSheet({ ...activeSheet, blocks: nextBlocks });
    setOpenSectionQuickAdd(null);
    if (type === 'attribute') {
      setInlineEditLabelId(id);
    } else if (type === 'item') {
      setExpandedItemConfigId(id);
    }
  }

  function duplicateBlock(blockId: string) {
    if (!activeSheet) return;
    const idx = activeSheet.blocks.findIndex((b) => b.id === blockId);
    if (idx === -1) return;
    const orig = activeSheet.blocks[idx];
    const newId = `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const clone: SheetBlock = {
      ...orig,
      id: newId,
      label: `${orig.label} (Cópia)`,
      checklistItems: orig.checklistItems?.map((ci, i) => ({
        ...ci,
        id: `chk_${newId}_${i}`,
      })),
      tableRows: orig.tableRows?.map((r) => [...r]),
    };
    const copy = [...activeSheet.blocks];
    copy.splice(idx + 1, 0, clone);
    patchSheet({ ...activeSheet, blocks: recalculateDerivedBars(copy) });
    onNotify(`Bloco "${orig.label}" duplicado.`);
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
                void triggerSheetRoll(
                  {
                    sheetName: activeSheet.name,
                    label: seg.label || defaultLabel,
                    formula: seg.formula,
                    blocks: activeSheet.blocks,
                    critMin: sheetDefaultCrit.critMin,
                    critMultiplier: sheetDefaultCrit.critMultiplier,
                    fumbleMax: sheetDefaultCrit.fumbleMax,
                  },
                  'other'
                )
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

    const normSearch = sheetSearchQuery
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');

    const getVisibleTableRowEntries = (block: SheetBlock) => {
      const headers = block.tableHeaders || [];
      const pointsColIdx = headers.findIndex((h) => {
        const k = h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return k === 'pontos' || k === 'nivel';
      });
      const labelMatchesSearch =
        normSearch.length > 0 &&
        block.label
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .includes(normSearch);

      return (block.tableRows || [])
        .map((row, rowIdx) => ({ row, rowIdx }))
        .filter(({ row }) => {
          if (onlyTrainedSkills && pointsColIdx !== -1) {
            const rawNum = parseFloat((row[pointsColIdx] || '0').replace(',', '.'));
            if (!Number.isFinite(rawNum) || rawNum <= 0) return false;
          }
          if (normSearch && !labelMatchesSearch) {
            const rowMatch = row.some((cell) =>
              (cell || '')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .includes(normSearch)
            );
            if (!rowMatch) return false;
          }
          return true;
        });
    };

    const allGroups = groupedBlocks
      .filter((g) => !hiddenSections[g.section])
      .map((g) => {
        if (!normSearch && !onlyTrainedSkills) return g;
        const secMatches =
          normSearch.length > 0 &&
          g.section
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .includes(normSearch);

        const filteredItems = g.items.filter(({ block }) => {
          if (block.type === 'table') {
            const headers = block.tableHeaders || [];
            const isSkillTbl = headers.some((h) => {
              const k = h.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
              return k === 'pontos' || k === 'nivel';
            });
            const visibleRows = getVisibleTableRowEntries(block);
            if (normSearch && !secMatches && visibleRows.length === 0) {
              const lblMatch = block.label
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .includes(normSearch);
              if (!lblMatch) return false;
            }
            if (onlyTrainedSkills && isSkillTbl && visibleRows.length === 0) {
              return false;
            }
            return true;
          }

          if (onlyTrainedSkills && block.type === 'attribute' && typeof block.marked === 'boolean') {
            if (!block.marked) return false;
          }

          if (normSearch && !secMatches) {
            const haystack = [
              block.label,
              block.text || '',
              block.attrTag || '',
              ...(block.checklistItems || []).map((c) => c.label),
            ]
              .join(' ')
              .toLowerCase()
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '');
            if (!haystack.includes(normSearch)) return false;
          }
          return true;
        });

        return { ...g, items: filteredItems };
      })
      .filter((g) => g.items.length > 0 || (!normSearch && !onlyTrainedSkills));

    const visibleGroups =
      activeSectionTab === 'all' || normSearch
        ? allGroups
        : allGroups.filter((g) => g.section === activeSectionTab);

    return (
      <div className={isA4View ? 'space-y-6' : 'space-y-8'}>
        {/* CRPG Category Tabs + Instant Search & Trained Filter */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-4 border-b vtt-border pb-3 overflow-x-auto">
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => setActiveSectionTab('all')}
                className={`pb-1 text-xs font-semibold whitespace-nowrap transition-colors border-b-2 ${
                  activeSectionTab === 'all'
                    ? 'vtt-accent-text border-current'
                    : 'vtt-muted border-transparent hover:opacity-100'
                }`}
              >
                Tudo
              </button>
              {groupedBlocks.map((g) => (
                <button
                  key={g.section}
                  type="button"
                  onClick={() => setActiveSectionTab(g.section)}
                  className={`pb-1 text-xs font-semibold whitespace-nowrap transition-colors border-b-2 ${
                    activeSectionTab === g.section
                      ? 'vtt-accent-text border-current'
                      : 'vtt-muted border-transparent hover:opacity-100'
                  }`}
                >
                  {g.section}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setActiveSectionTab('__conditions__')}
                className={`pb-1 text-xs font-semibold whitespace-nowrap transition-colors border-b-2 inline-flex items-center gap-1.5 ${
                  activeSectionTab === '__conditions__'
                    ? 'text-red-500 border-red-500'
                    : activeConditionCount > 0
                      ? 'text-red-500/90 border-transparent hover:text-red-500'
                      : 'vtt-muted border-transparent hover:opacity-100'
                }`}
                title="Marcar condições ativas e aplicar efeitos automaticamente na ficha"
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Condições</span>
                {activeConditionCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] leading-none font-bold bg-red-600 text-white">
                    {activeConditionCount}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowNewSectionInput((v) => !v)}
              className="text-xs font-medium vtt-muted hover:opacity-100 whitespace-nowrap shrink-0"
              title="Criar nova aba"
            >
              + Aba
            </button>
          </div>

          {/* Active Conditions Compact Banner when browsing other tabs */}
          {activeSectionTab !== '__conditions__' && activeConditionCount > 0 && (
            <div className="px-3.5 py-2.5 border border-red-500/40 bg-red-500/5 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-red-500 inline-flex items-center gap-1 mr-1">
                  <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                  <span>Condições Ativas:</span>
                </span>
                {detectedSystemId === 'dnd5e_2024' &&
                  activeConditionSummary.exhaustionLevel > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border border-amber-500/50 bg-amber-500/15 text-amber-600 dark:text-amber-400">
                      <span>
                        Exaustão {activeConditionSummary.exhaustionLevel} (-
                        {activeConditionSummary.exhaustionLevel * 2})
                      </span>
                      <button
                        type="button"
                        onClick={handleQuickClearExhaustion}
                        className="opacity-70 hover:opacity-100"
                        title="Zerar Exaustão"
                        aria-label="Zerar Exaustão"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  )}
                {activeConditionSummary.activeConditions.map((cond) => (
                  <span
                    key={cond.id}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold border ${
                      cond.tone === 'buff'
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                        : 'border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400'
                    }`}
                    title={cond.summary}
                  >
                    <span>{cond.name}</span>
                    <button
                      type="button"
                      onClick={() => handleQuickRemoveCondition(cond.id)}
                      className="opacity-70 hover:opacity-100"
                      title={`Remover ${cond.name}`}
                      aria-label={`Remover ${cond.name}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setActiveSectionTab('__conditions__')}
                className="text-[11px] font-semibold text-red-500 hover:underline whitespace-nowrap"
              >
                Gerenciar condições →
              </button>
            </div>
          )}

          {/* Instant Sheet Search + Trained-Only Filter */}
          {activeSectionTab !== '__conditions__' && (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="relative flex-1 min-w-[180px] max-w-md">
              <Search className="w-3.5 h-3.5 vtt-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={sheetSearchQuery}
                onChange={(e) => setSheetSearchQuery(e.target.value)}
                placeholder="Buscar atributo, perícia, arma ou item..."
                className="w-full pl-8 pr-7 py-1.5 text-xs border vtt-border vtt-surface"
              />
              {sheetSearchQuery && (
                <button
                  type="button"
                  onClick={() => setSheetSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 vtt-muted hover:vtt-text"
                  aria-label="Limpar busca"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              {hasFilterableSkills && (
                <button
                  type="button"
                  onClick={() => setOnlyTrainedSkills((v) => !v)}
                  className={`px-2.5 py-1.5 text-xs font-medium border transition-colors inline-flex items-center gap-1.5 ${
                    onlyTrainedSkills
                      ? 'vtt-accent-btn border-transparent'
                      : 'vtt-surface vtt-border vtt-muted hover:vtt-text'
                  }`}
                  title="Mostrar apenas perícias treinadas ou com pontos alocados"
                >
                  <Filter className="w-3 h-3" />
                  <span>Só treinadas</span>
                </button>
              )}
              {isA4View && (
                <span className="hidden md:inline text-[11px] vtt-muted">
                  Arraste os módulos pelo ícone ⋮⋮ para reorganizar o Bento
                </span>
              )}
            </div>
          </div>
          )}

          {showNewSectionInput && (
            <form
              onSubmit={handleCreateNewSection}
              className="p-4 vtt-canvas flex items-center gap-3"
            >
              <input
                type="text"
                value={newSectionName}
                onChange={(e) => setNewSectionName(e.target.value)}
                maxLength={48}
                placeholder="Nome da aba (ex: Magias, Inventário)..."
                className="flex-1 px-3 py-2 text-xs border vtt-border vtt-surface"
              />
              <button
                type="submit"
                disabled={!newSectionName.trim()}
                className="px-4 py-2 text-xs font-semibold vtt-accent-btn disabled:opacity-45 whitespace-nowrap"
              >
                Criar
              </button>
              <button
                type="button"
                onClick={() => setShowNewSectionInput(false)}
                className="text-xs vtt-muted hover:opacity-100 px-2"
              >
                Cancelar
              </button>
            </form>
          )}

          {/* Save Active Sheet as Shareable System Template (Progressive Disclosure) */}
          {showSaveTemplateBox && (
            <form
              onSubmit={handleSaveCurrentAsTemplate}
              className="p-6 vtt-canvas space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold font-typewriter">Salvar como Modelo</span>
                <button
                  type="button"
                  onClick={() => setShowSaveTemplateBox(false)}
                  className="text-xs vtt-muted hover:opacity-100"
                >
                  Fechar
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  value={tplName}
                  onChange={(e) => setTplName(e.target.value)}
                  maxLength={100}
                  placeholder="Nome do modelo"
                  className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                />
                <input
                  type="text"
                  value={tplSystem}
                  onChange={(e) => setTplSystem(e.target.value)}
                  maxLength={80}
                  placeholder="Sistema"
                  className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                />
              </div>
              <input
                type="text"
                value={tplDescription}
                onChange={(e) => setTplDescription(e.target.value)}
                maxLength={300}
                placeholder="Descrição opcional"
                className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
              />
              {onSaveCampaignTemplate && (
                <label className="flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tplShareWithCampaign}
                    onChange={(e) => setTplShareWithCampaign(e.target.checked)}
                    className="accent-amber-600"
                  />
                  <span>Compartilhar com a mesa</span>
                </label>
              )}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => {
                      const draft = buildTemplatePayloadFromActive();
                      if (!draft) return;
                      void handleCopyTemplateCode({ id: 'draft', ...draft });
                    }}
                    className="text-xs vtt-muted hover:opacity-100 underline underline-offset-4"
                  >
                    Copiar código
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const draft = buildTemplatePayloadFromActive();
                      if (!draft) return;
                      handleDownloadTemplateJson({ id: 'draft', ...draft });
                    }}
                    className="text-xs vtt-muted hover:opacity-100 underline underline-offset-4"
                  >
                    Baixar .JSON
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={savingTemplate}
                  className="px-4 py-2 text-xs font-semibold vtt-accent-btn disabled:opacity-50"
                >
                  {savingTemplate ? 'Salvando...' : 'Salvar Modelo'}
                </button>
              </div>
            </form>
          )}

          {/* Toggleable Section Visibility Pills (Progressive Disclosure) */}
          {showSectionFilterBar && groupedBlocks.length > 0 && (
            <div className="p-5 vtt-canvas space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Abas Visíveis</span>
                <button
                  type="button"
                  onClick={() => {
                    setHiddenSections({});
                    setCollapsedSections({});
                  }}
                  className="text-xs vtt-accent-text hover:underline"
                >
                  Mostrar todas
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {groupedBlocks.map((g) => {
                  const isHidden = Boolean(hiddenSections[g.section]);
                  return (
                    <button
                      key={g.section}
                      type="button"
                      onClick={() => toggleSectionHidden(g.section)}
                      className={`px-3 py-1.5 text-xs border transition-colors ${
                        isHidden
                          ? 'vtt-canvas vtt-border vtt-muted opacity-55 line-through'
                          : 'vtt-surface vtt-border font-semibold'
                      }`}
                    >
                      {g.section}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Unified Progressive Disclosure "+ Adicionar" Drawer */}
          {(showAddBlockMenu || showQuickTools) && (
            <div className="p-6 vtt-canvas space-y-6">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold font-typewriter">Adicionar à Ficha</span>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddBlockMenu(false);
                    setShowQuickTools(false);
                  }}
                  className="text-xs vtt-muted hover:opacity-100"
                >
                  Fechar
                </button>
              </div>

              {/* Guided Item / Action Creator */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setShowItemCreator((v) => !v)}
                    className="px-4 py-2.5 text-xs font-semibold vtt-accent-btn flex items-center gap-2"
                  >
                    <Swords className="w-3.5 h-3.5" />
                    {showItemCreator ? 'Ocultar criador de item' : '+ Novo Item ou Habilidade'}
                  </button>

                  <input
                    type="text"
                    value={
                      addBlockTargetSection ||
                      (activeSectionTab !== 'all' && activeSectionTab !== '__conditions__'
                        ? activeSectionTab
                        : '')
                    }
                    onChange={(e) => setAddBlockTargetSection(e.target.value)}
                    placeholder="Aba destino (automático)"
                    className="px-3 py-2 text-xs border vtt-border vtt-surface w-44"
                  />
                </div>

                {showItemCreator && (
                  <form
                    onSubmit={handleCreateCustomItem}
                    className="p-5 vtt-surface space-y-4"
                  >
                    <input
                      type="text"
                      required
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      placeholder="Nome (ex: Espada Longa, Feitiço, Furtividade)"
                      className="w-full px-3.5 py-2.5 text-xs border vtt-border vtt-canvas"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-xs font-medium block">Atributo</span>
                        <select
                          value={itemAttr1}
                          onChange={(e) => setItemAttr1(e.target.value)}
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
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
                        <span className="text-xs font-medium block">2º Atributo (opcional)</span>
                        <select
                          value={itemAttr2}
                          onChange={(e) => setItemAttr2(e.target.value)}
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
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

                    <div className="grid grid-cols-3 gap-3">
                      <label className="col-span-2 space-y-1">
                        <span className="text-xs font-medium block">Dado</span>
                        <select
                          value={itemDice}
                          onChange={(e) => setItemDice(e.target.value)}
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                        >
                          {ITEM_DICE_OPTIONS.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </label>

                      <label className="space-y-1">
                        <span className="text-xs font-medium block">Bônus</span>
                        <input
                          type="number"
                          value={itemBonus}
                          onChange={(e) => setItemBonus(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas text-center tabular-nums"
                        />
                      </label>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium">Dano / Efeito (opcional)</span>
                        {sheetAttributes.length > 0 && (
                          <div className="flex items-center gap-1.5">
                            {sheetAttributes.slice(0, 3).map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() =>
                                  setItemDamage((prev) =>
                                    prev ? `${prev} + {${a.label}}` : `1d8 + {${a.label}}`
                                  )
                                }
                                className="px-2 py-0.5 text-[11px] vtt-canvas hover:vtt-subtle"
                              >
                                + {a.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <FormulaAutocompleteInput
                        value={itemDamage}
                        onChange={setItemDamage}
                        sheet={activeSheet}
                        campaignSystem={campaignSystem}
                        mode="roll"
                        placeholder="Ex: 1d8 + for"
                        className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas font-mono"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <label className="space-y-1">
                        <span className="text-xs font-medium block">Crítico</span>
                        <select
                          value={itemCritMin}
                          onChange={(e) => setItemCritMin(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                        >
                          <option value={20}>20</option>
                          <option value={19}>19–20</option>
                          <option value={18}>18–20</option>
                          <option value={17}>17–20</option>
                          <option value={16}>16–20</option>
                          <option value={15}>15–20</option>
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span className="text-xs font-medium block">Multiplicador</span>
                        <select
                          value={itemCritMult}
                          onChange={(e) => setItemCritMult(Number(e.target.value))}
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                        >
                          <option value={2}>x2</option>
                          <option value={3}>x3</option>
                          <option value={4}>x4</option>
                        </select>
                      </label>
                    </div>

                    <input
                      type="text"
                      value={itemNotes}
                      onChange={(e) => setItemNotes(e.target.value)}
                      placeholder="Notas curtas (opcional)"
                      className="w-full px-3 py-2 text-xs border vtt-border vtt-canvas"
                    />

                    <button
                      type="submit"
                      disabled={!itemName.trim()}
                      className="w-full py-2.5 text-xs font-semibold vtt-accent-btn disabled:opacity-50"
                    >
                      Adicionar Item
                    </button>
                  </form>
                )}
              </div>

              {/* Quick 1-Line Add Attribute Form */}
              <div className="space-y-2">
                <form onSubmit={handleQuickAddAttribute} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={quickAttrName}
                    onChange={(e) => setQuickAttrName(e.target.value)}
                    placeholder="Novo atributo rápido (ex: Força, Vigor)..."
                    className="flex-1 min-w-0 px-3 py-2 text-xs border vtt-border vtt-surface"
                  />
                  <input
                    type="number"
                    value={quickAttrVal}
                    onChange={(e) => setQuickAttrVal(Number(e.target.value))}
                    className="w-16 px-2 py-2 text-xs text-center tabular-nums border vtt-border vtt-surface"
                    title="Valor"
                  />
                  <button
                    type="submit"
                    disabled={!quickAttrName.trim()}
                    className="px-3.5 py-2 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle disabled:opacity-40 whitespace-nowrap shrink-0"
                  >
                    + Atributo
                  </button>
                </form>

                {quickAttrName.trim().length > 0 && quickAttrSuggestions.length > 0 && (
                  <div className="flex items-center gap-2 flex-wrap">
                    {quickAttrSuggestions.map((sug) => (
                      <button
                        key={sug.name}
                        type="button"
                        onClick={() => setQuickAttrName(sug.name)}
                        className="px-2.5 py-1 text-[11px] vtt-surface hover:vtt-subtle"
                      >
                        {sug.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Clean Widget Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => addVariableBox('number')}
                  className="py-2.5 px-3 text-xs font-semibold border border-amber-500/40 vtt-surface hover:vtt-subtle text-left"
                  title="Caixa minimalista só com um número (direto ou por fórmula) e o título acima"
                >
                  + Caixa de Número (Só Valor)
                </button>
                <button
                  type="button"
                  onClick={() => addVariableBox('text')}
                  className="py-2.5 px-3 text-xs font-semibold border border-amber-500/40 vtt-surface hover:vtt-subtle text-left"
                  title="Caixa minimalista para guardar variáveis de texto com o título acima"
                >
                  + Caixa de Texto (Variável)
                </button>
                <button
                  type="button"
                  onClick={() => addVariableBox('level')}
                  className="py-2.5 px-3 text-xs font-semibold border border-amber-500/40 vtt-surface hover:vtt-subtle text-left"
                  title="Adiciona uma caixa de Nível ({Nível}) para usar em fórmulas"
                >
                  + Caixa de Nível
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('attribute')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Atributo / Perícia (Rolável)
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('item')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Ação / Rolagem
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('bar')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Barra (PV / Mana)
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('checklist')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Caixas / Slots
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('counter')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Contador
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('table')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Tabela
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('callout')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Destaque
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('divider')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Divisor
                </button>
                <button
                  type="button"
                  onClick={() => addBlock('text')}
                  className="py-2.5 px-3 text-xs font-medium vtt-surface hover:vtt-subtle text-left"
                >
                  + Texto / Notas
                </button>
              </div>

              {/* System Intelligence Summary (Progressive Disclosure) */}
              <details className="vtt-surface p-3.5">
                <summary className="text-xs font-medium cursor-pointer list-none flex items-center justify-between">
                  <span>Regras de {systemProfile.name}</span>
                  <span className="text-[11px] vtt-muted font-mono">
                    {systemProfile.baseDie} · Crít {sheetDefaultCrit.critMin}+
                  </span>
                </summary>
                <div className="pt-3 mt-3 border-t vtt-border space-y-2.5 text-xs">
                  {systemProfile.derivedRules.map((rule) => (
                    <div
                      key={rule.resourceName}
                      className="flex items-center justify-between gap-2 py-1"
                    >
                      <span className="font-medium">{rule.resourceName}</span>
                      <code className="text-[11px] font-mono vtt-accent-text">
                        {rule.suggestedFormula}
                      </code>
                    </div>
                  ))}
                  {missingBarSuggestions.length > 0 && (
                    <div className="flex items-center gap-2 flex-wrap pt-1">
                      {missingBarSuggestions.map((barRec) => (
                        <button
                          key={barRec.name}
                          type="button"
                          onClick={() => handleAddRecommendedBar(barRec)}
                          className="px-2.5 py-1 text-[11px] vtt-canvas hover:vtt-subtle"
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

        {/* Dedicated Final Tab: Condições (Automatic Live Rules Engine) */}
        {activeSectionTab === '__conditions__' ? (
          <SheetConditionsTab
            systemId={detectedSystemId}
            blocks={activeSheet.blocks}
            isA4View={isA4View}
            onApplyBlocks={(nextBlocks, msg) => {
              patchSheet({ ...activeSheet, blocks: nextBlocks });
              if (msg) onNotify(msg);
            }}
          />
        ) : visibleGroups.length === 0 && (normSearch || onlyTrainedSkills) ? (
          <div className="p-8 vtt-surface text-center space-y-2">
            <p className="text-xs font-semibold">Nenhum item encontrado com esse filtro.</p>
            <button
              type="button"
              onClick={() => {
                setSheetSearchQuery('');
                setOnlyTrainedSkills(false);
              }}
              className="text-xs vtt-accent-text hover:underline"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
        <div
          className={
            isA4View
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-5 items-start'
              : 'space-y-6'
          }
        >
          {visibleGroups.map((group) => {
            const isCollapsed = Boolean(collapsedSections[group.section]);
            const isRenamingThisSection = renamingSectionName === group.section;
            const bentoSpan = getSectionBentoSpan(group.section, group.items);
            const bentoColClass = !isA4View
              ? ''
              : bentoSpan === 4
                ? 'lg:col-span-4'
                : bentoSpan === 6
                  ? 'lg:col-span-6'
                  : 'lg:col-span-12';
            const bentoSpanLabel =
              bentoSpan === 4 ? '1/3' : bentoSpan === 6 ? '1/2' : 'Inteira';
            const isSectionDropTarget = dragOverSection === group.section;

            return (
              <section
                key={group.section}
                onDragOver={(e) => {
                  if (!dragPayloadRef.current) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOverSection !== group.section) {
                    setDragOverSection(group.section);
                  }
                }}
                onDragLeave={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                    setDragOverSection((cur) => (cur === group.section ? null : cur));
                  }
                }}
                onDrop={(e) => {
                  if (!dragPayloadRef.current) return;
                  e.preventDefault();
                  handleDropOnSection(group.section);
                }}
                className={`${bentoColClass} vtt-surface p-5 sm:p-6 space-y-5 transition-all ${
                  isSectionDropTarget
                    ? 'ring-2 ring-amber-500/80 shadow-lg'
                    : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  {isRenamingThisSection ? (
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <input
                        type="text"
                        value={renameSectionValue}
                        onChange={(e) => setRenameSectionValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCommitRenameSection(group.section);
                          if (e.key === 'Escape') setRenamingSectionName(null);
                        }}
                        className="flex-1 px-2.5 py-1 text-xs font-bold border vtt-border vtt-canvas"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => handleCommitRenameSection(group.section)}
                        className="px-3 py-1 text-xs font-semibold vtt-accent-btn"
                      >
                        Salvar
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        draggable
                        onDragStart={(e) => {
                          dragPayloadRef.current = {
                            kind: 'section',
                            section: group.section,
                          };
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData(
                            'application/x-vtt-sheet-bento',
                            JSON.stringify(dragPayloadRef.current)
                          );
                        }}
                        onDragEnd={() => {
                          dragPayloadRef.current = null;
                          setDragOverSection(null);
                          setDragOverBlockId(null);
                        }}
                        className="p-0.5 -ml-1 vtt-muted hover:vtt-text cursor-grab active:cursor-grabbing shrink-0"
                        title="Arraste para mover este módulo na ficha"
                      >
                        <GripVertical className="w-4 h-4" />
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSectionCollapsed(group.section)}
                        className="flex items-center gap-1.5 text-left min-w-0"
                      >
                        {isCollapsed ? (
                          <ChevronRight className="w-4 h-4 vtt-accent-text shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 vtt-accent-text shrink-0" />
                        )}
                        <h3 className="text-xs font-bold uppercase tracking-widest font-typewriter truncate">
                          {group.section}
                        </h3>
                      </button>
                    </div>
                  )}

                  <div className="flex items-center gap-3 shrink-0">
                    {isA4View && !isRenamingThisSection && (
                      <button
                        type="button"
                        onClick={() => cycleSectionBentoSpan(group.section, group.items)}
                        className="px-2 py-0.5 text-[10px] font-mono border vtt-border vtt-canvas vtt-muted hover:vtt-text"
                        title="Alternar largura do módulo no Bento (1/3 · 1/2 · Inteira)"
                      >
                        {bentoSpanLabel}
                      </button>
                    )}
                    {!isRenamingThisSection && (
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingSectionName(group.section);
                          setRenameSectionValue(group.section);
                        }}
                        className="text-[11px] vtt-muted hover:opacity-100"
                      >
                        Renomear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setOpenSectionQuickAdd((cur) =>
                          cur === group.section ? null : group.section
                        )
                      }
                      className="text-[11px] font-medium vtt-accent-text hover:underline"
                    >
                      {openSectionQuickAdd === group.section ? 'Fechar' : '+ Adicionar'}
                    </button>
                  </div>
                </div>

                {/* Inline Notion-style Slash / Block Picker for this Section */}
                {openSectionQuickAdd === group.section && (
                  <div className="p-3.5 vtt-canvas border vtt-border space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold vtt-muted">
                        Inserir bloco em <strong className="vtt-text">{group.section}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAddBlockTargetSection(group.section);
                          setShowAddBlockMenu(true);
                          setOpenSectionQuickAdd(null);
                        }}
                        className="text-[11px] vtt-accent-text hover:underline"
                      >
                        Criador avançado
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => addVariableBox('number', group.section)}
                        className="px-2.5 py-1.5 text-xs font-semibold border border-amber-500/50 vtt-surface hover:vtt-accent-btn hover:border-transparent transition-colors"
                      >
                        + Caixa de Número
                      </button>
                      <button
                        type="button"
                        onClick={() => addVariableBox('text', group.section)}
                        className="px-2.5 py-1.5 text-xs font-semibold border border-amber-500/50 vtt-surface hover:vtt-accent-btn hover:border-transparent transition-colors"
                      >
                        + Caixa de Texto
                      </button>
                      <button
                        type="button"
                        onClick={() => addVariableBox('level', group.section)}
                        className="px-2.5 py-1.5 text-xs font-semibold border border-amber-500/50 vtt-surface hover:vtt-accent-btn hover:border-transparent transition-colors"
                      >
                        + Nível
                      </button>
                      {(
                        [
                          ['attribute', '+ Atributo / Perícia (Rolável)'],
                          ['item', '+ Ação / Rolagem'],
                          ['text', '+ Texto / Notas'],
                          ['callout', '+ Destaque'],
                          ['bar', '+ Barra (PV/Mana)'],
                          ['table', '+ Tabela'],
                          ['checklist', '+ Checklist'],
                          ['counter', '+ Contador'],
                          ['divider', '+ Divisor'],
                        ] as Array<[SheetBlockType, string]>
                      ).map(([bType, bLabel]) => (
                        <button
                          key={bType}
                          type="button"
                          onClick={() => addBlock(bType, group.section)}
                          className="px-2.5 py-1.5 text-xs font-medium border vtt-border vtt-surface hover:vtt-accent-btn hover:border-transparent transition-colors"
                        >
                          {bLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {!isCollapsed && (
                  <div className="grid grid-cols-12 gap-3.5 items-start">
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

                      const isBlockDropTarget = dragOverBlockId === block.id;
                      const blockDropProps = {
                        onDragOver: (e: React.DragEvent) => {
                          if (dragPayloadRef.current?.kind !== 'block') return;
                          e.preventDefault();
                          e.stopPropagation();
                          e.dataTransfer.dropEffect = 'move';
                          if (dragOverBlockId !== block.id) {
                            setDragOverBlockId(block.id);
                          }
                        },
                        onDrop: (e: React.DragEvent) => {
                          if (dragPayloadRef.current?.kind !== 'block') return;
                          e.preventDefault();
                          e.stopPropagation();
                          handleDropOnBlock(block.id, group.section);
                        },
                      };
                      const blockDragHandleProps = {
                        draggable: true,
                        onDragStart: (e: React.DragEvent) => {
                          e.stopPropagation();
                          dragPayloadRef.current = { kind: 'block', blockId: block.id };
                          e.dataTransfer.effectAllowed = 'move';
                          e.dataTransfer.setData(
                            'application/x-vtt-sheet-bento',
                            JSON.stringify(dragPayloadRef.current)
                          );
                        },
                        onDragEnd: () => {
                          dragPayloadRef.current = null;
                          setDragOverSection(null);
                          setDragOverBlockId(null);
                        },
                      };

                      if (block.type === 'divider') {
                        return (
                          <div
                            key={block.id}
                            {...blockDropProps}
                            className={`col-span-12 pt-4 pb-2 border-b vtt-border flex items-center justify-between gap-3 group ${
                              isBlockDropTarget ? 'ring-1 ring-amber-500/80' : ''
                            }`}
                          >
                            <div className="flex-1 min-w-0 flex items-center gap-2">
                              <span
                                {...blockDragHandleProps}
                                className="vtt-muted opacity-30 group-hover:opacity-90 cursor-grab active:cursor-grabbing shrink-0"
                                title="Arraste para mover bloco"
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </span>
                              <input
                                type="text"
                                value={block.label}
                                onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                                className="text-xs font-bold uppercase tracking-wider font-typewriter bg-transparent border-b border-transparent focus:border-current"
                                placeholder="Divisor..."
                              />
                              <input
                                type="text"
                                value={block.text || ''}
                                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                                className="flex-1 text-xs vtt-muted bg-transparent border-b border-transparent focus:border-current min-w-0"
                                placeholder="Subtítulo..."
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => removeBlock(block.id)}
                              className="p-1 vtt-muted hover:text-red-500 opacity-60 group-hover:opacity-100 transition-opacity"
                              aria-label="Remover"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      }

                      /* 1. ATTRIBUTE CARD OR MINIMALIST VARIABLE BOX (Numeric/Text, Side-by-Side Row, Border Color, Formula) */
                      if (block.type === 'attribute') {
                        const valNum = block.value ?? 0;
                        const isEditingLabel = inlineEditLabelId === block.id;
                        const isEditingValue = inlineEditValueId === block.id;
                        const isBoxOnly = Boolean(block.boxOnly);
                        const boxMode = block.boxMode || 'number';
                        const boxCols = block.boxCols ?? 3;
                        const hasFormula = Boolean(block.valueFormula?.trim());

                        const colSpanClass =
                          isItemExpanded || !isBoxOnly || boxCols === 1
                            ? 'col-span-12'
                            : boxCols === 2
                              ? 'col-span-6'
                              : boxCols === 4
                                ? 'col-span-6 sm:col-span-3'
                                : 'col-span-6 sm:col-span-4';

                        return (
                          <div
                            key={block.id}
                            {...blockDropProps}
                            className={`${colSpanClass} relative ${
                              isBoxOnly && !isItemExpanded
                                ? 'space-y-1.5 group'
                                : 'p-5 vtt-canvas space-y-3 group transition-colors'
                            } ${isBlockDropTarget ? 'ring-2 ring-amber-500/80' : ''}`}
                          >
                            {/* Minimalist Variable Box View (Variable Name Above + Pure Number or Text Box Below) */}
                            {isBoxOnly ? (
                              <div className="space-y-1.5">
                                {/* Variable Name Above the Box (Numeric boxes roll simple check on title click!) */}
                                <div className="flex items-center justify-between gap-1 px-0.5">
                                  <span
                                    {...blockDragHandleProps}
                                    className="vtt-muted opacity-0 group-hover:opacity-75 cursor-grab active:cursor-grabbing shrink-0 -ml-1"
                                    title="Arraste para mover"
                                  >
                                    <GripVertical className="w-3 h-3" />
                                  </span>
                                  {isEditingLabel ? (
                                    <input
                                      type="text"
                                      value={block.label}
                                      autoFocus
                                      onFocus={(e) => e.currentTarget.select()}
                                      onChange={(e) =>
                                        updateBlock(block.id, { label: e.target.value })
                                      }
                                      onBlur={() => setInlineEditLabelId(null)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === 'Escape') {
                                          setInlineEditLabelId(null);
                                        }
                                      }}
                                      placeholder="Nome da variável..."
                                      className="w-full px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wider border vtt-border vtt-surface text-center"
                                    />
                                  ) : boxMode === 'number' ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const checkFormula =
                                          block.formula?.trim() ||
                                          buildAutoItemFormula({
                                            diceType:
                                              block.diceType || systemProfile.baseDie || '1d20',
                                            linkedAttribute: block.label,
                                          });
                                        void triggerSheetRoll(
                                          {
                                            sheetName: activeSheet.name,
                                            label: block.label,
                                            formula: checkFormula,
                                            blocks: activeSheet.blocks,
                                            critMin: block.critMin ?? sheetDefaultCrit.critMin,
                                            critMultiplier:
                                              block.critMultiplier ??
                                              sheetDefaultCrit.critMultiplier,
                                            fumbleMax:
                                              block.fumbleMax ?? sheetDefaultCrit.fumbleMax,
                                          },
                                          block.vttRole === 'initiative' ||
                                            block.label.toLowerCase().includes('iniciativa')
                                            ? 'initiative'
                                            : 'attribute',
                                          block.section
                                        );
                                      }}
                                      className="flex-1 text-[11px] font-bold uppercase tracking-wider vtt-muted hover:vtt-accent-text text-center truncate cursor-pointer transition-colors inline-flex items-center justify-center gap-1 group/title"
                                      title={`Clique para rolar teste de ${block.label} · use {${block.label}} em fórmulas`}
                                    >
                                      <span className="truncate">{block.label}</span>
                                      <Dices className="w-3 h-3 shrink-0 opacity-0 group-hover/title:opacity-100 transition-opacity" />
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setInlineEditLabelId(block.id)}
                                      className="flex-1 text-[11px] font-bold uppercase tracking-wider vtt-muted hover:vtt-text text-center truncate cursor-text transition-colors"
                                      title={`${block.label} (clique para renomear · use {${block.label}} em fórmulas)`}
                                    >
                                      {block.label}
                                    </button>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() =>
                                      setExpandedItemConfigId((cur) =>
                                        cur === block.id ? null : block.id
                                      )
                                    }
                                    className={`text-[10px] font-medium shrink-0 transition-opacity ${
                                      isItemExpanded
                                        ? 'vtt-accent-text opacity-100'
                                        : 'vtt-muted opacity-0 group-hover:opacity-100 focus:opacity-100'
                                    }`}
                                    title="Configurar fórmula, cor da borda e colunas por fileira"
                                  >
                                    {isItemExpanded ? 'Fechar' : 'Detalhes'}
                                  </button>
                                </div>

                                {/* The Minimalist Variable Box (Double-click edits directly without opening Detalhes) */}
                                <div
                                  className="relative border-2 vtt-border vtt-canvas px-3 py-3 min-h-[54px] flex items-center justify-center transition-colors select-none"
                                  style={
                                    block.boxBorderColor
                                      ? { borderColor: block.boxBorderColor }
                                      : undefined
                                  }
                                  onDoubleClick={() => {
                                    if (!hasFormula) {
                                      setInlineEditValueId(block.id);
                                    }
                                  }}
                                  title={
                                    hasFormula
                                      ? `Calculado por fórmula (${block.valueFormula}) · abra Detalhes para editar`
                                      : 'Duplo clique para editar rapidamente'
                                  }
                                >
                                  {hasFormula && (
                                    <span
                                      className="absolute top-1 right-1.5 text-[9px] font-mono vtt-muted opacity-70"
                                      title={`Calculado por fórmula: ${block.valueFormula}`}
                                    >
                                      fx
                                    </span>
                                  )}

                                  {boxMode === 'text' ? (
                                    isEditingValue && !hasFormula ? (
                                      <input
                                        type="text"
                                        value={block.text || ''}
                                        autoFocus
                                        onFocus={(e) => e.currentTarget.select()}
                                        onChange={(e) =>
                                          updateBlock(block.id, { text: e.target.value })
                                        }
                                        onBlur={() => setInlineEditValueId(null)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === 'Escape') {
                                            setInlineEditValueId(null);
                                          }
                                        }}
                                        placeholder="Digite o texto..."
                                        className="w-full px-1.5 py-0.5 text-sm sm:text-base font-bold font-typewriter text-center bg-transparent border-b vtt-border focus:outline-none select-text"
                                      />
                                    ) : (
                                      <span
                                        className={`w-full text-sm sm:text-base font-bold font-typewriter text-center break-words transition-colors ${
                                          !hasFormula ? 'cursor-text hover:vtt-accent-text' : ''
                                        }`}
                                      >
                                        {block.text?.trim() ? block.text : '—'}
                                      </span>
                                    )
                                  ) : isEditingValue && !hasFormula ? (
                                    <input
                                      type="number"
                                      value={valNum}
                                      autoFocus
                                      onFocus={(e) => e.currentTarget.select()}
                                      onChange={(e) =>
                                        updateBlock(block.id, { value: Number(e.target.value) })
                                      }
                                      onBlur={() => setInlineEditValueId(null)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === 'Escape') {
                                          setInlineEditValueId(null);
                                        }
                                      }}
                                      className="w-20 px-1.5 py-0.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-center bg-transparent border-b vtt-border focus:outline-none select-text"
                                    />
                                  ) : (
                                    <span
                                      className={`w-full text-xl sm:text-2xl font-bold font-mono tabular-nums text-center transition-colors ${
                                        !hasFormula ? 'cursor-text hover:vtt-accent-text' : ''
                                      }`}
                                    >
                                      {valNum}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              /* Standard Rollable Attribute / Skill Card */
                              <>
                                {isEditingLabel && (
                                  <div className="flex items-center gap-2 pb-1 border-b vtt-border">
                                    <input
                                      type="text"
                                      value={block.label}
                                      autoFocus
                                      onChange={(e) =>
                                        updateBlock(block.id, { label: e.target.value })
                                      }
                                      onBlur={() => setInlineEditLabelId(null)}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === 'Escape') {
                                          setInlineEditLabelId(null);
                                        }
                                      }}
                                      placeholder="Nome do atributo ou perícia..."
                                      className="w-full px-2.5 py-1.5 text-sm font-bold border vtt-border vtt-surface"
                                    />
                                  </div>
                                )}

                                <div className="flex items-center justify-between gap-3">
                                  {/* Element 1: Drag Handle + Optional Marker Toggle + Clickable Tabular Value + Full Wrapping Skill/Attribute Name */}
                                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                    <span
                                      {...blockDragHandleProps}
                                      className="vtt-muted opacity-20 group-hover:opacity-85 cursor-grab active:cursor-grabbing shrink-0 -ml-1.5"
                                      title="Arraste para mover"
                                    >
                                      <GripVertical className="w-3.5 h-3.5" />
                                    </span>
                                    {block.marked !== undefined && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(block.id, { marked: !block.marked })
                                        }
                                        title={
                                          block.marked
                                            ? 'Marcado / Treinado na ficha (clique para desmarcar)'
                                            : 'Não marcado na ficha (clique para marcar)'
                                        }
                                        aria-label={
                                          block.marked ? 'Marcado na ficha' : 'Não marcado na ficha'
                                        }
                                        className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors ${
                                          block.marked
                                            ? 'vtt-accent-btn border-transparent shadow-sm'
                                            : 'vtt-border vtt-surface vtt-muted hover:opacity-100'
                                        }`}
                                      >
                                        {block.marked && (
                                          <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                        )}
                                      </button>
                                    )}

                                    {isEditingValue && !block.valueFormula?.trim() ? (
                                      <input
                                        type="number"
                                        value={valNum}
                                        autoFocus
                                        onChange={(e) =>
                                          updateBlock(block.id, { value: Number(e.target.value) })
                                        }
                                        onBlur={() => setInlineEditValueId(null)}
                                        onKeyDown={(e) => {
                                          if (e.key === 'Enter' || e.key === 'Escape') {
                                            setInlineEditValueId(null);
                                          }
                                        }}
                                        className="w-14 px-1.5 py-0.5 text-lg font-bold font-mono tabular-nums text-center border vtt-border vtt-surface vtt-accent-text shrink-0"
                                      />
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (!block.valueFormula?.trim()) {
                                            setInlineEditValueId(block.id);
                                          }
                                        }}
                                        title="Clique para editar o valor rapidamente"
                                        className="text-xl font-bold font-mono tabular-nums vtt-accent-text shrink-0 hover:underline cursor-text"
                                      >
                                        {valNum >= 0 ? `+${valNum}` : valNum}
                                      </button>
                                    )}

                                    <div className="min-w-0 flex-1">
                                      <p
                                        onClick={() => setInlineEditLabelId(block.id)}
                                        className="text-sm font-bold leading-snug break-words cursor-text hover:vtt-accent-text transition-colors"
                                        title={`${block.label} (clique para renomear)`}
                                      >
                                        {block.label}
                                      </p>
                                      {block.attrTag && (
                                        <span
                                          className="inline-block mt-0.5 text-[11px] font-mono vtt-muted"
                                          title={`Atributo base: ${block.attrTag}`}
                                        >
                                          [{block.attrTag}]
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Element 2: 1 Primary CTA ("Rolar") + Element 3: Discrete "Detalhes" link */}
                                  <div className="flex items-center gap-2.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const secNorm = (block.section || '')
                                          .toLowerCase()
                                          .normalize('NFD')
                                          .replace(/[\u0300-\u036f]/g, '');
                                        const lblNorm = block.label
                                          .toLowerCase()
                                          .normalize('NFD')
                                          .replace(/[\u0300-\u036f]/g, '');
                                        const inferredKind: ConditionRollKind =
                                          block.vttRole === 'initiative' ||
                                          lblNorm.includes('iniciativa')
                                            ? 'initiative'
                                            : secNorm.includes('salvaguarda') ||
                                                secNorm.includes('resist')
                                              ? 'save'
                                              : secNorm.includes('peric')
                                                ? 'skill'
                                                : 'attribute';
                                        void triggerSheetRoll(
                                          {
                                            sheetName: activeSheet.name,
                                            label: block.label,
                                            formula: autoItemFormula,
                                            blocks: activeSheet.blocks,
                                            critMin: block.critMin ?? sheetDefaultCrit.critMin,
                                            critMultiplier:
                                              block.critMultiplier ??
                                              sheetDefaultCrit.critMultiplier,
                                            fumbleMax:
                                              block.fumbleMax ?? sheetDefaultCrit.fumbleMax,
                                          },
                                          inferredKind,
                                          block.section
                                        );
                                      }}
                                      className="px-3.5 py-2 text-xs font-semibold vtt-accent-btn flex items-center gap-1.5 whitespace-nowrap"
                                    >
                                      <Dices className="w-3.5 h-3.5" />
                                      Rolar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedItemConfigId((cur) =>
                                          cur === block.id ? null : block.id
                                        )
                                      }
                                      className={`text-xs font-medium ${
                                        isItemExpanded
                                          ? 'vtt-accent-text'
                                          : 'vtt-muted hover:opacity-100'
                                      }`}
                                    >
                                      {isItemExpanded ? 'Fechar' : 'Detalhes'}
                                    </button>
                                  </div>
                                </div>
                              </>
                            )}

                            {/* Progressive Disclosure: Visual Mode Toggle (Minimalist Box vs Rollable), Formula, Border Color, Columns per Row */}
                            {isItemExpanded && (
                              <div className="pt-4 border-t vtt-border space-y-4">
                                {/* Visual Format Switcher */}
                                <div className="space-y-1.5">
                                  <span className="text-xs vtt-muted block">
                                    Formato do Atributo / Variável
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(block.id, {
                                          boxOnly: true,
                                          boxMode: block.boxMode || 'number',
                                          boxCols: block.boxCols ?? 3,
                                        })
                                      }
                                      className={`px-3 py-2 text-xs font-semibold border text-left transition-colors ${
                                        isBoxOnly
                                          ? 'vtt-accent-btn border-transparent'
                                          : 'vtt-surface vtt-border vtt-muted'
                                      }`}
                                    >
                                      Caixa Minimalista (Só Valor / Texto)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(block.id, {
                                          boxOnly: false,
                                        })
                                      }
                                      className={`px-3 py-2 text-xs font-semibold border text-left transition-colors ${
                                        !isBoxOnly
                                          ? 'vtt-accent-btn border-transparent'
                                          : 'vtt-surface vtt-border vtt-muted'
                                      }`}
                                    >
                                      Atributo / Perícia Rolável (Com Botão Rolar)
                                    </button>
                                  </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <label className="block space-y-1">
                                    <span className="text-xs vtt-muted">
                                      Nome da variável / atributo (exibido acima)
                                    </span>
                                    <input
                                      type="text"
                                      value={block.label}
                                      onChange={(e) =>
                                        updateBlock(block.id, { label: e.target.value })
                                      }
                                      className="w-full px-3 py-2 text-xs font-bold border vtt-border vtt-surface"
                                    />
                                  </label>
                                  <label className="block space-y-1">
                                    <span className="text-xs vtt-muted">Aba / Seção</span>
                                    <input
                                      type="text"
                                      value={block.section || group.section}
                                      onChange={(e) =>
                                        updateBlock(block.id, { section: e.target.value })
                                      }
                                      placeholder="Ex: Atributos, Perícias..."
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                                    />
                                  </label>
                                </div>

                                {isBoxOnly ? (
                                  /* Minimalist Variable Box Specific Configuration */
                                  <div className="space-y-4">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                      <div className="space-y-1.5">
                                        <span className="text-xs vtt-muted block">
                                          Tipo da Variável
                                        </span>
                                        <div className="flex items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateBlock(block.id, { boxMode: 'number' })
                                            }
                                            className={`flex-1 py-1.5 px-2.5 text-xs font-semibold border ${
                                              boxMode === 'number'
                                                ? 'vtt-accent-btn border-transparent'
                                                : 'vtt-surface vtt-border vtt-muted'
                                            }`}
                                          >
                                            Numérica
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateBlock(block.id, { boxMode: 'text' })
                                            }
                                            className={`flex-1 py-1.5 px-2.5 text-xs font-semibold border ${
                                              boxMode === 'text'
                                                ? 'vtt-accent-btn border-transparent'
                                                : 'vtt-surface vtt-border vtt-muted'
                                            }`}
                                          >
                                            Texto
                                          </button>
                                        </div>
                                      </div>

                                      <div className="space-y-1.5">
                                        <span className="text-xs vtt-muted block">
                                          Valor Direto {hasFormula ? '(Calculado por Fórmula)' : ''}
                                        </span>
                                        {boxMode === 'text' ? (
                                          <input
                                            type="text"
                                            readOnly={hasFormula}
                                            value={block.text || ''}
                                            onChange={(e) =>
                                              updateBlock(block.id, { text: e.target.value })
                                            }
                                            placeholder="Ex: Feiticeiro, Grau 1, Humano..."
                                            className="w-full px-3 py-1.5 text-xs font-bold border vtt-border vtt-surface"
                                          />
                                        ) : (
                                          <div className="flex items-center border vtt-border vtt-surface">
                                            <button
                                              type="button"
                                              disabled={hasFormula}
                                              onClick={() =>
                                                updateBlock(block.id, {
                                                  value: (block.value ?? 0) - 1,
                                                })
                                              }
                                              className="px-3 py-1.5 text-xs vtt-muted hover:opacity-100 disabled:opacity-30"
                                            >
                                              -
                                            </button>
                                            <input
                                              type="number"
                                              readOnly={hasFormula}
                                              value={block.value ?? 0}
                                              onChange={(e) =>
                                                updateBlock(block.id, {
                                                  value: Number(e.target.value),
                                                })
                                              }
                                              className="flex-1 py-1.5 text-sm font-bold text-center tabular-nums bg-transparent"
                                            />
                                            <button
                                              type="button"
                                              disabled={hasFormula}
                                              onClick={() =>
                                                updateBlock(block.id, {
                                                  value: (block.value ?? 0) + 1,
                                                })
                                              }
                                              className="px-3 py-1.5 text-xs vtt-muted hover:opacity-100 disabled:opacity-30"
                                            >
                                              +
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs vtt-muted">
                                          Fórmula da variável (opcional — calcula o valor automaticamente)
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
                                        placeholder="Ex: if {Nível} >= 5 then 4 else 2 · ou {Proteções.Defesa}"
                                        className="w-full px-3 py-2 text-xs border vtt-border vtt-surface font-mono"
                                      />
                                    </div>

                                    {boxMode === 'number' && (
                                      <div className="space-y-1.5">
                                        <span className="text-xs vtt-muted block">
                                          Fórmula ao clicar no título (opcional — padrão:{' '}
                                          {systemProfile.baseDie || '1d20'} + {'{' + block.label + '}'})
                                        </span>
                                        <FormulaAutocompleteInput
                                          value={block.formula || ''}
                                          onChange={(nextVal) =>
                                            updateBlock(block.id, { formula: nextVal })
                                          }
                                          sheet={activeSheet}
                                          campaignSystem={campaignSystem}
                                          mode="roll"
                                          placeholder={`Ex: 1d20 + {${block.label}} ou 1d100 <= {${block.label}} * 5`}
                                          className="w-full px-3 py-2 text-xs border vtt-border vtt-surface font-mono"
                                        />
                                      </div>
                                    )}

                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                      <div className="space-y-1.5">
                                        <span className="text-xs vtt-muted block">
                                          Caixas por fileira (lado a lado)
                                        </span>
                                        <div className="grid grid-cols-4 gap-1.5">
                                          {([1, 2, 3, 4] as Array<1 | 2 | 3 | 4>).map((c) => (
                                            <button
                                              key={c}
                                              type="button"
                                              onClick={() => updateBlock(block.id, { boxCols: c })}
                                              className={`py-1.5 text-xs font-semibold border ${
                                                boxCols === c
                                                  ? 'vtt-accent-btn border-transparent'
                                                  : 'vtt-surface vtt-border vtt-muted'
                                              }`}
                                            >
                                              {c}/linha
                                            </button>
                                          ))}
                                        </div>
                                      </div>

                                      <div className="space-y-1.5">
                                        <span className="text-xs vtt-muted block">
                                          Cor da borda
                                        </span>
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          {VARIABLE_BOX_BORDER_COLORS.map((sw) => {
                                            const isSelected =
                                              (block.boxBorderColor || '') === sw.color;
                                            return (
                                              <button
                                                key={sw.label}
                                                type="button"
                                                onClick={() =>
                                                  updateBlock(block.id, {
                                                    boxBorderColor: sw.color || undefined,
                                                  })
                                                }
                                                title={sw.label}
                                                className={`px-2 py-1 text-[11px] border transition-colors flex items-center gap-1 ${
                                                  isSelected
                                                    ? 'font-bold vtt-text border-current'
                                                    : 'vtt-border vtt-surface vtt-muted'
                                                }`}
                                              >
                                                <span
                                                  className="w-2.5 h-2.5 rounded-full border border-white/20 shrink-0"
                                                  style={{
                                                    backgroundColor:
                                                      sw.color || 'var(--border-subtle)',
                                                  }}
                                                />
                                                <span>{sw.label}</span>
                                              </button>
                                            );
                                          })}
                                          <label
                                            className="px-2 py-1 text-[11px] border vtt-border vtt-surface cursor-pointer flex items-center gap-1"
                                            title="Escolher cor personalizada"
                                          >
                                            <input
                                              type="color"
                                              value={block.boxBorderColor || '#d97706'}
                                              onChange={(e) =>
                                                updateBlock(block.id, {
                                                  boxBorderColor: e.target.value,
                                                })
                                              }
                                              className="w-3.5 h-3.5 bg-transparent border-0 p-0 cursor-pointer"
                                            />
                                            <span>Cor</span>
                                          </label>
                                        </div>
                                      </div>
                                    </div>

                                    <label className="flex items-center justify-between gap-2 text-xs vtt-muted pt-1">
                                      <span>Vínculo VTT:</span>
                                      <select
                                        value={block.vttRole || ''}
                                        onChange={(e) =>
                                          updateBlock(block.id, {
                                            vttRole: (e.target.value || undefined) as
                                              | SheetBlockVttRole
                                              | undefined,
                                          })
                                        }
                                        className="px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
                                      >
                                        <option value="">Padrão</option>
                                        <option value="ac">Defesa / CA</option>
                                        <option value="initiative">Iniciativa</option>
                                        <option value="none">Nenhum</option>
                                      </select>
                                    </label>
                                  </div>
                                ) : (
                                  /* Standard Rollable Attribute Specific Configuration */
                                  <>
                                    <div className="flex flex-wrap items-center gap-3">
                                      <div className="flex items-center border vtt-border vtt-surface">
                                        <button
                                          type="button"
                                          disabled={Boolean(block.valueFormula?.trim())}
                                          onClick={() =>
                                            updateBlock(block.id, { value: (block.value ?? 0) - 1 })
                                          }
                                          className="px-2.5 py-1.5 text-xs vtt-muted hover:opacity-100 disabled:opacity-30"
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
                                          className="w-14 py-1.5 text-sm font-bold text-center tabular-nums bg-transparent"
                                          aria-label={`Valor de ${block.label}`}
                                        />
                                        <button
                                          type="button"
                                          disabled={Boolean(block.valueFormula?.trim())}
                                          onClick={() =>
                                            updateBlock(block.id, { value: (block.value ?? 0) + 1 })
                                          }
                                          className="px-2.5 py-1.5 text-xs vtt-muted hover:opacity-100 disabled:opacity-30"
                                        >
                                          +
                                        </button>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBlock(block.id, {
                                            marked:
                                              block.marked === undefined ? true : !block.marked,
                                          })
                                        }
                                        className={`px-3 py-2 text-xs border transition-colors ${
                                          block.marked
                                            ? 'vtt-accent-btn border-transparent font-semibold'
                                            : 'vtt-border vtt-surface vtt-muted hover:opacity-100'
                                        }`}
                                      >
                                        {block.marked ? '● Marcado / Treinado' : '○ Marcar Treino'}
                                      </button>

                                      <select
                                        value={block.diceType || '1d20'}
                                        onChange={(e) =>
                                          updateBlock(block.id, { diceType: e.target.value })
                                        }
                                        className="flex-1 min-w-[140px] px-3 py-2 text-xs border vtt-border vtt-surface"
                                      >
                                        {ITEM_DICE_OPTIONS.map((opt) => (
                                          <option key={opt.id} value={opt.id}>
                                            {opt.label}
                                          </option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs vtt-muted">
                                          Modificador automático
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
                                        placeholder="Ex: floor(({Força} - 10) / 2)"
                                        className="w-full px-3 py-2 text-xs border vtt-border vtt-surface font-mono"
                                      />
                                    </div>

                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs vtt-muted">Fórmula de rolagem</span>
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
                                        placeholder="Ex: 1d20 + {Força}"
                                        className="w-full px-3 py-2 text-xs border vtt-border vtt-surface font-mono"
                                      />
                                    </div>

                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                      <label className="space-y-1">
                                        <span className="text-[11px] vtt-muted block">
                                          Outros ({'{outros}'})
                                        </span>
                                        <input
                                          type="number"
                                          value={block.bonus ?? 0}
                                          onChange={(e) =>
                                            updateBlock(block.id, {
                                              bonus: Number(e.target.value) || 0,
                                            })
                                          }
                                          className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface text-center tabular-nums"
                                        />
                                      </label>
                                      <label className="space-y-1">
                                        <span className="text-[11px] vtt-muted block">Crítico</span>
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
                                          className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface text-center tabular-nums"
                                        />
                                      </label>
                                      <label className="space-y-1">
                                        <span className="text-[11px] vtt-muted block">Falha</span>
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
                                          className="w-full px-2.5 py-1.5 text-xs border vtt-border vtt-surface text-center tabular-nums"
                                        />
                                      </label>
                                      <label className="space-y-1">
                                        <span className="text-[11px] vtt-muted block">
                                          Vínculo VTT
                                        </span>
                                        <select
                                          value={block.vttRole || ''}
                                          onChange={(e) =>
                                            updateBlock(block.id, {
                                              vttRole: (e.target.value || undefined) as
                                                | SheetBlockVttRole
                                                | undefined,
                                            })
                                          }
                                          className="w-full px-2 py-1.5 text-xs border vtt-border vtt-surface"
                                        >
                                          <option value="">Padrão</option>
                                          <option value="ac">Defesa / CA</option>
                                          <option value="initiative">Iniciativa</option>
                                          <option value="none">Nenhum</option>
                                        </select>
                                      </label>
                                    </div>
                                  </>
                                )}

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => moveBlock(index, -1)}
                                      disabled={index === 0}
                                      className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100 disabled:opacity-30"
                                      title="Mover para cima"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveBlock(index, 1)}
                                      disabled={index === activeSheet.blocks.length - 1}
                                      className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100 disabled:opacity-30"
                                      title="Mover para baixo"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => duplicateBlock(block.id)}
                                      className="px-2.5 py-1 text-xs border vtt-border vtt-surface vtt-muted hover:opacity-100 inline-flex items-center gap-1"
                                    >
                                      <Copy className="w-3 h-3" />
                                      Duplicar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        isBoxOnly
                                          ? addVariableBox(
                                              boxMode,
                                              group.section,
                                              index,
                                              boxCols
                                            )
                                          : addBlock('attribute', group.section, index)
                                      }
                                      className="px-2.5 py-1 text-xs border vtt-border vtt-surface vtt-accent-text hover:underline"
                                    >
                                      {isBoxOnly ? '+ Caixa ao Lado' : '+ Abaixo'}
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => removeBlock(block.id)}
                                    className="text-xs text-red-500 hover:underline"
                                  >
                                    Excluir
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }

                      /* 2. CRPG ITEM / ACTION CARD (The Witcher 3 / BG3 Action Slot + Notion Inline Edit) */
                      if (block.type === 'item') {
                        const isEditingItemLabel = inlineEditLabelId === block.id;
                        return (
                          <div
                            key={block.id}
                            {...blockDropProps}
                            className={`col-span-12 p-5 vtt-canvas space-y-4 group ${
                              isBlockDropTarget ? 'ring-2 ring-amber-500/80' : ''
                            }`}
                          >
                            {isEditingItemLabel && (
                              <div className="flex items-center gap-2 pb-1 border-b vtt-border">
                                <input
                                  type="text"
                                  value={block.label}
                                  autoFocus
                                  onChange={(e) =>
                                    updateBlock(block.id, { label: e.target.value })
                                  }
                                  onBlur={() => setInlineEditLabelId(null)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === 'Escape') {
                                      setInlineEditLabelId(null);
                                    }
                                  }}
                                  placeholder="Nome da ação, arma ou habilidade..."
                                  className="w-full px-2.5 py-1.5 text-sm font-bold border vtt-border vtt-surface"
                                />
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-4">
                              {/* Element 1: Drag Handle + Item Title (Full Wrapping) + Concise Formula Summary */}
                              <div className="flex items-start gap-2 min-w-0 flex-1">
                                <span
                                  {...blockDragHandleProps}
                                  className="mt-0.5 vtt-muted opacity-25 group-hover:opacity-85 cursor-grab active:cursor-grabbing shrink-0 -ml-1"
                                  title="Arraste para mover"
                                >
                                  <GripVertical className="w-3.5 h-3.5" />
                                </span>
                                <div className="space-y-1 min-w-0 flex-1">
                                  <p
                                    onClick={() => setInlineEditLabelId(block.id)}
                                    className="text-sm font-bold leading-snug break-words cursor-text hover:vtt-accent-text transition-colors"
                                    title={`${block.label} (clique para renomear)`}
                                  >
                                    {block.label}
                                  </p>
                                  <p className="text-xs vtt-muted font-mono break-words">
                                  {block.linkedAttribute || 'Dado'}
                                  {block.secondaryAttribute ? ` + ${block.secondaryAttribute}` : ''} ·{' '}
                                  {rollPreview ? rollPreview.simplifiedFormula : autoItemFormula}
                                  {dmgPreview
                                    ? ` · Dano ${dmgPreview.simplifiedFormula}`
                                    : block.damageFormula
                                      ? ` · Dano ${block.damageFormula}`
                                      : ''}
                                  </p>
                                </div>
                              </div>

                              {/* Element 2: 1 Primary CTA ("Rolar") + Max 2 Quiet Secondary Links ("Dano", "Detalhes") */}
                              <div className="flex items-center gap-3 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void triggerSheetRoll(
                                      {
                                        sheetName: activeSheet.name,
                                        label: block.label,
                                        formula: autoItemFormula,
                                        blocks: activeSheet.blocks,
                                        critMin: block.critMin ?? sheetDefaultCrit.critMin,
                                        critMultiplier:
                                          block.critMultiplier ?? sheetDefaultCrit.critMultiplier,
                                        fumbleMax: block.fumbleMax ?? sheetDefaultCrit.fumbleMax,
                                      },
                                      'attack',
                                      block.section
                                    )
                                  }
                                  className="px-4 py-2 text-xs font-semibold vtt-accent-btn flex items-center gap-1.5 whitespace-nowrap"
                                >
                                  <Dices className="w-3.5 h-3.5" />
                                  Rolar
                                </button>

                                {block.damageFormula && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void triggerSheetRoll(
                                        {
                                          sheetName: activeSheet.name,
                                          label: `${block.label} (${block.damageLabel || 'Dano'})`,
                                          formula: block.damageFormula || '1d6',
                                          blocks: activeSheet.blocks,
                                          critMultiplier: block.critMultiplier,
                                        },
                                        'damage',
                                        block.section
                                      )
                                    }
                                    className="text-xs font-semibold vtt-accent-text hover:underline whitespace-nowrap"
                                  >
                                    {block.damageLabel || 'Dano'}
                                  </button>
                                )}

                                {onShareToChat && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void onShareToChat(
                                        buildChatAttachmentFromItemBlock(block, activeSheet)
                                      )
                                    }
                                    className="p-1.5 vtt-muted hover:vtt-accent-text transition-colors"
                                    title="Compartilhar no chat da campanha"
                                    aria-label={`Compartilhar ${block.label} no chat`}
                                  >
                                    <Share2 className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedItemConfigId((cur) =>
                                      cur === block.id ? null : block.id
                                    )
                                  }
                                  className={`text-xs font-medium ${
                                    isItemExpanded
                                      ? 'vtt-accent-text'
                                      : 'vtt-muted hover:opacity-100'
                                  }`}
                                >
                                  {isItemExpanded ? 'Fechar' : 'Detalhes'}
                                </button>
                              </div>
                            </div>

                            {block.text && !isItemExpanded && (
                              <div className="space-y-1.5">
                                <p className="text-xs vtt-muted leading-relaxed whitespace-pre-wrap">
                                  {block.text}
                                </p>
                                {renderTextWithInlineDiceChips(block.text, block.label)}
                              </div>
                            )}

                            {/* Progressive Disclosure: Item Name, Section, Attributes, Dice, Damage & Reorder/Delete */}
                            {isItemExpanded && (
                              <div className="pt-4 border-t vtt-border space-y-4">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <label className="space-y-1">
                                    <span className="text-xs vtt-muted">Nome da ação / item</span>
                                    <input
                                      type="text"
                                      value={block.label}
                                      onChange={(e) =>
                                        updateBlock(block.id, { label: e.target.value })
                                      }
                                      className="w-full px-3 py-2 text-xs font-bold border vtt-border vtt-surface"
                                    />
                                  </label>
                                  <label className="space-y-1">
                                    <span className="text-xs vtt-muted">Aba / Seção</span>
                                    <input
                                      type="text"
                                      value={block.section || group.section}
                                      onChange={(e) =>
                                        updateBlock(block.id, { section: e.target.value })
                                      }
                                      placeholder="Ex: Combate & Ações..."
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                                    />
                                  </label>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <label className="space-y-1">
                                    <span className="text-xs vtt-muted">Atributo</span>
                                    <select
                                      value={block.linkedAttribute || ''}
                                      onChange={(e) =>
                                        updateBlock(block.id, {
                                          linkedAttribute: e.target.value,
                                        })
                                      }
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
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
                                    <span className="text-xs vtt-muted">2º Atributo</span>
                                    <select
                                      value={block.secondaryAttribute || ''}
                                      onChange={(e) =>
                                        updateBlock(block.id, {
                                          secondaryAttribute: e.target.value,
                                        })
                                      }
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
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

                                <div className="grid grid-cols-3 gap-3">
                                  <label className="col-span-2 space-y-1">
                                    <span className="text-xs vtt-muted">Dado</span>
                                    <select
                                      value={block.diceType || '1d20'}
                                      onChange={(e) =>
                                        updateBlock(block.id, { diceType: e.target.value })
                                      }
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                                    >
                                      {ITEM_DICE_OPTIONS.map((opt) => (
                                        <option key={opt.id} value={opt.id}>
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                  </label>

                                  <label className="space-y-1">
                                    <span className="text-xs vtt-muted">Bônus</span>
                                    <input
                                      type="number"
                                      value={block.bonus ?? 0}
                                      onChange={(e) =>
                                        updateBlock(block.id, { bonus: Number(e.target.value) })
                                      }
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface text-center tabular-nums"
                                    />
                                  </label>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                  <label className="space-y-1">
                                    <span className="text-xs vtt-muted">Crítico</span>
                                    <select
                                      value={block.critMin ?? sheetDefaultCrit.critMin}
                                      onChange={(e) =>
                                        updateBlock(block.id, {
                                          critMin: Number(e.target.value),
                                        })
                                      }
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                                    >
                                      <option value={20}>20</option>
                                      <option value={19}>19–20</option>
                                      <option value={18}>18–20</option>
                                      <option value={17}>17–20</option>
                                      <option value={16}>16–20</option>
                                      <option value={15}>15–20</option>
                                    </select>
                                  </label>
                                  <label className="space-y-1">
                                    <span className="text-xs vtt-muted">Multiplicador</span>
                                    <select
                                      value={block.critMultiplier ?? 2}
                                      onChange={(e) =>
                                        updateBlock(block.id, {
                                          critMultiplier: Number(e.target.value),
                                        })
                                      }
                                      className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                                    >
                                      <option value={2}>x2</option>
                                      <option value={3}>x3</option>
                                      <option value={4}>x4</option>
                                    </select>
                                  </label>
                                </div>

                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs vtt-muted">Fórmula de teste</span>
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
                                    placeholder="Ex: 1d20 + {Força}"
                                    className="w-full px-3 py-2 text-xs border vtt-border vtt-surface font-mono"
                                  />
                                </div>

                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs vtt-muted">Fórmula de dano</span>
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
                                    placeholder="Ex: 1d8 + {Força}"
                                    className="w-full px-3 py-2 text-xs border vtt-border vtt-surface font-mono"
                                  />
                                </div>

                                <textarea
                                  value={block.text || ''}
                                  onChange={(e) =>
                                    updateBlock(block.id, { text: e.target.value })
                                  }
                                  rows={2}
                                  placeholder="Notas, alcance ou rolagens extras como [2d6 + 2]..."
                                  className="w-full px-3 py-2 text-xs border vtt-border vtt-surface resize-y"
                                />

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => moveBlock(index, -1)}
                                      disabled={index === 0}
                                      className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100 disabled:opacity-30"
                                      title="Mover para cima"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => moveBlock(index, 1)}
                                      disabled={index === activeSheet.blocks.length - 1}
                                      className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100 disabled:opacity-30"
                                      title="Mover para baixo"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => duplicateBlock(block.id)}
                                      className="px-2.5 py-1 text-xs border vtt-border vtt-surface vtt-muted hover:opacity-100 inline-flex items-center gap-1"
                                    >
                                      <Copy className="w-3 h-3" />
                                      Duplicar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => addBlock('item', group.section, index)}
                                      className="px-2.5 py-1 text-xs border vtt-border vtt-surface vtt-accent-text hover:underline"
                                    >
                                      + Abaixo
                                    </button>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => removeBlock(block.id)}
                                    className="text-xs text-red-500 hover:underline"
                                  >
                                    Excluir item
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      }

                      /* 3. OTHER BLOCKS (BAR, COUNTER, CHECKLIST, TABLE, CALLOUT, TEXT) */
                      return (
                        <div
                          key={block.id}
                          {...blockDropProps}
                          className={`col-span-12 p-5 space-y-4 vtt-canvas group ${
                            isBlockDropTarget ? 'ring-2 ring-amber-500/80' : ''
                          }`}
                        >
                          {/* Block Header */}
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <span
                                {...blockDragHandleProps}
                                className="vtt-muted opacity-30 group-hover:opacity-90 cursor-grab active:cursor-grabbing shrink-0 -ml-1"
                                title="Arraste para mover bloco"
                              >
                                <GripVertical className="w-3.5 h-3.5" />
                              </span>
                              <input
                                type="text"
                                value={block.label}
                                onChange={(e) => updateBlock(block.id, { label: e.target.value })}
                                className="flex-1 text-sm font-bold bg-transparent border-b border-transparent focus:border-current min-w-0"
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedItemConfigId((cur) =>
                                  cur === block.id ? null : block.id
                                )
                              }
                              className={`text-xs font-medium shrink-0 ${
                                isItemExpanded ? 'vtt-accent-text' : 'vtt-muted hover:opacity-100'
                              }`}
                            >
                              {isItemExpanded ? 'Fechar' : 'Detalhes'}
                            </button>
                          </div>

                          {/* Resource Bar */}
                          {block.type === 'bar' && (
                            <div className="space-y-3">
                              <div className="h-3 w-full vtt-subtle overflow-hidden">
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
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(block.id, {
                                        current: Math.max(0, (block.current || 0) - 5),
                                      })
                                    }
                                    className="px-2.5 py-1 text-xs border vtt-border vtt-surface tabular-nums"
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
                                    className="p-1.5 border vtt-border vtt-surface"
                                    aria-label="Diminuir 1"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <input
                                    type="number"
                                    value={block.current ?? 0}
                                    onChange={(e) =>
                                      updateBlock(block.id, { current: Number(e.target.value) })
                                    }
                                    className="w-16 px-2 py-1 text-sm text-center font-bold tabular-nums border vtt-border vtt-surface"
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
                                    className="w-16 px-2 py-1 text-sm text-center tabular-nums border vtt-border vtt-surface"
                                  />
                                </div>

                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(block.id, { current: (block.current || 0) + 1 })
                                    }
                                    className="p-1.5 border vtt-border vtt-surface"
                                    aria-label="Aumentar 1"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(block.id, { current: (block.current || 0) + 5 })
                                    }
                                    className="px-2.5 py-1 text-xs border vtt-border vtt-surface tabular-nums"
                                  >
                                    +5
                                  </button>
                                </div>
                              </div>

                              {isItemExpanded && (
                                <div className="pt-3 border-t vtt-border space-y-3">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs vtt-muted">Fórmula do máximo</span>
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
                                    placeholder="Ex: 20 + {Vigor} * 4"
                                    className="w-full px-3 py-2 text-xs border vtt-border vtt-surface font-mono"
                                  />
                                  <label className="flex items-center justify-between gap-2 text-xs vtt-muted">
                                    <span>Vínculo VTT:</span>
                                    <select
                                      value={block.vttRole || ''}
                                      onChange={(e) =>
                                        updateBlock(block.id, {
                                          vttRole: (e.target.value || undefined) as
                                            | SheetBlockVttRole
                                            | undefined,
                                        })
                                      }
                                      className="px-2.5 py-1.5 text-xs border vtt-border vtt-surface"
                                    >
                                      <option value="">Automático</option>
                                      <option value="hp">Vida (PV)</option>
                                      <option value="mana">Mana / PE / SAN</option>
                                      <option value="none">Nenhum</option>
                                    </select>
                                  </label>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Counter / Checkbox Slots */}
                          {block.type === 'counter' && (
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                              <div className="flex items-center gap-2 flex-wrap">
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
                              <div className="flex items-center gap-1.5 text-xs vtt-muted tabular-nums">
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
                                  className="px-2 py-0.5 border vtt-border vtt-surface"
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
                                  className="px-2 py-0.5 border vtt-border vtt-surface"
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Checklist / Named Trackers */}
                          {block.type === 'checklist' && (
                            <div className="space-y-3">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {(block.checklistItems || []).map((item) => (
                                  <div
                                    key={item.id}
                                    className={`px-3 py-2 border flex items-center justify-between gap-2 ${
                                      item.checked
                                        ? 'vtt-subtle border-amber-500/60'
                                        : 'vtt-surface vtt-border'
                                    }`}
                                  >
                                    <label className="flex items-center gap-2.5 text-xs cursor-pointer flex-1 min-w-0">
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
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                              <div className="flex items-center gap-2">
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
                                  placeholder="Novo item ou condição..."
                                  className="flex-1 px-3 py-1.5 text-xs border vtt-border vtt-surface"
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
                                  className="px-3 py-1.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-subtle whitespace-nowrap"
                                >
                                  + Adicionar
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Interactive RPG Table */}
                          {block.type === 'table' && (
                            <div className="space-y-3 overflow-x-auto">
                              <table className="w-full text-xs border-collapse border vtt-border">
                                <thead>
                                  <tr className="vtt-subtle">
                                    {(block.tableHeaders || ['Nome', 'Rolagem', 'Notas']).map(
                                      (hdr, colIdx) => (
                                        <th
                                          key={colIdx}
                                          className="border vtt-border p-2 text-left"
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
                                  {getVisibleTableRowEntries(block).map(({ row, rowIdx }) => {
                                    const tableHeaders = block.tableHeaders || [
                                      'Nome',
                                      'Rolagem',
                                      'Notas',
                                    ];
                                    return (
                                      <tr key={rowIdx} className="vtt-surface">
                                        {tableHeaders.map((_, colIdx) => {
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
                                          const counterMatch = !cellDice
                                            ? cellVal
                                                .trim()
                                                .match(/^(-?\d+)\s*\/\s*(-?\d+)(.*)$/)
                                            : null;

                                          const adjustCellCounter = (delta: number) => {
                                            if (!counterMatch) return;
                                            const cur = Number(counterMatch[1]);
                                            const maxVal = Number(counterMatch[2]);
                                            const suffix = counterMatch[3] || '';
                                            const nextCur =
                                              maxVal > 0
                                                ? Math.min(maxVal, Math.max(0, cur + delta))
                                                : Math.max(0, cur + delta);
                                            const nextRows = (block.tableRows || []).map(
                                              (r, rIdx) => {
                                                if (rIdx !== rowIdx) return r;
                                                const copy = [...r];
                                                copy[colIdx] = `${nextCur}/${maxVal}${suffix}`;
                                                return copy;
                                              }
                                            );
                                            updateBlock(block.id, { tableRows: nextRows });
                                          };

                                          const resolveRowLocalFormula = (rawFormula: string) =>
                                            rawFormula.replace(
                                              /@?\{([^}]+)\}/g,
                                              (full, rawKey: string) => {
                                                const normKey = rawKey
                                                  .trim()
                                                  .toLowerCase()
                                                  .normalize('NFD')
                                                  .replace(/[\u0300-\u036f]/g, '')
                                                  .replace(/[^a-z0-9]/g, '');
                                                const matchCol = tableHeaders.findIndex(
                                                  (h) =>
                                                    h
                                                      .trim()
                                                      .toLowerCase()
                                                      .normalize('NFD')
                                                      .replace(/[\u0300-\u036f]/g, '')
                                                      .replace(/[^a-z0-9]/g, '') === normKey
                                                );
                                                if (matchCol !== -1) {
                                                  const cellStr = (row[matchCol] || '').trim();
                                                  const numMatch = cellStr.match(
                                                    /^([+-]?\d+(?:[.,]\d+)?)/
                                                  );
                                                  if (numMatch) {
                                                    return numMatch[1].replace(',', '.');
                                                  }
                                                  return cellStr || '0';
                                                }
                                                return full;
                                              }
                                            );

                                          return (
                                            <td
                                              key={colIdx}
                                              className="border vtt-border p-2 align-middle"
                                            >
                                              <div className="flex items-center gap-1.5">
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
                                                  placeholder="Texto, 2/4 ou 1d20..."
                                                  className="flex-1 min-w-[68px] bg-transparent text-xs tabular-nums"
                                                />
                                                {counterMatch && (
                                                  <div className="flex items-center gap-0.5 shrink-0">
                                                    <button
                                                      type="button"
                                                      onClick={() => adjustCellCounter(-1)}
                                                      className="w-5 h-5 flex items-center justify-center border vtt-border vtt-canvas text-[11px] font-bold vtt-muted hover:vtt-text"
                                                      title="Diminuir contador"
                                                      aria-label="Diminuir contador"
                                                    >
                                                      -
                                                    </button>
                                                    <button
                                                      type="button"
                                                      onClick={() => adjustCellCounter(1)}
                                                      className="w-5 h-5 flex items-center justify-center border vtt-border vtt-canvas text-[11px] font-bold vtt-muted hover:vtt-text"
                                                      title="Aumentar contador"
                                                      aria-label="Aumentar contador"
                                                    >
                                                      +
                                                    </button>
                                                  </div>
                                                )}
                                                {cellDice && (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      const colHdr = (
                                                        (block.tableHeaders || [])[colIdx] || ''
                                                      )
                                                        .toLowerCase()
                                                        .normalize('NFD')
                                                        .replace(/[\u0300-\u036f]/g, '');
                                                      const tblLbl = block.label
                                                        .toLowerCase()
                                                        .normalize('NFD')
                                                        .replace(/[\u0300-\u036f]/g, '');
                                                      const cellKind: ConditionRollKind =
                                                        colHdr.includes('dano')
                                                          ? 'damage'
                                                          : colHdr.includes('ataque') ||
                                                              colHdr.includes('teste') &&
                                                                (tblLbl.includes('ataque') ||
                                                                  tblLbl.includes('arma'))
                                                            ? 'attack'
                                                            : tblLbl.includes('peric')
                                                              ? 'skill'
                                                              : tblLbl.includes('ataque') ||
                                                                  tblLbl.includes('arma')
                                                                ? 'attack'
                                                                : 'other';
                                                      void triggerSheetRoll(
                                                        {
                                                          sheetName: activeSheet.name,
                                                          label:
                                                            row[0]?.trim() ||
                                                            cellDice.label ||
                                                            block.label,
                                                          formula: resolveRowLocalFormula(
                                                            cellDice.formula
                                                          ),
                                                          blocks: activeSheet.blocks,
                                                          critMin: sheetDefaultCrit.critMin,
                                                          critMultiplier:
                                                            sheetDefaultCrit.critMultiplier,
                                                          fumbleMax: sheetDefaultCrit.fumbleMax,
                                                        },
                                                        cellKind,
                                                        block.section
                                                      );
                                                    }}
                                                    className="px-2 py-0.5 text-[10px] font-mono font-semibold vtt-accent-btn inline-flex items-center gap-1 shrink-0"
                                                  >
                                                    <Dices className="w-3 h-3" />
                                                    <span>Rolar</span>
                                                  </button>
                                                )}
                                              </div>
                                            </td>
                                          );
                                        })}
                                        <td className="border vtt-border p-1 text-center whitespace-nowrap">
                                          <div className="inline-flex items-center gap-0.5">
                                            {onShareToChat &&
                                              row.some((c) => c && c.trim() && c.trim() !== '—') && (
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    void onShareToChat(
                                                      buildChatAttachmentFromTableRow(
                                                        block,
                                                        row,
                                                        activeSheet
                                                      )
                                                    )
                                                  }
                                                  className="p-0.5 vtt-muted hover:vtt-accent-text"
                                                  title="Enviar para o chat"
                                                  aria-label="Enviar linha para o chat"
                                                >
                                                  <Share2 className="w-3.5 h-3.5" />
                                                </button>
                                              )}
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
                                              <X className="w-3.5 h-3.5" />
                                            </button>
                                          </div>
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-3">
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
                                    className="text-xs font-medium vtt-accent-text hover:underline"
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
                                    className="text-xs vtt-muted hover:opacity-100"
                                  >
                                    + Coluna
                                  </button>
                                </div>
                                <span className="text-[10px] font-mono vtt-muted">
                                  Use {'{' + block.label + '.Coluna}'} em fórmulas · 2/4 cria contador
                                </span>
                              </div>
                            </div>
                          )}

                          {/* Callout / Highlight Box (All-around subtle border, no border-l-4) */}
                          {block.type === 'callout' && (
                            <div
                              className={`p-4 border space-y-2.5 ${
                                block.calloutTone === 'crimson'
                                  ? 'border-red-500/40 bg-red-500/10'
                                  : block.calloutTone === 'emerald'
                                    ? 'border-emerald-500/40 bg-emerald-500/10'
                                    : block.calloutTone === 'sky'
                                      ? 'border-sky-500/40 bg-sky-500/10'
                                      : block.calloutTone === 'neutral'
                                        ? 'vtt-border vtt-subtle'
                                        : 'border-amber-500/40 bg-amber-500/10'
                              }`}
                            >
                              {isItemExpanded && (
                                <div className="flex items-center justify-between gap-2 pb-1 flex-wrap">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-xs vtt-muted">Tom:</span>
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
                                        className={`px-2.5 py-0.5 text-[11px] border ${
                                          (block.calloutTone || 'amber') === toneId
                                            ? 'vtt-accent-btn border-transparent'
                                            : 'vtt-border vtt-surface'
                                        }`}
                                      >
                                        {toneLabel}
                                      </button>
                                    ))}
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(block.id, {
                                        text: `${block.text ? `${block.text} ` : ''}[1d20 + 2]`,
                                      })
                                    }
                                    className="text-[11px] font-mono vtt-accent-text hover:underline"
                                  >
                                    + Inserir [1d20 + 2]
                                  </button>
                                </div>
                              )}
                              <textarea
                                value={block.text || ''}
                                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                                rows={Math.max(
                                  2,
                                  Math.min(12, (block.text || '').split('\n').length + 1)
                                )}
                                placeholder="Destaque passivas ou rolagens como [1d20 + {Força}]..."
                                className="w-full px-3 py-2 text-xs border border-transparent focus:vtt-border bg-transparent focus:vtt-surface/90 resize-y leading-relaxed transition-colors"
                              />
                              {renderTextWithInlineDiceChips(block.text || '', block.label)}
                            </div>
                          )}

                          {/* Free Document Text with Clickable Inline Dice Formulas (Notion / Google Docs Flow) */}
                          {block.type === 'text' && (
                            <div className="space-y-2">
                              {isItemExpanded && (
                                <div className="flex items-center justify-end">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateBlock(block.id, {
                                        text: `${block.text ? `${block.text}\n` : ''}[Rolagem: 1d20 + 2]`,
                                      })
                                    }
                                    className="text-[11px] font-mono vtt-accent-text hover:underline"
                                  >
                                    + Inserir dado clicável [1d20 + 2]
                                  </button>
                                </div>
                              )}
                              <textarea
                                value={block.text || ''}
                                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                                rows={Math.max(
                                  isA4View ? 4 : 3,
                                  Math.min(16, (block.text || '').split('\n').length + 1)
                                )}
                                placeholder="Escreva livremente como em um documento ou digite fórmulas como [1d20 + {Força}]..."
                                className="w-full px-3 py-2.5 text-xs border border-transparent focus:vtt-border vtt-surface/60 focus:vtt-surface resize-y leading-relaxed transition-colors"
                              />
                              {renderTextWithInlineDiceChips(block.text || '', block.label)}
                            </div>
                          )}

                          {/* Progressive Disclosure: Section, Duplicate, Move & Delete Controls for Generic Blocks */}
                          {isItemExpanded && (
                            <div className="pt-3 border-t vtt-border space-y-3">
                              <label className="flex items-center justify-between gap-2 text-xs vtt-muted">
                                <span>Aba / Seção:</span>
                                <input
                                  type="text"
                                  value={block.section || group.section}
                                  onChange={(e) =>
                                    updateBlock(block.id, { section: e.target.value })
                                  }
                                  className="px-2.5 py-1 text-xs border vtt-border vtt-surface w-44"
                                />
                              </label>
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => moveBlock(index, -1)}
                                    disabled={index === 0}
                                    className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100 disabled:opacity-30"
                                    title="Mover para cima"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => moveBlock(index, 1)}
                                    disabled={index === activeSheet.blocks.length - 1}
                                    className="p-1.5 border vtt-border vtt-surface vtt-muted hover:opacity-100 disabled:opacity-30"
                                    title="Mover para baixo"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => duplicateBlock(block.id)}
                                    className="px-2.5 py-1 text-xs border vtt-border vtt-surface vtt-muted hover:opacity-100 inline-flex items-center gap-1"
                                  >
                                    <Copy className="w-3 h-3" />
                                    Duplicar
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => addBlock(block.type, group.section, index)}
                                    className="px-2.5 py-1 text-xs border vtt-border vtt-surface vtt-accent-text hover:underline"
                                  >
                                    + Abaixo
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => removeBlock(block.id)}
                                  className="text-xs text-red-500 hover:underline"
                                >
                                  Excluir bloco
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {/* Notion / Google Docs Inline Quick-Add Footer inside every Section */}
                    <div className="col-span-12 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setOpenSectionQuickAdd((cur) =>
                            cur === group.section ? null : group.section
                          )
                        }
                        className="w-full py-2 px-3 text-left text-xs vtt-muted hover:vtt-text hover:vtt-canvas border border-dashed border-transparent hover:vtt-border transition-colors flex items-center justify-between"
                      >
                        <span>+ Novo bloco em {group.section}...</span>
                        <span className="text-[10px] font-mono opacity-75">
                          Caixa de Variável · Atributo · Rolagem · Texto
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </section>
            );
          })}
        </div>
        )}
      </div>
    );
  }

  function getSheetInitials(name: string): string {
    const clean = (name || '').trim();
    if (!clean) return '?';
    const parts = clean.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return clean.slice(0, 2).toUpperCase();
  }

  return (
    <div className="h-full min-h-0 flex flex-col">
      {/* Top Bar: Clickable Portrait Icons Strip (in session) or Back-to-Icons Bar (in Lobby) */}
      <div className="px-4 sm:px-5 py-3 border-b vtt-border flex items-center justify-between gap-3 vtt-subtle shrink-0">
        {isOutOfSessionVault ? (
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {activeSheet ? (
              <button
                type="button"
                onClick={() => setSelectedId('')}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border vtt-border vtt-surface hover:vtt-accent-text transition-colors shrink-0"
                title="Voltar para ícones dos personagens"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Fichas</span>
              </button>
            ) : (
              <span className="text-xs font-semibold vtt-muted truncate">
                {sheets.length > 0
                  ? `${sheets.length} ${sheets.length === 1 ? 'personagem' : 'personagens'}`
                  : 'Nenhuma ficha'}
              </span>
            )}
            {activeSheet && (
              <span className="text-xs font-bold font-typewriter truncate">
                {activeSheet.name}
              </span>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 overflow-x-auto min-w-0 flex-1 py-0.5">
            {sheets.length === 0 ? (
              <span className="text-xs vtt-muted whitespace-nowrap">Nenhuma ficha</span>
            ) : (
              sheets.map((s) => {
                const isOpen = activeSheet?.id === s.id;
                const portraitUrl = avatarUrlsBySheetId[s.id];
                return (
                  <button
                    key={s.id}
                    type="button"
                    draggable={canDragToCanvas}
                    onDragStart={(e) => {
                      if (!canDragToCanvas) return;
                      e.dataTransfer.setData(
                        'application/x-vtt-sheet',
                        JSON.stringify({
                          sheetId: s.id,
                          name: s.name,
                          imageUrl: s.avatarUrl || '',
                          mediaId: s.avatarMediaId || '',
                        })
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => {
                      setShowNewDrawer(false);
                      setSelectedId((cur) => (cur === s.id ? '' : s.id));
                    }}
                    className={`group relative flex items-center gap-2 pr-2.5 pl-1 py-1 rounded-lg border transition-all shrink-0 cursor-pointer ${
                      isOpen
                        ? 'vtt-surface border-[var(--accent-primary)] ring-1 ring-[var(--accent-primary)]/40 shadow-sm'
                        : 'vtt-canvas vtt-border opacity-80 hover:opacity-100 hover:vtt-surface'
                    }`}
                    title={
                      isOpen
                        ? `Clique para fechar a ficha de ${s.name}`
                        : `Clique para abrir a ficha de ${s.name}`
                    }
                  >
                    <span className="relative w-8 h-8 rounded-md overflow-hidden vtt-subtle border vtt-border flex items-center justify-center shrink-0">
                      {portraitUrl ? (
                        <img
                          src={portraitUrl}
                          alt={s.name}
                          draggable={false}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-[11px] font-bold font-typewriter vtt-accent-text">
                          {getSheetInitials(s.name)}
                        </span>
                      )}
                    </span>
                    <span className="text-[11px] font-semibold max-w-[84px] truncate">
                      {s.name}
                    </span>
                    {isOpen && (
                      <X className="w-3 h-3 vtt-muted group-hover:vtt-accent-text shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        )}

        <div className="flex items-center gap-2.5 shrink-0">
          {activeSheet && (
            <div className="flex items-center gap-1 pr-2 border-r vtt-border">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!canUndo}
                className="p-1 vtt-muted hover:vtt-text disabled:opacity-30 transition-opacity"
                title="Desfazer (Ctrl+Z)"
                aria-label="Desfazer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!canRedo}
                className="p-1 vtt-muted hover:vtt-text disabled:opacity-30 transition-opacity"
                title="Refazer (Ctrl+Y)"
                aria-label="Refazer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {activeSheet && onProjectToTv && (
            <button
              type="button"
              onClick={() => onProjectToTv(activeSheet)}
              className="text-xs font-medium vtt-muted hover:opacity-100"
              title="Apresentar na TV"
            >
              TV
            </button>
          )}
          {activeSheet && (
            <button
              type="button"
              onClick={() => setShowA4Modal(true)}
              className="inline-flex items-center gap-1 text-xs font-medium vtt-muted hover:vtt-text whitespace-nowrap"
              title="Abrir Ficha em Tela Cheia (Layout Bento RPG)"
            >
              <Maximize2 className="w-3 h-3" />
              <span className="hidden sm:inline">Tela Cheia</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setNewCreationTab('scratch');
              setShowNewDrawer((v) => !v);
            }}
            className="text-xs font-semibold vtt-accent-text hover:underline whitespace-nowrap"
          >
            {showNewDrawer ? 'Fechar' : '+ Nova'}
          </button>
        </div>
      </div>

      {/* Creation Drawer (Progressive Disclosure & -40% Text Cut) */}
      {showNewDrawer && (
        <div className="p-6 border-b vtt-border vtt-canvas space-y-6 overflow-y-auto overscroll-contain max-h-[75vh] shrink-0">
          <div className="flex items-center justify-between gap-4 border-b vtt-border pb-3">
            <div className="flex items-center gap-5 overflow-x-auto">
              <button
                type="button"
                onClick={() => setNewCreationTab('scratch')}
                className={`pb-1 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  newCreationTab === 'scratch'
                    ? 'vtt-accent-text border-current'
                    : 'vtt-muted border-transparent hover:opacity-100'
                }`}
              >
                Criar do Zero
              </button>
              <button
                type="button"
                onClick={() => setNewCreationTab('systems')}
                className={`pb-1 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  newCreationTab === 'systems'
                    ? 'vtt-accent-text border-current'
                    : 'vtt-muted border-transparent hover:opacity-100'
                }`}
              >
                Sistemas Prontos ({OFFICIAL_SYSTEM_TEMPLATES.length})
              </button>
              {!isOutOfSessionVault && (
                <button
                  type="button"
                  onClick={() => setNewCreationTab('personal')}
                  className={`pb-1 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    newCreationTab === 'personal'
                      ? 'vtt-accent-text border-current'
                      : 'vtt-muted border-transparent hover:opacity-100'
                  }`}
                >
                  Personagens ({personalCharacters.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setNewCreationTab('templates')}
                className={`pb-1 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  newCreationTab === 'templates'
                    ? 'vtt-accent-text border-current'
                    : 'vtt-muted border-transparent hover:opacity-100'
                }`}
              >
                Modelos ({campaignTemplates.length + dedupedLocalTemplates.length})
              </button>
              <button
                type="button"
                onClick={() => setNewCreationTab('pdf')}
                className={`pb-1 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                  newCreationTab === 'pdf'
                    ? 'vtt-accent-text border-current'
                    : 'vtt-muted border-transparent hover:opacity-100'
                }`}
              >
                Ler PDF
              </button>
            </div>
            <button
              type="button"
              onClick={() => setShowNewDrawer(false)}
              className="text-xs vtt-muted hover:opacity-100 shrink-0"
              aria-label="Fechar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* TAB 1 (DEFAULT): CRIAR DO ZERO */}
          {newCreationTab === 'scratch' && (
            <form onSubmit={handleCreateBlank} className="space-y-5 vtt-surface p-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Nome do Personagem</span>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    maxLength={100}
                    placeholder="Ex: Kaelen"
                    className="w-full px-3.5 py-2.5 text-xs border vtt-border vtt-canvas"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Sistema ou Classe</span>
                  <input
                    type="text"
                    value={newSystem}
                    onChange={(e) => setNewSystem(e.target.value)}
                    maxLength={80}
                    placeholder="Ex: D&D 5e, Ordem, Livre..."
                    className="w-full px-3.5 py-2.5 text-xs border vtt-border vtt-canvas"
                  />
                </label>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold block">Estrutura Inicial</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setScratchStructureMode('empty')}
                    className={`p-3.5 text-left border transition-colors ${
                      scratchStructureMode === 'empty'
                        ? 'vtt-accent-btn border-transparent'
                        : 'vtt-canvas vtt-border'
                    }`}
                  >
                    <p className="text-xs font-semibold">Em Branco</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        scratchStructureMode === 'empty' ? 'opacity-90' : 'vtt-muted'
                      }`}
                    >
                      Monte abas, textos e tabelas livremente.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScratchStructureMode('guided')}
                    className={`p-3.5 text-left border transition-colors ${
                      scratchStructureMode === 'guided'
                        ? 'vtt-accent-btn border-transparent'
                        : 'vtt-canvas vtt-border'
                    }`}
                  >
                    <p className="text-xs font-semibold">Com Atributos Base</p>
                    <p
                      className={`text-[11px] mt-0.5 ${
                        scratchStructureMode === 'guided' ? 'opacity-90' : 'vtt-muted'
                      }`}
                    >
                      Inicia com atributos e barras de vida prontas.
                    </p>
                  </button>
                </div>
              </div>

              {/* Progressive Disclosure for Advanced Scratch Options */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowScratchAdvanced((v) => !v)}
                  className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                >
                  {showScratchAdvanced
                    ? 'Ocultar opções avançadas'
                    : 'Opções avançadas (abas, dados e visibilidade)'}
                </button>
              </div>

              {showScratchAdvanced && (
                <div className="p-4 vtt-canvas space-y-4">
                  {scratchStructureMode === 'empty' ? (
                    <label className="block space-y-1.5">
                      <span className="text-xs font-medium">Abas Iniciais</span>
                      <input
                        type="text"
                        value={scratchSectionsCsv}
                        onChange={(e) => setScratchSectionsCsv(e.target.value)}
                        placeholder="Atributos, Combate, Inventário, História"
                        className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                      />
                    </label>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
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
                            className={`p-2.5 text-left border transition-colors ${
                              newSystemPreset === preset.id
                                ? 'vtt-accent-btn border-transparent'
                                : 'vtt-surface vtt-border'
                            }`}
                          >
                            <p className="text-xs font-semibold">{preset.label}</p>
                          </button>
                        ))}
                      </div>

                      <label className="block space-y-1.5">
                        <span className="text-xs font-medium">Atributos Iniciais</span>
                        <input
                          type="text"
                          value={newAttrsCsv}
                          onChange={(e) => setNewAttrsCsv(e.target.value)}
                          placeholder="Força, Agilidade, Intelecto, Vigor, Presença"
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                        />
                      </label>
                    </div>
                  )}

                  {!isOutOfSessionVault && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t vtt-border">
                      <label className="block space-y-1">
                        <span className="text-xs font-medium">Visibilidade</span>
                        <select
                          value={newInitialVisibility}
                          onChange={(e) =>
                            setNewInitialVisibility(e.target.value as SheetVisibility)
                          }
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                        >
                          <option value="private">Privada</option>
                          <option value="public">Pública</option>
                          {isGM && <option value="claimable">Reivindicável (Claimable)</option>}
                          {isGM && <option value="gm_hidden">Oculta (Só Mestre)</option>}
                        </select>
                      </label>

                      {isGM && campaignMembers.length > 0 && (
                        <label className="block space-y-1">
                          <span className="text-xs font-medium">Jogador</span>
                          <select
                            value={newAssignedPlayerUid}
                            onChange={(e) => setNewAssignedPlayerUid(e.target.value)}
                            className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                          >
                            <option value="">Mestre / Sem vínculo</option>
                            {campaignMembers.map((m) => (
                              <option key={m.uid} value={m.uid}>
                                {m.displayName}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 1 Primary CTA + Quiet Secondary Link */}
              <div className="flex items-center justify-between gap-4 pt-2">
                {activeSheet ? (
                  <button
                    type="button"
                    onClick={() => void handleDuplicateCurrent()}
                    className="text-xs vtt-muted hover:opacity-100 underline underline-offset-4"
                  >
                    Duplicar ficha atual
                  </button>
                ) : (
                  <span />
                )}
                <button
                  type="submit"
                  disabled={!newName.trim() || importingPdf}
                  className="px-5 py-2.5 text-xs font-semibold vtt-accent-btn disabled:opacity-50"
                >
                  Criar Ficha
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: SISTEMAS PRONTOS (Curated Official Automated Sheets) */}
          {newCreationTab === 'systems' && (
            <div className="vtt-surface p-6 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-xs font-semibold">Nome do Personagem</span>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    maxLength={100}
                    placeholder="Ex: Lyra, Arthur, Dr. Vance..."
                    className="w-full px-3.5 py-2.5 text-xs border vtt-border vtt-canvas"
                  />
                </label>

                {!isOutOfSessionVault && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1.5">
                      <span className="text-xs font-semibold">Visibilidade</span>
                      <select
                        value={newInitialVisibility}
                        onChange={(e) =>
                          setNewInitialVisibility(e.target.value as SheetVisibility)
                        }
                        className="w-full px-3 py-2.5 text-xs border vtt-border vtt-canvas"
                      >
                        <option value="private">Privada</option>
                        <option value="public">Pública</option>
                        {isGM && <option value="claimable">Reivindicável</option>}
                        {isGM && <option value="gm_hidden">Oculta (Só Mestre)</option>}
                      </select>
                    </label>

                    {isGM && campaignMembers.length > 0 && (
                      <label className="block space-y-1.5">
                        <span className="text-xs font-semibold">Jogador</span>
                        <select
                          value={newAssignedPlayerUid}
                          onChange={(e) => setNewAssignedPlayerUid(e.target.value)}
                          className="w-full px-3 py-2.5 text-xs border vtt-border vtt-canvas"
                        >
                          <option value="">Sem vínculo</option>
                          {campaignMembers.map((m) => (
                            <option key={m.uid} value={m.uid}>
                              {m.displayName}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4">
                {OFFICIAL_SYSTEM_TEMPLATES.map((sys) => {
                  const isBusy = creatingOfficialSystemId === sys.id;
                  return (
                    <div
                      key={sys.id}
                      className="p-5 vtt-canvas border vtt-border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: sys.accentColor }}
                          />
                          <h4 className="text-sm font-bold font-typewriter">{sys.name}</h4>
                          <span className="text-[11px] font-mono vtt-muted">
                            {sys.editionLabel}
                          </span>
                        </div>
                        <p className="text-xs vtt-muted leading-relaxed">{sys.description}</p>
                        <p className="text-[11px] font-mono vtt-muted pt-0.5">
                          {sys.highlights.join(' · ')}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={Boolean(creatingOfficialSystemId)}
                        onClick={() => void handleCreateOfficialSystemSheet(sys.id)}
                        className="px-4 py-2.5 text-xs font-semibold vtt-accent-btn shrink-0 disabled:opacity-50 inline-flex items-center justify-center gap-1.5"
                      >
                        {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{isBusy ? 'Criando...' : 'Criar Ficha'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: MEUS PERSONAGENS */}
          {newCreationTab === 'personal' && !isOutOfSessionVault && (
            <div className="vtt-surface p-6 space-y-4">
              {personalCharacters.length === 0 ? (
                <p className="text-xs vtt-muted text-center py-6">
                  Nenhum personagem salvo fora de sessão.
                </p>
              ) : (
                <div className="space-y-3">
                  {personalCharacters.map((char) => (
                    <div
                      key={char.id}
                      className="p-4 vtt-canvas flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{char.name}</p>
                        <p className="text-[11px] vtt-muted truncate">
                          {char.subtitle || 'Sem classe'} · {char.templateId || 'Sistema Livre'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleImportPersonalCharacterToSession(char)}
                        className="px-4 py-2 text-xs font-semibold vtt-accent-btn whitespace-nowrap shrink-0"
                      >
                        Usar na Mesa
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MODELOS */}
          {newCreationTab === 'templates' && (
            <div className="vtt-surface p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  maxLength={100}
                  placeholder="Nome do personagem (opcional)..."
                  className="flex-1 px-3.5 py-2 text-xs border vtt-border vtt-canvas"
                />
                <button
                  type="button"
                  onClick={() => setShowImportTemplateBox((v) => !v)}
                  className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4 whitespace-nowrap"
                >
                  {showImportTemplateBox ? 'Fechar' : 'Importar código'}
                </button>
              </div>

              {showImportTemplateBox && (
                <div className="p-4 vtt-canvas space-y-3">
                  <textarea
                    value={importTemplateText}
                    onChange={(e) => setImportTemplateText(e.target.value)}
                    rows={3}
                    placeholder="Cole o código FOLIO-TPL:... ou JSON"
                    className="w-full px-3 py-2 text-xs font-mono border vtt-border vtt-surface resize-y"
                  />
                  <div className="flex items-center justify-between gap-3">
                    <label className="text-xs font-medium vtt-muted hover:opacity-100 cursor-pointer underline underline-offset-4">
                      Carregar arquivo .json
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
                      className="px-4 py-2 text-xs font-semibold vtt-accent-btn disabled:opacity-50"
                    >
                      Importar
                    </button>
                  </div>
                </div>
              )}

              {campaignTemplates.length === 0 && dedupedLocalTemplates.length === 0 ? (
                <p className="text-xs vtt-muted py-4">
                  Nenhum modelo salvo. Use <strong>Virar Template</strong> nas opções de qualquer ficha.
                </p>
              ) : (
                <div className="space-y-3">
                  {[...campaignTemplates, ...dedupedLocalTemplates].map((tpl) => (
                    <div
                      key={tpl.id}
                      className="p-4 vtt-canvas flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold truncate">{tpl.name}</p>
                        <p className="text-[11px] vtt-muted truncate">
                          {tpl.systemName} · {tpl.blocks.length} blocos
                        </p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => void handleCopyTemplateCode(tpl)}
                          className="text-xs vtt-muted hover:opacity-100"
                          title="Copiar código"
                        >
                          {copiedTemplateId === tpl.id ? 'Copiado' : 'Código'}
                        </button>
                        <button
                          type="button"
                          disabled={creatingFromTemplateId === tpl.id}
                          onClick={() => void handleCreateSheetFromTemplate(tpl)}
                          className="px-4 py-2 text-xs font-semibold vtt-accent-btn disabled:opacity-50 whitespace-nowrap"
                        >
                          {creatingFromTemplateId === tpl.id ? 'Criando...' : 'Usar'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: LER PDF */}
          {newCreationTab === 'pdf' && (
            <div className="vtt-surface p-6 flex items-center justify-between gap-4 flex-wrap">
              <div className="space-y-1">
                <p className="text-xs font-bold font-typewriter">Importar Ficha de PDF</p>
                <p className="text-xs vtt-muted">
                  Extrai atributos, perícias e barras automaticamente.
                </p>
              </div>
              <label className="py-2.5 px-5 text-xs font-semibold vtt-accent-btn cursor-pointer flex items-center gap-2 whitespace-nowrap">
                {importingPdf ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>{importStatus || 'Lendo PDF...'}</span>
                  </>
                ) : (
                  <>
                    <FileUp className="w-3.5 h-3.5" />
                    <span>Escolher PDF</span>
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
          )}
        </div>
      )}

      {/* Character Portrait Icons Gallery (when no sheet is open) OR Scrollable Active Sheet */}
      {!activeSheet ? (
        sheets.length > 0 ? (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs vtt-muted">
                Clique em um personagem para abrir a ficha.
              </p>
            </div>

            <div
              className={`grid gap-4 sm:gap-5 ${
                isOutOfSessionVault
                  ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                  : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {sheets.map((s) => {
                const portraitUrl = avatarUrlsBySheetId[s.id];
                const visBadge =
                  s.visibility === 'claimable'
                    ? 'Disponível'
                    : s.visibility === 'gm_hidden'
                      ? 'Oculta'
                      : null;
                return (
                  <button
                    key={s.id}
                    type="button"
                    draggable={canDragToCanvas}
                    onDragStart={(e) => {
                      if (!canDragToCanvas) return;
                      e.dataTransfer.setData(
                        'application/x-vtt-sheet',
                        JSON.stringify({
                          sheetId: s.id,
                          name: s.name,
                          imageUrl: s.avatarUrl || '',
                          mediaId: s.avatarMediaId || '',
                        })
                      );
                      e.dataTransfer.effectAllowed = 'copy';
                    }}
                    onClick={() => {
                      setShowNewDrawer(false);
                      setSelectedId(s.id);
                    }}
                    className="group text-left flex flex-col items-center p-3 rounded-xl vtt-surface border vtt-border hover:border-[var(--accent-primary)] transition-all cursor-pointer"
                  >
                    <div className="relative w-full aspect-square rounded-lg overflow-hidden vtt-canvas border vtt-border flex items-center justify-center">
                      {portraitUrl ? (
                        <img
                          src={portraitUrl}
                          alt={s.name}
                          draggable={false}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <span className="text-2xl sm:text-3xl font-bold font-typewriter vtt-accent-text opacity-85">
                          {getSheetInitials(s.name)}
                        </span>
                      )}
                      {visBadge && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider bg-black/75 text-white rounded">
                          {visBadge}
                        </span>
                      )}
                    </div>
                    <div className="w-full pt-2.5 text-center space-y-0.5">
                      <p className="text-xs sm:text-sm font-bold font-typewriter truncate group-hover:vtt-accent-text transition-colors">
                        {s.name}
                      </p>
                      <p className="text-[10px] vtt-muted truncate">
                        {s.templateId || s.subtitle || 'Ficha'}
                        {!isOutOfSessionVault &&
                        s.ownerName &&
                        s.ownerUid !== currentUserUid
                          ? ` · ${s.ownerName}`
                          : ''}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Quick Create Card */}
              <button
                type="button"
                onClick={() => {
                  setNewCreationTab('scratch');
                  setShowNewDrawer(true);
                }}
                className="group flex flex-col items-center justify-center p-3 rounded-xl border border-dashed vtt-border hover:border-[var(--accent-primary)] vtt-canvas/50 hover:vtt-surface transition-all min-h-[140px] cursor-pointer"
              >
                <div className="w-11 h-11 rounded-full border vtt-border flex items-center justify-center vtt-muted group-hover:vtt-accent-text group-hover:border-[var(--accent-primary)] transition-colors">
                  <Plus className="w-5 h-5" />
                </div>
                <span className="mt-2.5 text-xs font-semibold vtt-muted group-hover:vtt-text">
                  Nova Ficha
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col items-center justify-center p-10 text-center space-y-6">
            <div className="space-y-2 max-w-xs">
              <h2 className="text-base font-bold font-typewriter">Nenhuma Ficha Criada</h2>
              <p className="text-xs vtt-muted leading-relaxed">
                Crie uma ficha do zero, escolha um sistema pronto ou importe um PDF.
              </p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setNewCreationTab('scratch');
                  setShowNewDrawer(true);
                }}
                className="px-6 py-3 text-xs font-semibold vtt-accent-btn"
              >
                Criar Ficha
              </button>
              <label className="text-xs font-medium vtt-muted hover:opacity-100 cursor-pointer underline underline-offset-4">
                {importingPdf ? importStatus || 'Lendo PDF...' : 'Importar PDF'}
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
        )
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-8">
          {/* Claimable Sheet Banner for Players */}
          {!isOutOfSessionVault &&
            activeSheet.visibility === 'claimable' &&
            activeSheet.ownerUid !== currentUserUid && (
              <div className="p-5 border border-amber-500/60 bg-amber-500/10 flex items-center justify-between gap-4 flex-wrap">
                <div className="space-y-0.5">
                  <p className="text-xs font-bold font-typewriter">Personagem Disponível</p>
                  <p className="text-xs vtt-muted">
                    Vincule esta ficha pronta ao seu jogador.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClaimActiveSheet}
                  className="px-4 py-2 text-xs font-semibold vtt-accent-btn whitespace-nowrap"
                >
                  Reivindicar
                </button>
              </div>
            )}

          {/* CRPG HERO HEADER (Baldur's Gate 3 / The Witcher 3 / Notion Page Title — Strict Rule of 3 Elements) */}
          <div className="p-6 sm:p-7 vtt-surface space-y-6">
            {/* ELEMENT 1: Large RPG Portrait + Hierarchical Character Title */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <div
                draggable={canDragToCanvas}
                onDragStart={handleDragPortraitToCanvas}
                className={`relative shrink-0 group ${
                  canDragToCanvas ? 'cursor-grab active:cursor-grabbing' : ''
                }`}
                title={
                  canDragToCanvas
                    ? 'Clique para trocar foto · Arraste para colocar token no mapa'
                    : 'Trocar foto do personagem'
                }
              >
                <label className="relative w-28 h-28 sm:w-32 sm:h-32 border-2 border-amber-500/35 shadow-xl vtt-canvas overflow-hidden cursor-pointer flex items-center justify-center">
                  {avatarResolvedUrl ? (
                    <img
                      src={avatarResolvedUrl}
                      alt={activeSheet.name}
                      draggable={false}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex flex-col items-center justify-center gap-1.5 text-center p-2">
                      <Camera className="w-7 h-7 vtt-muted group-hover:opacity-100" />
                      <span className="text-[10px] font-semibold uppercase tracking-wider vtt-muted">
                        Retrato
                      </span>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end justify-center pb-2.5">
                    <span className="px-2.5 py-1 text-[10px] font-semibold text-white bg-black/75 border border-white/20 inline-flex items-center gap-1">
                      <Upload className="w-3 h-3" />
                      {uploadingAvatar ? 'Enviando...' : 'Foto'}
                    </span>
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

                {avatarResolvedUrl && (
                  <button
                    type="button"
                    onClick={() => setShowPortraitModal(true)}
                    className="absolute top-1.5 right-1.5 p-1.5 bg-black/75 text-white border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black"
                    title="Ampliar retrato do personagem"
                    aria-label="Ampliar retrato"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex-1 min-w-0 space-y-2.5">
                <input
                  type="text"
                  value={activeSheet.name}
                  onChange={(e) => patchSheet({ ...activeSheet, name: e.target.value })}
                  placeholder="Nome do Personagem"
                  className="w-full text-2xl sm:text-3xl font-bold font-typewriter tracking-tight leading-tight bg-transparent border-b border-transparent focus:border-current pb-0.5"
                />

                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={activeSheet.subtitle}
                    onChange={(e) => patchSheet({ ...activeSheet, subtitle: e.target.value })}
                    placeholder="Classe, arquétipo ou origem..."
                    className="flex-1 min-w-[140px] text-sm font-medium vtt-muted bg-transparent border-b border-transparent focus:border-current"
                  />
                  <input
                    type="text"
                    value={activeSheet.templateId || ''}
                    onChange={(e) => patchSheet({ ...activeSheet, templateId: e.target.value })}
                    placeholder="Sistema"
                    className="w-32 px-2 py-0.5 text-[11px] font-mono uppercase tracking-wider vtt-accent-text text-right bg-transparent border-b border-transparent focus:border-current shrink-0"
                  />
                </div>

                {/* ELEMENT 2: Primary Data (Level + Unboxed CRPG Vitals) + 1 Primary CTA ("Rolar Iniciativa") */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
                  <div className="flex items-center gap-5 text-xs font-mono flex-wrap">
                    <span className="inline-flex items-center gap-1.5">
                      <strong className="vtt-accent-text">Nível</strong>
                      <button
                        type="button"
                        onClick={() => handleStepSheetLevel(-1)}
                        className="px-1 text-xs vtt-muted hover:vtt-text"
                        title="Diminuir nível"
                      >
                        -
                      </button>
                      <strong
                        onClick={() => {
                          if (vttStats.levelBlock) {
                            setInlineEditValueId(vttStats.levelBlock.id);
                          } else {
                            handleStepSheetLevel(0);
                          }
                        }}
                        className="text-sm tabular-nums cursor-pointer hover:underline"
                        title="Clique para editar o Nível (use {Nível} em qualquer fórmula)"
                      >
                        {vttStats.levelValue ?? 1}
                      </strong>
                      <button
                        type="button"
                        onClick={() => handleStepSheetLevel(1)}
                        className="px-1 text-xs vtt-muted hover:vtt-text"
                        title="Subir de nível (+1)"
                      >
                        +
                      </button>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <strong className="text-red-500">PV</strong>
                      {vttStats.hpBlock && (
                        <button
                          type="button"
                          onClick={() => handleStepSheetHp(-1)}
                          className="px-1 text-xs vtt-muted hover:vtt-text"
                          title="Diminuir PV (-1)"
                        >
                          -
                        </button>
                      )}
                      <strong className="text-sm tabular-nums">
                        {vttStats.hpCurrent}/{vttStats.hpMax}
                      </strong>
                      {vttStats.hpBlock && (
                        <button
                          type="button"
                          onClick={() => handleStepSheetHp(1)}
                          className="px-1 text-xs vtt-muted hover:vtt-text"
                          title="Aumentar PV (+1)"
                        >
                          +
                        </button>
                      )}
                    </span>
                    {vttStats.manaBlock && (
                      <span className="inline-flex items-center gap-1">
                        <strong className="text-sky-400">
                          {vttStats.manaBlock.label.slice(0, 10)}
                        </strong>
                        <button
                          type="button"
                          onClick={() => handleStepSheetMana(-1)}
                          className="px-1 text-xs vtt-muted hover:vtt-text"
                          title="Diminuir (-1)"
                        >
                          -
                        </button>
                        <strong className="text-sm tabular-nums">
                          {vttStats.manaBlock.current ?? 0}/{vttStats.manaBlock.max ?? 10}
                        </strong>
                        <button
                          type="button"
                          onClick={() => handleStepSheetMana(1)}
                          className="px-1 text-xs vtt-muted hover:vtt-text"
                          title="Aumentar (+1)"
                        >
                          +
                        </button>
                      </span>
                    )}
                    <span>
                      <strong className="vtt-muted">Defesa</strong>{' '}
                      <strong className="text-sm tabular-nums">{vttStats.acValue ?? '—'}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void triggerSheetRoll(
                        {
                          sheetName: activeSheet.name,
                          label: 'Iniciativa',
                          formula: vttStats.initiativeFormula,
                          blocks: activeSheet.blocks,
                          critMin: sheetDefaultCrit.critMin,
                          critMultiplier: sheetDefaultCrit.critMultiplier,
                          fumbleMax: sheetDefaultCrit.fumbleMax,
                        },
                        'initiative'
                      )
                    }
                    className="px-4 py-2 text-xs font-semibold vtt-accent-btn inline-flex items-center gap-2 whitespace-nowrap"
                  >
                    <Dices className="w-3.5 h-3.5" />
                    <span>Rolar Iniciativa</span>
                  </button>
                </div>
              </div>
            </div>

            {/* ELEMENT 3: Max 2 Quiet Secondary Groups (Quick System Creator + "+ Adicionar" & "Preset / Opções") */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t vtt-border">
              <div className="flex flex-wrap items-center gap-4">
                {detectedSystemId === 'dnd5e_2024' && (
                  <button
                    type="button"
                    onClick={() => setShowDnD5eBuilder(true)}
                    className="text-xs font-semibold vtt-accent-text hover:underline inline-flex items-center gap-1"
                    title="Configurar Classe, Espécie, Origem, Level Up 1–20 e criar Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Classe, Origem &amp; Homebrew</span>
                  </button>
                )}
                {detectedSystemId === 'tormenta20_jda' && (
                  <button
                    type="button"
                    onClick={() => setShowT20Builder(true)}
                    className="text-xs font-semibold vtt-accent-text hover:underline inline-flex items-center gap-1"
                    title="Configurar Raça, Origem, Classe, Divindade, Level Up 1–20 e criar Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Raça, Classe &amp; Homebrew</span>
                  </button>
                )}
                {detectedSystemId === 'coc_7e_ptbr' && (
                  <button
                    type="button"
                    onClick={() => setShowCoC7eBuilder(true)}
                    className="text-xs font-semibold vtt-accent-text hover:underline inline-flex items-center gap-1"
                    title="Configurar Ocupação, Idade, Fase de Desenvolvimento e criar Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Construtor CoC 7e &amp; Homebrew</span>
                  </button>
                )}
                {detectedSystemId === 'cyberpunk_red' && (
                  <button
                    type="button"
                    onClick={() => setShowCpRedBuilder(true)}
                    className="text-xs font-semibold vtt-accent-text hover:underline inline-flex items-center gap-1"
                    title="Configurar Role, Rank 1–10, Lifepath e criar Role Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Role, Lifepath &amp; Homebrew</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowSystemQuickAdd(true)}
                  className="text-xs font-semibold vtt-accent-text hover:underline inline-flex items-center gap-1"
                  title="Criador guiado adaptado ao sistema desta ficha"
                >
                  <Swords className="w-3.5 h-3.5" />
                  <span>{getQuickAddButtonLabel(detectedSystemId)}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddBlockMenu((v) => !v)}
                  className="text-xs font-medium vtt-muted hover:vtt-text hover:underline"
                >
                  {showAddBlockMenu ? 'Fechar blocos' : '+ Outro bloco'}
                </button>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={openSaveTemplateBox}
                  className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                  title="Salvar ou exportar esta ficha como Preset / Sistema de RPG (.json ou código)"
                >
                  Exportar Preset
                </button>
                <button
                  type="button"
                  onClick={() => setShowSheetOptions((v) => !v)}
                  className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                >
                  {showSheetOptions ? 'Ocultar opções' : 'Opções & PDF'}
                </button>
              </div>
            </div>

            {/* PROGRESSIVE DISCLOSURE: Sheet Options (Player Link, Visibility, Bio, Mode, Export, Delete) */}
            {showSheetOptions && (
              <div className="p-5 vtt-canvas space-y-5">
                {!isOutOfSessionVault && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="space-y-1.5 block">
                      <span className="text-xs font-medium vtt-muted block">Jogador Vinculado</span>
                      {isGM && campaignMembers.length > 0 ? (
                        <select
                          value={activeSheet.ownerUid || ''}
                          onChange={(e) => {
                            const targetUid = e.target.value;
                            const member = campaignMembers.find((m) => m.uid === targetUid);
                            patchSheet({
                              ...activeSheet,
                              ownerUid: member
                                ? member.uid
                                : currentUserUid || activeSheet.ownerUid,
                              ownerName: member ? member.displayName : 'Mestre',
                            });
                            onNotify(
                              member
                                ? `Ficha vinculada a ${member.displayName}.`
                                : 'Ficha vinculada ao Mestre.'
                            );
                          }}
                          className="w-full px-3 py-2 text-xs border vtt-border vtt-surface"
                        >
                          <option value={activeSheet.gmUid || currentUserUid || ''}>
                            Mestre (Sem jogador fixo)
                          </option>
                          {campaignMembers.map((m) => (
                            <option key={m.uid} value={m.uid}>
                              {m.displayName}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div className="px-3 py-2 text-xs border vtt-border vtt-surface font-semibold">
                          {activeSheet.ownerName ||
                            (activeSheet.ownerUid === currentUserUid ? 'Você' : 'Mestre')}
                        </div>
                      )}
                    </label>

                    <label className="space-y-1.5 block">
                      <span className="text-xs font-medium vtt-muted block">Visibilidade</span>
                      <select
                        value={activeSheet.visibility || 'private'}
                        onChange={(e) => {
                          const nextVis = e.target.value as SheetVisibility;
                          patchSheet({ ...activeSheet, visibility: nextVis });
                          onNotify('Visibilidade atualizada.');
                        }}
                        disabled={!isGM && activeSheet.ownerUid !== currentUserUid}
                        className="w-full px-3 py-2 text-xs border vtt-border vtt-surface disabled:opacity-60"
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
                    </label>
                  </div>
                )}

                {/* Bio Field */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium vtt-muted">Biografia / Apresentação TV</span>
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
                    placeholder="História ou frase marcante..."
                    className="w-full px-3 py-2 text-xs border vtt-border vtt-surface resize-y leading-relaxed"
                  />
                </div>

                {/* Mode Switcher: Interactive vs Original PDF */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => patchSheet({ ...activeSheet, mode: 'modular' })}
                    className={`flex-1 py-2 text-xs font-semibold border ${
                      activeSheet.mode === 'modular'
                        ? 'vtt-accent-btn border-transparent'
                        : 'vtt-surface vtt-border vtt-muted'
                    }`}
                  >
                    Ficha Interativa
                  </button>
                  <button
                    type="button"
                    onClick={() => patchSheet({ ...activeSheet, mode: 'pdf' })}
                    className={`flex-1 py-2 text-xs font-semibold border ${
                      activeSheet.mode === 'pdf'
                        ? 'vtt-accent-btn border-transparent'
                        : 'vtt-surface vtt-border vtt-muted'
                    }`}
                  >
                    PDF Original
                  </button>
                </div>

                {/* Draggable Token Strip for GM */}
                {canDragToCanvas && (
                  <div
                    draggable
                    onDragStart={handleDragPortraitToCanvas}
                    className="px-3.5 py-2.5 border border-dashed border-amber-500/60 vtt-surface flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing"
                  >
                    <span className="text-xs font-medium flex items-center gap-2 truncate">
                      <GripVertical className="w-3.5 h-3.5 vtt-accent-text shrink-0" />
                      <span className="truncate">Arrastar token de {activeSheet.name} para o mapa</span>
                    </span>
                  </div>
                )}

                {/* Quiet Action Links Row (Save, Template, Export PDF, Filter Tabs, Delete) */}
                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t vtt-border">
                  <div className="flex flex-wrap items-center gap-4">
                    {!isOutOfSessionVault && (
                      <button
                        type="button"
                        onClick={handleSaveActiveToPersonalVault}
                        className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                      >
                        Salvar em Meus Personagens
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={openSaveTemplateBox}
                      className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                    >
                      Virar Template
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        exportCharacterSheetToPdf(activeSheet);
                        onNotify('Exportando PDF A4...');
                      }}
                      className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                    >
                      Exportar PDF
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowSectionFilterBar((v) => !v)}
                      className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                    >
                      Ocultar abas
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => void onDeleteSheet(activeSheet.id)}
                    className="text-xs font-medium text-red-500 hover:underline"
                  >
                    Excluir ficha
                  </button>
                </div>
              </div>
            )}
          </div>

          {renderActiveSheetBody(false)}
        </div>
      )}

      {/* Portrait Lightbox Modal */}
      {showPortraitModal && activeSheet && avatarResolvedUrl && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowPortraitModal(false)}
        >
          <div
            className="relative max-w-lg w-full vtt-surface border vtt-border shadow-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold font-typewriter">{activeSheet.name}</h3>
                {activeSheet.subtitle && (
                  <p className="text-xs vtt-muted">{activeSheet.subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowPortraitModal(false)}
                className="p-1.5 border vtt-border vtt-canvas"
                aria-label="Fechar retrato"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="w-full max-h-[72vh] overflow-hidden border vtt-border vtt-canvas flex items-center justify-center">
              <img
                src={avatarResolvedUrl}
                alt={activeSheet.name}
                className="max-w-full max-h-[70vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen RPG Bento Character Sheet Modal */}
      {showA4Modal && activeSheet && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5"
          onClick={() => setShowA4Modal(false)}
        >
          <div
            className="w-[98vw] max-w-[1440px] h-[94vh] vtt-surface border vtt-border shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fullscreen RPG Hero Header + Live Vitals HUD */}
            <div className="px-6 sm:px-8 py-5 border-b vtt-border vtt-subtle flex flex-col xl:flex-row xl:items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-4 min-w-0 flex-1">
                <div className="w-16 h-16 sm:w-20 sm:h-20 border-2 border-amber-500/35 shadow-lg vtt-canvas overflow-hidden shrink-0 flex items-center justify-center">
                  {avatarResolvedUrl ? (
                    <img
                      src={avatarResolvedUrl}
                      alt={activeSheet.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <FileText className="w-6 h-6 vtt-muted" />
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline gap-3 min-w-0">
                    <input
                      type="text"
                      value={activeSheet.name}
                      onChange={(e) => patchSheet({ ...activeSheet, name: e.target.value })}
                      className="flex-1 min-w-0 text-xl sm:text-2xl font-bold font-typewriter tracking-tight bg-transparent border-b border-transparent focus:border-current"
                    />
                    {activeSheet.templateId && (
                      <span className="text-[11px] font-mono uppercase tracking-wider vtt-accent-text shrink-0 hidden sm:inline">
                        {activeSheet.templateId}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
                    <input
                      type="text"
                      value={activeSheet.subtitle}
                      onChange={(e) => patchSheet({ ...activeSheet, subtitle: e.target.value })}
                      placeholder="Classe, arquétipo ou origem..."
                      className="min-w-[140px] max-w-xs text-xs sm:text-sm vtt-muted bg-transparent border-b border-transparent focus:border-current"
                    />

                    {/* Live Interactive Vitals HUD */}
                    <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
                      <span className="inline-flex items-center gap-1">
                        <strong className="vtt-accent-text">Nv</strong>
                        <button
                          type="button"
                          onClick={() => handleStepSheetLevel(-1)}
                          className="px-1 vtt-muted hover:vtt-text"
                          title="Diminuir nível"
                        >
                          -
                        </button>
                        <strong className="tabular-nums">{vttStats.levelValue ?? 1}</strong>
                        <button
                          type="button"
                          onClick={() => handleStepSheetLevel(1)}
                          className="px-1 vtt-muted hover:vtt-text"
                          title="Aumentar nível"
                        >
                          +
                        </button>
                      </span>

                      <span className="inline-flex items-center gap-1">
                        <strong className="text-red-500">PV</strong>
                        {vttStats.hpBlock && (
                          <button
                            type="button"
                            onClick={() => handleStepSheetHp(-1)}
                            className="px-1 vtt-muted hover:vtt-text"
                            title="Diminuir PV (-1)"
                          >
                            -
                          </button>
                        )}
                        <strong className="tabular-nums">
                          {vttStats.hpCurrent}/{vttStats.hpMax}
                        </strong>
                        {vttStats.hpBlock && (
                          <button
                            type="button"
                            onClick={() => handleStepSheetHp(1)}
                            className="px-1 vtt-muted hover:vtt-text"
                            title="Aumentar PV (+1)"
                          >
                            +
                          </button>
                        )}
                      </span>

                      {vttStats.manaBlock && (
                        <span className="inline-flex items-center gap-1">
                          <strong className="text-sky-400">
                            {vttStats.manaBlock.label.slice(0, 10)}
                          </strong>
                          <button
                            type="button"
                            onClick={() => handleStepSheetMana(-1)}
                            className="px-1 vtt-muted hover:vtt-text"
                            title="Diminuir (-1)"
                          >
                            -
                          </button>
                          <strong className="tabular-nums">
                            {vttStats.manaBlock.current ?? 0}/{vttStats.manaBlock.max ?? 10}
                          </strong>
                          <button
                            type="button"
                            onClick={() => handleStepSheetMana(1)}
                            className="px-1 vtt-muted hover:vtt-text"
                            title="Aumentar (+1)"
                          >
                            +
                          </button>
                        </span>
                      )}

                      <span>
                        <strong className="vtt-muted">Defesa</strong>{' '}
                        <strong className="tabular-nums">{vttStats.acValue ?? '—'}</strong>
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Controls: Undo/Redo + System Quick Add + Initiative CTA + PDF + Close */}
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="flex items-center gap-1 pr-2 border-r vtt-border">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={!canUndo}
                    className="p-1.5 border vtt-border vtt-canvas vtt-muted hover:vtt-text disabled:opacity-30"
                    title="Desfazer (Ctrl+Z)"
                    aria-label="Desfazer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={!canRedo}
                    className="p-1.5 border vtt-border vtt-canvas vtt-muted hover:vtt-text disabled:opacity-30"
                    title="Refazer (Ctrl+Y)"
                    aria-label="Refazer"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {detectedSystemId === 'dnd5e_2024' && (
                  <button
                    type="button"
                    onClick={() => setShowDnD5eBuilder(true)}
                    className="px-3 py-2 text-xs font-semibold border vtt-border vtt-canvas hover:vtt-surface inline-flex items-center gap-1.5"
                    title="Configurar Classe, Espécie, Origem, Level Up 1–20 e criar Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5 vtt-accent-text" />
                    <span>Classe, Origem &amp; Homebrew</span>
                  </button>
                )}
                {detectedSystemId === 'tormenta20_jda' && (
                  <button
                    type="button"
                    onClick={() => setShowT20Builder(true)}
                    className="px-3 py-2 text-xs font-semibold border vtt-border vtt-canvas hover:vtt-surface inline-flex items-center gap-1.5"
                    title="Configurar Raça, Origem, Classe, Divindade, Level Up 1–20 e criar Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5 vtt-accent-text" />
                    <span>Raça, Classe &amp; Homebrew</span>
                  </button>
                )}
                {detectedSystemId === 'coc_7e_ptbr' && (
                  <button
                    type="button"
                    onClick={() => setShowCoC7eBuilder(true)}
                    className="px-3 py-2 text-xs font-semibold border vtt-border vtt-canvas hover:vtt-surface inline-flex items-center gap-1.5"
                    title="Configurar Ocupação, Idade, Fase de Desenvolvimento e criar Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5 vtt-accent-text" />
                    <span>Construtor CoC 7e &amp; Homebrew</span>
                  </button>
                )}
                {detectedSystemId === 'cyberpunk_red' && (
                  <button
                    type="button"
                    onClick={() => setShowCpRedBuilder(true)}
                    className="px-3 py-2 text-xs font-semibold border vtt-border vtt-canvas hover:vtt-surface inline-flex items-center gap-1.5"
                    title="Configurar Role, Rank 1–10, Lifepath e criar Role Homebrew"
                  >
                    <Sparkles className="w-3.5 h-3.5 vtt-accent-text" />
                    <span>Role, Lifepath &amp; Homebrew</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowSystemQuickAdd(true)}
                  className="px-3 py-2 text-xs font-semibold border vtt-border vtt-canvas hover:vtt-surface inline-flex items-center gap-1.5"
                  title="Criador rápido adaptado ao sistema desta ficha"
                >
                  <Swords className="w-3.5 h-3.5 vtt-accent-text" />
                  <span>{getQuickAddButtonLabel(detectedSystemId)}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void triggerSheetRoll(
                      {
                        sheetName: activeSheet.name,
                        label: 'Iniciativa',
                        formula: vttStats.initiativeFormula,
                        blocks: activeSheet.blocks,
                        critMin: sheetDefaultCrit.critMin,
                        critMultiplier: sheetDefaultCrit.critMultiplier,
                        fumbleMax: sheetDefaultCrit.fumbleMax,
                      },
                      'initiative'
                    )
                  }
                  className="px-4 py-2 text-xs font-semibold vtt-accent-btn inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Dices className="w-3.5 h-3.5" />
                  <span>Iniciativa</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportCharacterSheetToPdf(activeSheet);
                    onNotify('Exportando PDF A4...');
                  }}
                  className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                >
                  PDF
                </button>

                <button
                  type="button"
                  onClick={() =>
                    patchSheet({
                      ...activeSheet,
                      mode: activeSheet.mode === 'pdf' ? 'modular' : 'pdf',
                    })
                  }
                  className="text-xs font-medium vtt-muted hover:opacity-100 underline underline-offset-4"
                >
                  {activeSheet.mode === 'pdf' ? 'Interativa' : 'Anexo PDF'}
                </button>

                <button
                  type="button"
                  onClick={() => setShowA4Modal(false)}
                  className="p-2 border vtt-border vtt-canvas hover:vtt-subtle"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 sm:p-7 vtt-canvas">
              {renderActiveSheetBody(true)}
            </div>
          </div>
        </div>
      )}

      {/* System-Aware Quick Weapon / Spell / Armor / Cyberware / Item Creator Modal */}
      {activeSheet && (
        <SystemQuickAddModal
          open={showSystemQuickAdd}
          onClose={() => setShowSystemQuickAdd(false)}
          templateId={activeSheet.templateId}
          blocks={activeSheet.blocks}
          sourceSheetName={activeSheet.name}
          onShareToChat={
            onShareToChat
              ? async (attachment) => {
                  await onShareToChat(attachment);
                }
              : undefined
          }
          onApplyBlocks={(nextBlocks, feedbackMsg) => {
            patchSheet({ ...activeSheet, blocks: nextBlocks }, { forceHistory: true });
            onNotify(feedbackMsg);
          }}
        />
      )}

      {/* D&D 5e (2024) Class / Species / Background / Level-Up & Homebrew Studio Modal */}
      {activeSheet && detectedSystemId === 'dnd5e_2024' && (
        <DnD5eBuilderModal
          open={showDnD5eBuilder}
          onClose={() => setShowDnD5eBuilder(false)}
          blocks={activeSheet.blocks}
          ruleset={dnd5eRuleset}
          homebrewDocs={allDnD5eHomebrewDocs}
          canSaveCampaignHomebrew={isRealCampaignContext && Boolean(uploadContext.gmUid)}
          currentUserUid={currentUserUid || 'local_player'}
          isGM={isGM}
          onApplyBlocks={(nextBlocks, feedbackMsg) => {
            patchSheet({ ...activeSheet, blocks: nextBlocks }, { forceHistory: true });
            onNotify(feedbackMsg);
          }}
          onSaveHomebrew={handleSaveDnD5eHomebrew}
          onDeleteHomebrew={handleDeleteDnD5eHomebrew}
        />
      )}

      {/* Tormenta 20 (JdA) Race / Origin / Class / Deity / Level-Up & Homebrew Studio Modal */}
      {activeSheet && detectedSystemId === 'tormenta20_jda' && (
        <Tormenta20BuilderModal
          open={showT20Builder}
          onClose={() => setShowT20Builder(false)}
          blocks={activeSheet.blocks}
          ruleset={t20Ruleset}
          homebrewDocs={allT20HomebrewDocs}
          canSaveCampaignHomebrew={isRealCampaignContext && Boolean(uploadContext.gmUid)}
          currentUserUid={currentUserUid || 'local_player'}
          isGM={isGM}
          onApplyBlocks={(nextBlocks, feedbackMsg) => {
            patchSheet({ ...activeSheet, blocks: nextBlocks }, { forceHistory: true });
            onNotify(feedbackMsg);
          }}
          onSaveHomebrew={handleSaveT20Homebrew}
          onDeleteHomebrew={handleDeleteT20Homebrew}
        />
      )}

      {/* Chamado de Cthulhu 7ª Ed. Investigator / Development Phase & Homebrew Studio Modal */}
      {activeSheet && detectedSystemId === 'coc_7e_ptbr' && (
        <CoC7eBuilderModal
          open={showCoC7eBuilder}
          onClose={() => setShowCoC7eBuilder(false)}
          blocks={activeSheet.blocks}
          occupations={coc7eOccupations}
          homebrewDocs={allCoC7eHomebrewDocs}
          canSaveCampaignHomebrew={isRealCampaignContext && Boolean(uploadContext.gmUid)}
          currentUserUid={currentUserUid || 'local_player'}
          isGM={isGM}
          onApplyBlocks={(nextBlocks, feedbackMsg) => {
            patchSheet({ ...activeSheet, blocks: nextBlocks }, { forceHistory: true });
            onNotify(feedbackMsg);
          }}
          onSaveHomebrew={handleSaveCoC7eHomebrew}
          onDeleteHomebrew={handleDeleteCoC7eHomebrew}
        />
      )}

      {/* Cyberpunk RED Role / Rank 1-10 / Lifepath & Role Homebrew Studio Modal */}
      {activeSheet && detectedSystemId === 'cyberpunk_red' && (
        <CyberpunkRedBuilderModal
          open={showCpRedBuilder}
          onClose={() => setShowCpRedBuilder(false)}
          blocks={activeSheet.blocks}
          roles={cpRedRoles}
          homebrewDocs={allCpRedHomebrewDocs}
          canSaveCampaignHomebrew={isRealCampaignContext && Boolean(uploadContext.gmUid)}
          currentUserUid={currentUserUid || 'local_player'}
          isGM={isGM}
          onApplyBlocks={(nextBlocks, feedbackMsg) => {
            patchSheet({ ...activeSheet, blocks: nextBlocks }, { forceHistory: true });
            onNotify(feedbackMsg);
          }}
          onSaveHomebrew={handleSaveCpRedHomebrew}
          onDeleteHomebrew={handleDeleteCpRedHomebrew}
        />
      )}
    </div>
  );
}
