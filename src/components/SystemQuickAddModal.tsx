import React, { useEffect, useMemo, useState } from 'react';
import {
  Crosshair,
  Cpu,
  Package,
  Shield,
  Sparkles,
  Swords,
  X,
  Plus,
  BookOpen,
  SlidersHorizontal,
  Send,
} from 'lucide-react';
import type { ChatAttachment, SheetBlock } from '../types/vtt';
import {
  detectOfficialSystemId,
  OFFICIAL_SYSTEM_TEMPLATES,
  type OfficialSystemId,
} from '../lib/officialSystemTemplates';
import { recalculateDerivedBars } from '../lib/sheetIntelligence';
import {
  appendToSheetTextBlock,
  getShareSystemLabel,
  makeShareBlockId,
  normalizeShareKey,
  upsertSheetTableRow,
} from '../lib/sheetChatShare';

interface SystemQuickAddModalProps {
  open: boolean;
  onClose: () => void;
  templateId?: string;
  blocks: SheetBlock[];
  onApplyBlocks?: (nextBlocks: SheetBlock[], feedbackMessage: string) => void;
  mode?: 'sheet' | 'chat';
  allowSystemOverride?: boolean;
  defaultSystemId?: SystemMode;
  sourceSheetName?: string;
  onShareToChat?: (attachment: ChatAttachment) => void | Promise<void>;
}

export type SystemMode = OfficialSystemId | 'custom';

const normalizeKey = normalizeShareKey;
const makeBlockId = makeShareBlockId;
const upsertTableRow = upsertSheetTableRow;
const appendToTextBlock = appendToSheetTextBlock;

export function getQuickAddButtonLabel(systemId: SystemMode): string {
  switch (systemId) {
    case 'cyberpunk_red':
      return '+ Arma / Cyberware';
    case 'dnd5e_2024':
      return '+ Arma / Magia';
    case 'tormenta20_jda':
      return '+ Arma / Proteção';
    case 'coc_7e_ptbr':
    case 'coc_1920s_6e':
      return '+ Arma / Item';
    default:
      return '+ Arma / Item';
  }
}

export const SystemQuickAddModal: React.FC<SystemQuickAddModalProps> = ({
  open,
  onClose,
  templateId,
  blocks,
  onApplyBlocks,
  mode = 'sheet',
  allowSystemOverride = false,
  defaultSystemId,
  sourceSheetName,
  onShareToChat,
}) => {
  const theme = {
    bgCanvas: 'var(--bg-canvas)',
    bgSurface: 'var(--bg-surface)',
    bgSubtle: 'var(--bg-subtle)',
    textPrimary: 'var(--text-primary)',
    textMuted: 'var(--text-muted)',
    borderColor: 'var(--border-hairline)',
    accentColor: 'var(--accent-primary)',
  };
  const autoDetectedSystem: SystemMode = useMemo(
    () => defaultSystemId ?? detectOfficialSystemId(templateId, blocks),
    [defaultSystemId, templateId, blocks]
  );

  const [manualSystem, setManualSystem] = useState<SystemMode | null>(null);

  useEffect(() => {
    if (open) {
      setManualSystem(null);
    }
  }, [open]);

  const detectedSystem: SystemMode = allowSystemOverride
    ? manualSystem ?? autoDetectedSystem
    : autoDetectedSystem;

  const systemMeta = useMemo(
    () => OFFICIAL_SYSTEM_TEMPLATES.find((t) => t.id === detectedSystem),
    [detectedSystem]
  );

  const availableTabs = useMemo(() => {
    switch (detectedSystem) {
      case 'dnd5e_2024':
        return [
          { id: 'weapon', label: 'Arma', icon: Swords },
          { id: 'spell', label: 'Magia', icon: Sparkles },
          { id: 'gear', label: 'Equipamento', icon: Package },
        ];
      case 'tormenta20_jda':
        return [
          { id: 'weapon', label: 'Ataque', icon: Swords },
          { id: 'armor', label: 'Proteção', icon: Shield },
          { id: 'spell', label: 'Magia', icon: Sparkles },
          { id: 'gear', label: 'Item', icon: Package },
        ];
      case 'coc_7e_ptbr':
      case 'coc_1920s_6e':
        return [
          { id: 'firearm', label: 'Arma de Fogo', icon: Crosshair },
          { id: 'melee', label: 'Corpo a Corpo', icon: Swords },
          { id: 'gear', label: 'Item / Tomo', icon: BookOpen },
        ];
      case 'cyberpunk_red':
        return [
          { id: 'weapon', label: 'Arma', icon: Crosshair },
          { id: 'cyberware', label: 'Cyberware', icon: Cpu },
          { id: 'armor', label: 'Armadura (SP)', icon: Shield },
          { id: 'gear', label: 'Equipamento', icon: Package },
        ];
      default:
        return mode === 'chat'
          ? [
              { id: 'weapon', label: 'Arma / Ação', icon: Swords },
              { id: 'gear', label: 'Item', icon: Package },
            ]
          : [
              { id: 'weapon', label: 'Arma / Ação', icon: Swords },
              { id: 'variable', label: 'Variável', icon: SlidersHorizontal },
              { id: 'gear', label: 'Item', icon: Package },
            ];
    }
  }, [detectedSystem, mode]);

  const [activeTab, setActiveTab] = useState<string>(availableTabs[0]?.id || 'weapon');

  // Keep activeTab valid if system changes
  const resolvedTab = availableTabs.some((t) => t.id === activeTab)
    ? activeTab
    : availableTabs[0].id;

  // Sheet numeric attributes for custom system attribute picker
  const numericAttributes = useMemo(
    () =>
      blocks
        .filter((b) => b.type === 'attribute' && b.boxMode !== 'text')
        .map((b) => b.label)
        .filter(Boolean),
    [blocks]
  );

  // ---------------- D&D 5e State ----------------
  const [dndWName, setDndWName] = useState('Espada Longa');
  const [dndWAttr, setDndWAttr] = useState<'Força' | 'Destreza' | 'Inteligência' | 'Sabedoria' | 'Carisma'>('Força');
  const [dndWProf, setDndWProf] = useState(true);
  const [dndWDmg, setDndWDmg] = useState('1d8');
  const [dndWBonus, setDndWBonus] = useState(0);
  const [dndWNotes, setDndWNotes] = useState('Cortante · Versátil (1d10)');
  const [dndWAsCard, setDndWAsCard] = useState(false);

  const [dndSCircle, setDndSCircle] = useState('1º Círculo');
  const [dndSName, setDndSName] = useState('Mísseis Mágicos');
  const [dndSMode, setDndSMode] = useState<'attack' | 'save' | 'damage'>('damage');
  const [dndSDice, setDndSDice] = useState('3d4 + 3');
  const [dndSNotes, setDndSNotes] = useState('Dano de força · acerto garantido · 36m');

  const [dndGName, setDndGName] = useState('');
  const [dndGQty, setDndGQty] = useState('1');
  const [dndGWeight, setDndGWeight] = useState('1 kg');
  const [dndGNotes, setDndGNotes] = useState('');

  // ---------------- Tormenta 20 State ----------------
  const [t20WName, setT20WName] = useState('Espada Longa');
  const [t20WSkill, setT20WSkill] = useState<'Luta' | 'Pontaria'>('Luta');
  const [t20WDmg, setT20WDmg] = useState('1d8');
  const [t20WAttr, setT20WAttr] = useState<'Força' | 'Destreza' | 'Nenhum'>('Força');
  const [t20WCrit, setT20WCrit] = useState('19 / x2 · Corte');

  const [t20AName, setT20AName] = useState('Couro Batido');
  const [t20ADef, setT20ADef] = useState(3);
  const [t20APen, setT20APen] = useState(-1);
  const [t20ANotes, setT20ANotes] = useState('Armadura Leve');

  const [t20SCircle, setT20SCircle] = useState('1º');
  const [t20SName, setT20SName] = useState('Curar Ferimentos');
  const [t20SCost, setT20SCost] = useState('1 PM');
  const [t20SEffect, setT20SEffect] = useState('2d8 + 2 PV · Padrão · Toque');

  const [t20GName, setT20GName] = useState('');
  const [t20GSpaces, setT20GSpaces] = useState('1');
  const [t20GPrice, setT20GPrice] = useState('10');
  const [t20GNotes, setT20GNotes] = useState('');

  // ---------------- Call of Cthulhu 6e State ----------------
  const [cocFName, setCocFName] = useState('Revólver .38');
  const [cocFSkill, setCocFSkill] = useState('20');
  const [cocFDmg, setCocFDmg] = useState('1d10');
  const [cocFAmmo, setCocFAmmo] = useState('6/6');
  const [cocFRange, setCocFRange] = useState('15m · 2/rod.');

  const [cocMName, setCocMName] = useState('Faca Grande');
  const [cocMSkill, setCocMSkill] = useState('25');
  const [cocMDmg, setCocMDmg] = useState('1d6');
  const [cocMAddDb, setCocMAddDb] = useState(true);
  const [cocMNotes, setCocMNotes] = useState('Toque · 1/rod.');

  const [cocGTarget, setCocGTarget] = useState<'gear' | 'tomes'>('gear');
  const [cocGName, setCocGName] = useState('');
  const [cocGDesc, setCocGDesc] = useState('');

  // ---------------- Cyberpunk RED State ----------------
  const [cpWName, setCpWName] = useState('Pistola Pesada');
  const [cpWStat, setCpWStat] = useState<'REF' | 'DEX'>('REF');
  const [cpWSkillLvl, setCpWSkillLvl] = useState(4);
  const [cpWDmg, setCpWDmg] = useState('3d6');
  const [cpWMag, setCpWMag] = useState('8/8');
  const [cpWRof, setCpWRof] = useState('ROF 2 · Ocultável');

  const [cpCName, setCpCName] = useState('Olho Cibernético');
  const [cpCHl, setCpCHl] = useState(7);
  const [cpCCost, setCpCCost] = useState('100');
  const [cpCEffect, setCpCEffect] = useState('Base para 3 opcionais óticos');

  const [cpALoc, setCpALoc] = useState<'Cabeça' | 'Corpo'>('Corpo');
  const [cpAName, setCpAName] = useState('Armadura Leve (LAJ)');
  const [cpASp, setCpASp] = useState(11);
  const [cpAPen, setCpAPen] = useState('0');

  const [cpGName, setCpGName] = useState('');
  const [cpGQty, setCpGQty] = useState('1');
  const [cpGCost, setCpGCost] = useState('50');
  const [cpGNotes, setCpGNotes] = useState('');

  // ---------------- Custom System State ----------------
  const [custName, setCustName] = useState('');
  const [custDie, setCustDie] = useState('1d20');
  const [custAttr, setCustAttr] = useState('');
  const [custBonus, setCustBonus] = useState(0);
  const [custDmg, setCustDmg] = useState('1d8');
  const [custDmgLabel, setCustDmgLabel] = useState('Dano');
  const [custNotes, setCustNotes] = useState('');

  const [custVarName, setCustVarName] = useState('');
  const [custVarMode, setCustVarMode] = useState<'number' | 'text'>('number');
  const [custVarVal, setCustVarVal] = useState('0');
  const [custVarFormula, setCustVarFormula] = useState('');
  const [custVarCols, setCustVarCols] = useState<1 | 2 | 3 | 4>(3);

  const [custItemName, setCustItemName] = useState('');
  const [custItemNotes, setCustItemNotes] = useState('');

  if (!open) return null;

  // Live preview builders
  const dndAttackFormula = (() => {
    const parts = ['1d20', `{Mod. ${dndWAttr}}`];
    if (dndWProf) parts.push('{Bônus de Proficiência}');
    if (dndWBonus !== 0) parts.push(String(dndWBonus));
    return parts.join(' + ').replace(/\+ -/g, '- ');
  })();

  const dndDamageFormula = (() => {
    const parts = [dndWDmg.trim() || '1d6', `{Mod. ${dndWAttr}}`];
    if (dndWBonus !== 0) parts.push(String(dndWBonus));
    return parts.join(' + ').replace(/\+ -/g, '- ');
  })();

  const dndSpellRoll =
    dndSMode === 'attack'
      ? '1d20 + {Ataque Mágico}'
      : dndSMode === 'save'
      ? `CD {CD de Magia}${dndSDice.trim() ? ` · ${dndSDice.trim()}` : ''}`
      : dndSDice.trim() || '1d6';

  const t20AttackFormula = `1d20 + {${t20WSkill}}`;
  const t20DamageFormula =
    t20WAttr === 'Nenhum'
      ? t20WDmg.trim() || '1d6'
      : `${t20WDmg.trim() || '1d6'} + {${t20WAttr}}`;

  const cocMeleeDamage = cocMAddDb
    ? `${cocMDmg.trim() || '1d4'} + {Bônus de Dano}`
    : cocMDmg.trim() || '1d4';

  const cpAttackFormula =
    cpWSkillLvl > 0
      ? `1d10 + {${cpWStat}} + ${cpWSkillLvl}`
      : `1d10 + {${cpWStat}}`;

  const custAttackFormula = (() => {
    const parts = [custDie.trim() || '1d20'];
    if (custAttr) parts.push(`{${custAttr}}`);
    if (custBonus !== 0) parts.push(String(custBonus));
    return parts.join(' + ').replace(/\+ -/g, '- ');
  })();

  const buildCurrentChatAttachment = (): ChatAttachment | null => {
    const sysLabel = getShareSystemLabel(detectedSystem);

    if (detectedSystem === 'dnd5e_2024') {
      if (resolvedTab === 'weapon') {
        const name = dndWName.trim() || 'Nova Arma';
        const card: SheetBlock = {
          id: makeBlockId('dnd_wpn'),
          type: 'item',
          section: 'Combate',
          label: name,
          formula: dndAttackFormula,
          damageFormula: dndDamageFormula,
          damageLabel: 'Dano',
          text: dndWNotes.trim(),
        };
        return {
          kind: 'item',
          title: name,
          subtitle: dndWNotes.trim() || undefined,
          statsSummary: `Ataque: ${dndAttackFormula} · Dano: ${dndDamageFormula}`,
          systemId: 'dnd5e_2024',
          systemLabel: sysLabel,
          categoryLabel: 'Arma',
          sourceSheetName,
          itemBlock: card,
          tableInsert: dndWAsCard
            ? undefined
            : {
                tableLabel: 'Ataques & Armas',
                fallbackSection: 'Combate',
                headers: ['Arma', 'Ataque', 'Dano', 'Notas'],
                row: [name, dndAttackFormula, dndDamageFormula, dndWNotes.trim()],
              },
        };
      }
      if (resolvedTab === 'spell') {
        const name = dndSName.trim() || 'Nova Magia';
        const notesParts = [dndSNotes.trim()];
        if (dndSMode === 'attack' && dndSDice.trim()) {
          notesParts.unshift(`Dano ${dndSDice.trim()}`);
        }
        const notes = notesParts.filter(Boolean).join(' · ');
        return {
          kind: 'item',
          title: name,
          subtitle: notes || undefined,
          statsSummary: `${dndSCircle} · ${dndSpellRoll}`,
          systemId: 'dnd5e_2024',
          systemLabel: sysLabel,
          categoryLabel: 'Magia',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('dnd_spl'),
            type: 'item',
            section: 'Magias',
            label: name,
            formula: dndSMode === 'attack' ? '1d20 + {Ataque Mágico}' : dndSDice.trim() || undefined,
            damageFormula: dndSMode === 'attack' ? dndSDice.trim() || undefined : undefined,
            damageLabel: 'Dano',
            text: `${dndSCircle}${notes ? ` · ${notes}` : ''}`,
          },
          tableInsert: {
            tableLabel: 'Magias Preparadas',
            fallbackSection: 'Magias',
            headers: ['Círculo', 'Magia', 'Rolagem / Dano', 'Notas'],
            row: [dndSCircle, name, dndSpellRoll, notes],
          },
        };
      }
      const name = dndGName.trim() || 'Novo Item';
      return {
        kind: 'item',
        title: name,
        subtitle: dndGNotes.trim() || undefined,
        statsSummary: `Qtd: ${dndGQty.trim() || '1'}${dndGWeight.trim() ? ` · Peso: ${dndGWeight.trim()}` : ''}`,
        systemId: 'dnd5e_2024',
        systemLabel: sysLabel,
        categoryLabel: 'Equipamento',
        sourceSheetName,
        itemBlock: {
          id: makeBlockId('dnd_gear'),
          type: 'item',
          section: 'Inventário & História',
          label: name,
          text: [dndGQty.trim() ? `Qtd ${dndGQty.trim()}` : '', dndGWeight.trim(), dndGNotes.trim()]
            .filter(Boolean)
            .join(' · '),
        },
        tableInsert: {
          tableLabel: 'Equipamento',
          fallbackSection: 'Inventário & História',
          headers: ['Item', 'Qtd', 'Peso', 'Notas'],
          row: [name, dndGQty.trim() || '1', dndGWeight.trim(), dndGNotes.trim()],
        },
      };
    }

    if (detectedSystem === 'tormenta20_jda') {
      if (resolvedTab === 'weapon') {
        const name = t20WName.trim() || 'Novo Ataque';
        const crit = t20WCrit.trim() || '20 / x2';
        return {
          kind: 'item',
          title: name,
          subtitle: crit,
          statsSummary: `Teste: ${t20AttackFormula} · Dano: ${t20DamageFormula}`,
          systemId: 'tormenta20_jda',
          systemLabel: sysLabel,
          categoryLabel: 'Ataque',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('t20_wpn'),
            type: 'item',
            section: 'Combate',
            label: name,
            formula: t20AttackFormula,
            damageFormula: t20DamageFormula,
            damageLabel: 'Dano',
            text: crit,
          },
          tableInsert: {
            tableLabel: 'Ataques',
            fallbackSection: 'Combate',
            headers: ['Ataque', 'Teste', 'Dano', 'Crítico / Tipo'],
            row: [name, t20AttackFormula, t20DamageFormula, crit],
          },
        };
      }
      if (resolvedTab === 'armor') {
        const name = t20AName.trim() || 'Proteção';
        return {
          kind: 'item',
          title: name,
          subtitle: t20ANotes.trim() || undefined,
          statsSummary: `Defesa +${t20ADef} · Penalidade ${t20APen}`,
          systemId: 'tormenta20_jda',
          systemLabel: sysLabel,
          categoryLabel: 'Proteção',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('t20_arm'),
            type: 'item',
            section: 'Combate',
            label: name,
            text: `Defesa +${t20ADef} · Penalidade ${t20APen}${t20ANotes.trim() ? ` · ${t20ANotes.trim()}` : ''}`,
          },
          tableInsert: {
            tableLabel: 'Proteções',
            fallbackSection: 'Combate',
            headers: ['Armadura / Escudo', 'Defesa', 'Penalidade', 'Notas'],
            row: [name, String(t20ADef), String(t20APen), t20ANotes.trim()],
            placeholderFirstCol: 'Sem armadura',
          },
        };
      }
      if (resolvedTab === 'spell') {
        const name = t20SName.trim() || 'Nova Magia';
        const cost = t20SCost.trim() || '1 PM';
        return {
          kind: 'item',
          title: name,
          subtitle: t20SEffect.trim() || undefined,
          statsSummary: `${t20SCircle} Círculo · ${cost}`,
          systemId: 'tormenta20_jda',
          systemLabel: sysLabel,
          categoryLabel: 'Magia',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('t20_spl'),
            type: 'item',
            section: 'Magias',
            label: name,
            text: `${t20SCircle} Círculo · ${cost}${t20SEffect.trim() ? ` · ${t20SEffect.trim()}` : ''}`,
          },
          tableInsert: {
            tableLabel: 'Magias',
            fallbackSection: 'Magias',
            headers: ['Círculo', 'Magia', 'Custo PM', 'Efeito / Execução'],
            row: [t20SCircle, name, cost, t20SEffect.trim()],
          },
        };
      }
      const name = t20GName.trim() || 'Novo Item';
      return {
        kind: 'item',
        title: name,
        subtitle: t20GNotes.trim() || undefined,
        statsSummary: `Espaços: ${t20GSpaces.trim() || '1'} · T$ ${t20GPrice.trim() || '0'}`,
        systemId: 'tormenta20_jda',
        systemLabel: sysLabel,
        categoryLabel: 'Item',
        sourceSheetName,
        itemBlock: {
          id: makeBlockId('t20_gear'),
          type: 'item',
          section: 'Inventário & História',
          label: name,
          text: `Espaços ${t20GSpaces.trim() || '1'} · T$ ${t20GPrice.trim() || '0'}${t20GNotes.trim() ? ` · ${t20GNotes.trim()}` : ''}`,
        },
        tableInsert: {
          tableLabel: 'Itens & Equipamento',
          fallbackSection: 'Inventário & História',
          headers: ['Item', 'Espaços', 'Preço (T$)', 'Notas'],
          row: [name, t20GSpaces.trim() || '1', t20GPrice.trim() || '0', t20GNotes.trim()],
        },
      };
    }

    if (detectedSystem === 'coc_1920s_6e' || detectedSystem === 'coc_7e_ptbr') {
      const is7e = detectedSystem === 'coc_7e_ptbr';
      const combatSec = is7e ? 'Combate & Equipamentos' : 'Combate';
      if (resolvedTab === 'firearm') {
        const name = cocFName.trim() || 'Arma de Fogo';
        const ammoClean = cocFAmmo.trim();
        const ammoCol = ammoClean
          ? cocFRange.trim()
            ? `${ammoClean} · ${cocFRange.trim()}`
            : ammoClean
          : cocFRange.trim();
        const skillPct = cocFSkill.trim() || '20';
        const dmg = cocFDmg.trim() || '1d10';
        return {
          kind: 'item',
          title: name,
          subtitle: ammoCol || undefined,
          statsSummary: `1d100 <= ${skillPct}% · Dano: ${dmg}`,
          systemId: detectedSystem,
          systemLabel: sysLabel,
          categoryLabel: 'Arma de Fogo',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('coc_gun'),
            type: 'item',
            section: combatSec,
            label: name,
            formula: `1d100 <= ${skillPct}`,
            damageFormula: dmg,
            damageLabel: 'Dano',
            text: ammoCol,
          },
          tableInsert: {
            tableLabel: is7e ? 'Armas & Combate' : 'Armas de Fogo',
            fallbackSection: combatSec,
            headers: is7e
              ? ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Mun.']
              : ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Munição / Alcance'],
            row: [name, skillPct, '1d100 <= {Perícia %}', dmg, ammoCol],
          },
        };
      }
      if (resolvedTab === 'melee') {
        const name = cocMName.trim() || 'Arma Corpo a Corpo';
        const skillPct = cocMSkill.trim() || '25';
        const notes = cocMNotes.trim() || 'Toque · 1/rod.';
        const dmgFormula = is7e
          ? cocMeleeDamage.replace(/\{Bônus de Dano\}/g, '{Dano Extra (DX)}')
          : cocMeleeDamage;
        return {
          kind: 'item',
          title: name,
          subtitle: notes,
          statsSummary: `1d100 <= ${skillPct}% · Dano: ${dmgFormula}`,
          systemId: detectedSystem,
          systemLabel: sysLabel,
          categoryLabel: 'Corpo a Corpo',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('coc_mel'),
            type: 'item',
            section: combatSec,
            label: name,
            formula: `1d100 <= ${skillPct}`,
            damageFormula: dmgFormula,
            damageLabel: 'Dano',
            text: notes,
          },
          tableInsert: {
            tableLabel: is7e ? 'Armas & Combate' : 'Armas Corpo a Corpo',
            fallbackSection: combatSec,
            headers: is7e
              ? ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Mun.']
              : ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Atq'],
            row: [name, skillPct, '1d100 <= {Perícia %}', dmgFormula, notes],
          },
        };
      }
      const name = cocGName.trim() || 'Item';
      const line = cocGDesc.trim() ? `${name} — ${cocGDesc.trim()}` : name;
      const targetLabel = is7e
        ? cocGTarget === 'tomes'
          ? 'Antecedentes & Mitologia'
          : 'Equipamento & Posses'
        : cocGTarget === 'tomes'
          ? 'Tomos do Mythos, Artefatos & Magias'
          : 'Equipamento & Posses';
      const gearSec = is7e ? 'Combate & Equipamentos' : 'Finanças & Mythos';
      return {
        kind: 'item',
        title: name,
        subtitle: cocGDesc.trim() || undefined,
        statsSummary: targetLabel,
        systemId: detectedSystem,
        systemLabel: sysLabel,
        categoryLabel: cocGTarget === 'tomes' ? 'Tomo / Artefato' : 'Equipamento',
        sourceSheetName,
        itemBlock: {
          id: makeBlockId('coc_gear'),
          type: 'item',
          section: gearSec,
          label: name,
          text: cocGDesc.trim(),
        },
        textAppend: {
          blockLabel: targetLabel,
          fallbackSection: gearSec,
          line,
        },
      };
    }

    if (detectedSystem === 'cyberpunk_red') {
      if (resolvedTab === 'weapon') {
        const name = cpWName.trim() || 'Nova Arma';
        const dmg = cpWDmg.trim() || '3d6';
        const mag = cpWMag.trim() || '—';
        return {
          kind: 'item',
          title: name,
          subtitle: cpWRof.trim() || undefined,
          statsSummary: `Ataque: ${cpAttackFormula} · Dano: ${dmg} · Mun: ${mag}`,
          systemId: 'cyberpunk_red',
          systemLabel: sysLabel,
          categoryLabel: 'Arma',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('cp_wpn'),
            type: 'item',
            section: 'Combate & Cyberware',
            label: name,
            formula: cpAttackFormula,
            damageFormula: dmg,
            damageLabel: 'Dano',
            text: [`Munição: ${mag}`, cpWRof.trim()].filter(Boolean).join(' · '),
          },
          tableInsert: {
            tableLabel: 'Armas',
            fallbackSection: 'Combate & Cyberware',
            headers: ['Arma', 'Ataque', 'Dano', 'Munição / ROF', 'Notas'],
            row: [name, cpAttackFormula, dmg, mag, cpWRof.trim()],
          },
        };
      }
      if (resolvedTab === 'cyberware') {
        const name = cpCName.trim() || 'Implante';
        const cost = cpCCost.trim() || '100';
        return {
          kind: 'item',
          title: name,
          subtitle: cpCEffect.trim() || undefined,
          statsSummary: `Perda HL: -${cpCHl} · ${cost} eb`,
          systemId: 'cyberpunk_red',
          systemLabel: sysLabel,
          categoryLabel: 'Cyberware',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('cp_cyb'),
            type: 'item',
            section: 'Combate & Cyberware',
            label: name,
            text: `Perda HL: ${cpCHl} · Custo: ${cost} eb${cpCEffect.trim() ? ` · ${cpCEffect.trim()}` : ''}`,
          },
          tableInsert: {
            tableLabel: 'Cyberware',
            fallbackSection: 'Combate & Cyberware',
            headers: ['Implante', 'Perda HL', 'Custo (eb)', 'Efeito'],
            row: [name, String(cpCHl), cost, cpCEffect.trim()],
          },
        };
      }
      if (resolvedTab === 'armor') {
        const name = cpAName.trim() || 'Armadura';
        const spStr = `${cpASp}/${cpASp}`;
        const pen = cpAPen.trim() || '0';
        return {
          kind: 'item',
          title: name,
          subtitle: `${cpALoc} · Penalidade ${pen}`,
          statsSummary: `SP ${spStr} (${cpALoc})`,
          systemId: 'cyberpunk_red',
          systemLabel: sysLabel,
          categoryLabel: 'Armadura (SP)',
          sourceSheetName,
          itemBlock: {
            id: makeBlockId('cp_arm'),
            type: 'item',
            section: 'Combate & Cyberware',
            label: `${name} (${cpALoc})`,
            text: `SP ${spStr} · Penalidade ${pen}`,
          },
          tableInsert: {
            tableLabel: 'Armaduras (SP)',
            fallbackSection: 'Combate & Cyberware',
            headers: ['Local', 'Armadura', 'SP Atual/Máx', 'Penalidade'],
            row: [cpALoc, name, spStr, pen],
          },
        };
      }
      const name = cpGName.trim() || 'Equipamento';
      const qty = cpGQty.trim() || '1';
      const cost = cpGCost.trim() || '0';
      return {
        kind: 'item',
        title: name,
        subtitle: cpGNotes.trim() || undefined,
        statsSummary: `Qtd: ${qty} · ${cost} eb`,
        systemId: 'cyberpunk_red',
        systemLabel: sysLabel,
        categoryLabel: 'Equipamento',
        sourceSheetName,
        itemBlock: {
          id: makeBlockId('cp_gear'),
          type: 'item',
          section: 'Equipamento & Lifepath',
          label: name,
          text: `Qtd ${qty} · ${cost} eb${cpGNotes.trim() ? ` · ${cpGNotes.trim()}` : ''}`,
        },
        tableInsert: {
          tableLabel: 'Equipamento & Moda',
          fallbackSection: 'Equipamento & Lifepath',
          headers: ['Item', 'Qtd', 'Custo (eb)', 'Notas'],
          row: [name, qty, cost, cpGNotes.trim()],
        },
      };
    }

    // Custom System
    if (resolvedTab === 'weapon') {
      const name = custName.trim() || 'Nova Arma / Ação';
      const block: SheetBlock = {
        id: makeBlockId('item'),
        type: 'item',
        section: 'Combate',
        label: name,
        formula: custAttackFormula,
        damageFormula: custDmg.trim() || undefined,
        damageLabel: custDmgLabel.trim() || 'Dano',
        text: custNotes.trim(),
      };
      return {
        kind: 'item',
        title: name,
        subtitle: custNotes.trim() || undefined,
        statsSummary: [
          `Rolagem: ${custAttackFormula}`,
          custDmg.trim() ? `${custDmgLabel.trim() || 'Dano'}: ${custDmg.trim()}` : '',
        ]
          .filter(Boolean)
          .join(' · '),
        systemId: 'custom',
        systemLabel: 'Sistema Livre',
        categoryLabel: 'Arma / Ação',
        sourceSheetName,
        itemBlock: block,
      };
    }

    if (resolvedTab === 'variable') {
      return null;
    }

    const name = custItemName.trim() || 'Novo Item';
    return {
      kind: 'item',
      title: name,
      subtitle: custItemNotes.trim() || undefined,
      systemId: 'custom',
      systemLabel: 'Sistema Livre',
      categoryLabel: 'Item',
      sourceSheetName,
      itemBlock: {
        id: makeBlockId('gear'),
        type: 'item',
        section: 'Inventário',
        label: name,
        text: custItemNotes.trim(),
      },
    };
  };

  const handleSendToChat = () => {
    if (!onShareToChat) return;
    const attachment = buildCurrentChatAttachment();
    if (!attachment) return;
    void onShareToChat(attachment);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === 'chat') {
      handleSendToChat();
      return;
    }

    if (!onApplyBlocks) {
      onClose();
      return;
    }

    if (detectedSystem === 'dnd5e_2024') {
      if (resolvedTab === 'weapon') {
        const name = dndWName.trim() || 'Nova Arma';
        if (dndWAsCard) {
          const card: SheetBlock = {
            id: makeBlockId('dnd_wpn'),
            type: 'item',
            section: 'Combate',
            label: name,
            formula: dndAttackFormula,
            damageFormula: dndDamageFormula,
            damageLabel: 'Dano',
            text: dndWNotes.trim(),
          };
          onApplyBlocks(recalculateDerivedBars([...blocks, card]), `Arma "${name}" adicionada.`);
        } else {
          const next = upsertTableRow(
            blocks,
            'Ataques & Armas',
            'Combate',
            ['Arma', 'Ataque', 'Dano', 'Notas'],
            [name, dndAttackFormula, dndDamageFormula, dndWNotes.trim()]
          );
          onApplyBlocks(next, `"${name}" adicionada em Ataques & Armas.`);
        }
        onClose();
        return;
      }

      if (resolvedTab === 'spell') {
        const name = dndSName.trim() || 'Nova Magia';
        const notesParts = [dndSNotes.trim()];
        if (dndSMode === 'attack' && dndSDice.trim()) {
          notesParts.unshift(`Dano ${dndSDice.trim()}`);
        }
        const next = upsertTableRow(
          blocks,
          'Magias Preparadas',
          'Magias',
          ['Círculo', 'Magia', 'Rolagem / Dano', 'Notas'],
          [dndSCircle, name, dndSpellRoll, notesParts.filter(Boolean).join(' · ')]
        );
        onApplyBlocks(next, `Magia "${name}" adicionada.`);
        onClose();
        return;
      }

      const name = dndGName.trim() || 'Novo Item';
      const next = upsertTableRow(
        blocks,
        'Equipamento',
        'Inventário & História',
        ['Item', 'Qtd', 'Peso', 'Notas'],
        [name, dndGQty.trim() || '1', dndGWeight.trim(), dndGNotes.trim()]
      );
      onApplyBlocks(next, `Item "${name}" adicionado ao Equipamento.`);
      onClose();
      return;
    }

    if (detectedSystem === 'tormenta20_jda') {
      if (resolvedTab === 'weapon') {
        const name = t20WName.trim() || 'Novo Ataque';
        const next = upsertTableRow(
          blocks,
          'Ataques',
          'Combate',
          ['Ataque', 'Teste', 'Dano', 'Crítico / Tipo'],
          [name, t20AttackFormula, t20DamageFormula, t20WCrit.trim() || '20 / x2']
        );
        onApplyBlocks(next, `Ataque "${name}" adicionado.`);
        onClose();
        return;
      }

      if (resolvedTab === 'armor') {
        const name = t20AName.trim() || 'Proteção';
        const next = upsertTableRow(
          blocks,
          'Proteções',
          'Combate',
          ['Armadura / Escudo', 'Defesa', 'Penalidade', 'Notas'],
          [name, String(t20ADef), String(t20APen), t20ANotes.trim()],
          (row) => normalizeKey(row[0] || '') === 'sem armadura'
        );
        onApplyBlocks(next, `"${name}" equipada — Defesa e penalidade atualizadas.`);
        onClose();
        return;
      }

      if (resolvedTab === 'spell') {
        const name = t20SName.trim() || 'Nova Magia';
        const next = upsertTableRow(
          blocks,
          'Magias',
          'Magias',
          ['Círculo', 'Magia', 'Custo PM', 'Efeito / Execução'],
          [t20SCircle, name, t20SCost.trim() || '1 PM', t20SEffect.trim()],
          (row) => !(row[1] || '').trim()
        );
        onApplyBlocks(next, `Magia "${name}" adicionada.`);
        onClose();
        return;
      }

      const name = t20GName.trim() || 'Novo Item';
      const next = upsertTableRow(
        blocks,
        'Itens & Equipamento',
        'Inventário & História',
        ['Item', 'Espaços', 'Preço (T$)', 'Notas'],
        [name, t20GSpaces.trim() || '1', t20GPrice.trim() || '0', t20GNotes.trim()]
      );
      onApplyBlocks(next, `Item "${name}" adicionado ao inventário.`);
      onClose();
      return;
    }

    if (detectedSystem === 'coc_1920s_6e' || detectedSystem === 'coc_7e_ptbr') {
      const is7e = detectedSystem === 'coc_7e_ptbr';
      const combatSec = is7e ? 'Combate & Equipamentos' : 'Combate';
      if (resolvedTab === 'firearm') {
        const name = cocFName.trim() || 'Arma de Fogo';
        const ammoClean = cocFAmmo.trim();
        const ammoCol = ammoClean
          ? cocFRange.trim()
            ? `${ammoClean} · ${cocFRange.trim()}`
            : ammoClean
          : cocFRange.trim();
        const next = upsertTableRow(
          blocks,
          is7e ? 'Armas & Combate' : 'Armas de Fogo',
          combatSec,
          is7e
            ? ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Mun.']
            : ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Munição / Alcance'],
          [name, cocFSkill.trim() || '20', '1d100 <= {Perícia %}', cocFDmg.trim() || '1d10', ammoCol]
        );
        onApplyBlocks(next, `Arma "${name}" adicionada em ${is7e ? 'Armas & Combate' : 'Armas de Fogo'}.`);
        onClose();
        return;
      }

      if (resolvedTab === 'melee') {
        const name = cocMName.trim() || 'Arma Corpo a Corpo';
        const dmgFormula = is7e
          ? cocMeleeDamage.replace(/\{Bônus de Dano\}/g, '{Dano Extra (DX)}')
          : cocMeleeDamage;
        const next = upsertTableRow(
          blocks,
          is7e ? 'Armas & Combate' : 'Armas Corpo a Corpo',
          combatSec,
          is7e
            ? ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Mun.']
            : ['Arma', 'Perícia %', 'Ataque', 'Dano', 'Alcance / Atq'],
          [name, cocMSkill.trim() || '25', '1d100 <= {Perícia %}', dmgFormula, cocMNotes.trim() || 'Toque · 1/rod.']
        );
        onApplyBlocks(next, `Arma "${name}" adicionada em ${is7e ? 'Armas & Combate' : 'Corpo a Corpo'}.`);
        onClose();
        return;
      }

      const name = cocGName.trim() || 'Item';
      const line = cocGDesc.trim() ? `${name} — ${cocGDesc.trim()}` : name;
      const targetLabel = is7e
        ? cocGTarget === 'tomes'
          ? 'Antecedentes & Mitologia'
          : 'Equipamento & Posses'
        : cocGTarget === 'tomes'
          ? 'Tomos do Mythos, Artefatos & Magias'
          : 'Equipamento & Posses';
      const next = appendToTextBlock(blocks, targetLabel, is7e ? 'Combate & Equipamentos' : 'Finanças & Mythos', line);
      onApplyBlocks(next, `"${name}" anotado em ${targetLabel}.`);
      onClose();
      return;
    }

    if (detectedSystem === 'cyberpunk_red') {
      if (resolvedTab === 'weapon') {
        const name = cpWName.trim() || 'Nova Arma';
        const next = upsertTableRow(
          blocks,
          'Armas',
          'Combate & Cyberware',
          ['Arma', 'Ataque', 'Dano', 'Munição / ROF', 'Notas'],
          [name, cpAttackFormula, cpWDmg.trim() || '3d6', cpWMag.trim() || '—', cpWRof.trim()]
        );
        onApplyBlocks(next, `Arma "${name}" adicionada em Armas.`);
        onClose();
        return;
      }

      if (resolvedTab === 'cyberware') {
        const name = cpCName.trim() || 'Implante';
        const next = upsertTableRow(
          blocks,
          'Cyberware',
          'Combate & Cyberware',
          ['Implante', 'Perda HL', 'Custo (eb)', 'Efeito'],
          [name, String(cpCHl), cpCCost.trim() || '100', cpCEffect.trim()]
        );
        onApplyBlocks(next, `Implante "${name}" instalado — Humanidade recalculada.`);
        onClose();
        return;
      }

      if (resolvedTab === 'armor') {
        const name = cpAName.trim() || 'Armadura';
        const spStr = `${cpASp}/${cpASp}`;
        const next = upsertTableRow(
          blocks,
          'Armaduras (SP)',
          'Combate & Cyberware',
          ['Local', 'Armadura', 'SP Atual/Máx', 'Penalidade'],
          [cpALoc, name, spStr, cpAPen.trim() || '0']
        );
        onApplyBlocks(next, `Armadura "${name}" (${cpALoc}) adicionada.`);
        onClose();
        return;
      }

      const name = cpGName.trim() || 'Equipamento';
      const next = upsertTableRow(
        blocks,
        'Equipamento & Moda',
        'Equipamento & Lifepath',
        ['Item', 'Qtd', 'Custo (eb)', 'Notas'],
        [name, cpGQty.trim() || '1', cpGCost.trim() || '0', cpGNotes.trim()]
      );
      onApplyBlocks(next, `"${name}" adicionado em Equipamento & Moda.`);
      onClose();
      return;
    }

    // Custom System
    if (resolvedTab === 'weapon') {
      const name = custName.trim() || 'Nova Arma / Ação';
      const block: SheetBlock = {
        id: makeBlockId('item'),
        type: 'item',
        section: 'Combate',
        label: name,
        formula: custAttackFormula,
        damageFormula: custDmg.trim() || undefined,
        damageLabel: custDmgLabel.trim() || 'Dano',
        text: custNotes.trim(),
      };
      onApplyBlocks(recalculateDerivedBars([...blocks, block]), `"${name}" adicionada em Combate.`);
      onClose();
      return;
    }

    if (resolvedTab === 'variable') {
      const name = custVarName.trim() || 'Nova Variável';
      const block: SheetBlock = {
        id: makeBlockId('var'),
        type: 'attribute',
        section: 'Atributos',
        label: name,
        boxOnly: true,
        boxMode: custVarMode,
        boxCols: custVarCols,
        value: custVarMode === 'number' ? Number(custVarVal) || 0 : undefined,
        text: custVarMode === 'text' ? custVarVal : undefined,
        valueFormula: custVarFormula.trim() || undefined,
        formula: custVarMode === 'number' ? `1d20 + {${name}}` : undefined,
      };
      onApplyBlocks(recalculateDerivedBars([...blocks, block]), `Variável "${name}" criada.`);
      onClose();
      return;
    }

    const name = custItemName.trim() || 'Novo Item';
    const block: SheetBlock = {
      id: makeBlockId('gear'),
      type: 'item',
      section: 'Inventário',
      label: name,
      text: custItemNotes.trim(),
    };
    onApplyBlocks([...blocks, block], `Item "${name}" adicionado ao Inventário.`);
    onClose();
  };

  const inputStyle: React.CSSProperties = {
    backgroundColor: theme.bgCanvas,
    color: theme.textPrimary,
    borderColor: theme.borderColor,
  };

  const renderPresetBar = (
    presets: Array<{ label: string; onSelect: () => void }>
  ) => (
    <div className="mb-5">
      <div
        className="text-[10px] uppercase tracking-[0.14em] font-semibold mb-2"
        style={{ color: theme.textMuted }}
      >
        Modelos prontos (1 clique)
      </div>
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={p.onSelect}
            className="px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer hover:opacity-100"
            style={{
              backgroundColor: theme.bgSubtle,
              color: theme.textPrimary,
              border: `1px solid ${theme.borderColor}`,
            }}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );

  const renderFormulaPreview = (items: Array<{ label: string; value: string }>) => (
    <div
      className="mt-5 p-3.5 rounded-lg flex flex-wrap items-center gap-x-6 gap-y-2 vtt-canvas"
      style={{
        border: `1px solid color-mix(in srgb, ${theme.accentColor} 35%, transparent)`,
      }}
    >
      {items.map((it) => (
        <div key={it.label} className="min-w-0">
          <div
            className="text-[10px] uppercase tracking-[0.12em] font-semibold"
            style={{ color: theme.textMuted }}
          >
            {it.label}
          </div>
          <div
            className="text-xs font-mono font-semibold mt-0.5 break-all"
            style={{ color: theme.accentColor }}
          >
            {it.value}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        style={{
          backgroundColor: theme.bgSurface,
          color: theme.textPrimary,
          border: `1px solid ${theme.borderColor}`,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimalist Header */}
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            {allowSystemOverride ? (
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="text-[10px] uppercase tracking-[0.16em] font-semibold"
                  style={{ color: systemMeta?.accentColor || theme.accentColor }}
                >
                  Sistema
                </span>
                <select
                  value={detectedSystem}
                  onChange={(e) => setManualSystem(e.target.value as SystemMode)}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold border outline-none"
                  style={inputStyle}
                  aria-label="Selecionar sistema de RPG"
                >
                  {OFFICIAL_SYSTEM_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.shortName}
                    </option>
                  ))}
                  <option value="custom">Sistema Livre</option>
                </select>
              </div>
            ) : (
              <div
                className="text-[10px] uppercase tracking-[0.16em] font-semibold"
                style={{ color: systemMeta?.accentColor || theme.accentColor }}
              >
                {systemMeta ? systemMeta.shortName : 'Sistema Personalizado'}
              </div>
            )}
            <h3 className="text-lg font-bold tracking-tight mt-1">
              {mode === 'chat' ? 'Criar para Enviar no Chat' : 'Adicionar à Ficha'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-65 hover:opacity-100 cursor-pointer shrink-0"
            style={{ color: theme.textPrimary }}
            title="Fechar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Underlined Category Tabs */}
        <div
          className="px-6 flex items-center gap-5 overflow-x-auto border-b vtt-border"
        >
          {availableTabs.map((tab) => {
            const Icon = tab.icon;
            const active = resolvedTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex items-center gap-1.5 pb-3 pt-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer relative"
                style={{
                  color: active ? theme.accentColor : theme.textMuted,
                  borderBottom: active
                    ? `2px solid ${theme.accentColor}`
                    : '2px solid transparent',
                  marginBottom: '-1px',
                }}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto flex-1">
          {/* ==================== D&D 5e 2024 ==================== */}
          {detectedSystem === 'dnd5e_2024' && resolvedTab === 'weapon' && (
            <>
              {renderPresetBar([
                {
                  label: 'Espada Longa',
                  onSelect: () => {
                    setDndWName('Espada Longa');
                    setDndWAttr('Força');
                    setDndWProf(true);
                    setDndWDmg('1d8');
                    setDndWBonus(0);
                    setDndWNotes('Cortante · Versátil (1d10)');
                  },
                },
                {
                  label: 'Arco Longo',
                  onSelect: () => {
                    setDndWName('Arco Longo');
                    setDndWAttr('Destreza');
                    setDndWProf(true);
                    setDndWDmg('1d8');
                    setDndWBonus(0);
                    setDndWNotes('Perfurante · 45/180m · Pesada');
                  },
                },
                {
                  label: 'Adaga',
                  onSelect: () => {
                    setDndWName('Adaga');
                    setDndWAttr('Destreza');
                    setDndWProf(true);
                    setDndWDmg('1d4');
                    setDndWBonus(0);
                    setDndWNotes('Perfurante · Acuidade · Leve · Arremesso');
                  },
                },
                {
                  label: 'Machado Grande',
                  onSelect: () => {
                    setDndWName('Machado Grande');
                    setDndWAttr('Força');
                    setDndWProf(true);
                    setDndWDmg('1d12');
                    setDndWBonus(0);
                    setDndWNotes('Cortante · Pesada · Duas Mãos');
                  },
                },
                {
                  label: 'Rapieira',
                  onSelect: () => {
                    setDndWName('Rapieira');
                    setDndWAttr('Destreza');
                    setDndWProf(true);
                    setDndWDmg('1d8');
                    setDndWBonus(0);
                    setDndWNotes('Perfurante · Acuidade');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nome da Arma
                  </span>
                  <input
                    type="text"
                    value={dndWName}
                    onChange={(e) => setDndWName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Atributo
                  </span>
                  <select
                    value={dndWAttr}
                    onChange={(e) => setDndWAttr(e.target.value as typeof dndWAttr)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="Força">Força</option>
                    <option value="Destreza">Destreza</option>
                    <option value="Inteligência">Inteligência</option>
                    <option value="Sabedoria">Sabedoria</option>
                    <option value="Carisma">Carisma</option>
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                      Dado de Dano
                    </span>
                    <input
                      type="text"
                      value={dndWDmg}
                      onChange={(e) => setDndWDmg(e.target.value)}
                      placeholder="1d8"
                      className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                      style={inputStyle}
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                      Bônus Mágico
                    </span>
                    <input
                      type="number"
                      value={dndWBonus}
                      onChange={(e) => setDndWBonus(Number(e.target.value) || 0)}
                      className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                      style={inputStyle}
                    />
                  </label>
                </div>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Propriedades / Tipo de Dano
                  </span>
                  <input
                    type="text"
                    value={dndWNotes}
                    onChange={(e) => setDndWNotes(e.target.value)}
                    placeholder="Cortante · Versátil"
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-5">
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dndWProf}
                    onChange={(e) => setDndWProf(e.target.checked)}
                    style={{ accentColor: theme.accentColor }}
                  />
                  <span>Somar Proficiência</span>
                </label>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={dndWAsCard}
                    onChange={(e) => setDndWAsCard(e.target.checked)}
                    style={{ accentColor: theme.accentColor }}
                  />
                  <span>Criar como cartão solto (em vez de linha na tabela)</span>
                </label>
              </div>

              {renderFormulaPreview([
                { label: 'Rolagem de Ataque', value: dndAttackFormula },
                { label: 'Rolagem de Dano', value: dndDamageFormula },
              ])}
            </>
          )}

          {detectedSystem === 'dnd5e_2024' && resolvedTab === 'spell' && (
            <>
              {renderPresetBar([
                {
                  label: 'Raio de Fogo',
                  onSelect: () => {
                    setDndSCircle('Truque');
                    setDndSName('Raio de Fogo');
                    setDndSMode('attack');
                    setDndSDice('1d10');
                    setDndSNotes('Fogo · 36m');
                  },
                },
                {
                  label: 'Mísseis Mágicos',
                  onSelect: () => {
                    setDndSCircle('1º Círculo');
                    setDndSName('Mísseis Mágicos');
                    setDndSMode('damage');
                    setDndSDice('3d4 + 3');
                    setDndSNotes('Força · acerto automático · 36m');
                  },
                },
                {
                  label: 'Curar Ferimentos',
                  onSelect: () => {
                    setDndSCircle('1º Círculo');
                    setDndSName('Curar Ferimentos');
                    setDndSMode('damage');
                    setDndSDice('2d8 + {Mod. de Conjuração}');
                    setDndSNotes('Cura · Toque');
                  },
                },
                {
                  label: 'Bola de Fogo',
                  onSelect: () => {
                    setDndSCircle('3º Círculo');
                    setDndSName('Bola de Fogo');
                    setDndSMode('save');
                    setDndSDice('8d6');
                    setDndSNotes('Salvaguarda DES · 45m · raio 6m');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Círculo
                  </span>
                  <select
                    value={dndSCircle}
                    onChange={(e) => setDndSCircle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="Truque">Truque</option>
                    {['1º', '2º', '3º', '4º', '5º', '6º', '7º', '8º', '9º'].map((c) => (
                      <option key={c} value={`${c} Círculo`}>
                        {c} Círculo
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Tipo de Efeito
                  </span>
                  <select
                    value={dndSMode}
                    onChange={(e) => setDndSMode(e.target.value as typeof dndSMode)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="attack">Ataque Mágico (d20)</option>
                    <option value="save">Salvaguarda (CD)</option>
                    <option value="damage">Rolagem Direta / Cura</option>
                  </select>
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nome da Magia
                  </span>
                  <input
                    type="text"
                    value={dndSName}
                    onChange={(e) => setDndSName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Dados (Dano / Cura)
                  </span>
                  <input
                    type="text"
                    value={dndSDice}
                    onChange={(e) => setDndSDice(e.target.value)}
                    placeholder="8d6"
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Alcance / Notas
                  </span>
                  <input
                    type="text"
                    value={dndSNotes}
                    onChange={(e) => setDndSNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              {renderFormulaPreview([{ label: 'Rolagem na Tabela', value: dndSpellRoll }])}
            </>
          )}

          {detectedSystem === 'dnd5e_2024' && resolvedTab === 'gear' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Nome do Item
                </span>
                <input
                  type="text"
                  value={dndGName}
                  onChange={(e) => setDndGName(e.target.value)}
                  placeholder="Poção de Cura"
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                  required
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Quantidade
                </span>
                <input
                  type="text"
                  value={dndGQty}
                  onChange={(e) => setDndGQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Peso
                </span>
                <input
                  type="text"
                  value={dndGWeight}
                  onChange={(e) => setDndGWeight(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Notas (coloque dados como 2d4+2 para torná-lo clicável)
                </span>
                <input
                  type="text"
                  value={dndGNotes}
                  onChange={(e) => setDndGNotes(e.target.value)}
                  placeholder="Recupera 2d4+2 PV"
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {/* ==================== TORMENTA 20 JdA ==================== */}
          {detectedSystem === 'tormenta20_jda' && resolvedTab === 'weapon' && (
            <>
              {renderPresetBar([
                {
                  label: 'Espada Longa',
                  onSelect: () => {
                    setT20WName('Espada Longa');
                    setT20WSkill('Luta');
                    setT20WDmg('1d8');
                    setT20WAttr('Força');
                    setT20WCrit('19 / x2 · Corte');
                  },
                },
                {
                  label: 'Montante',
                  onSelect: () => {
                    setT20WName('Montante');
                    setT20WSkill('Luta');
                    setT20WDmg('2d6');
                    setT20WAttr('Força');
                    setT20WCrit('19 / x2 · Corte');
                  },
                },
                {
                  label: 'Arco Curto',
                  onSelect: () => {
                    setT20WName('Arco Curto');
                    setT20WSkill('Pontaria');
                    setT20WDmg('1d6');
                    setT20WAttr('Nenhum');
                    setT20WCrit('20 / x3 · Perfuração');
                  },
                },
                {
                  label: 'Adaga',
                  onSelect: () => {
                    setT20WName('Adaga');
                    setT20WSkill('Luta');
                    setT20WDmg('1d4');
                    setT20WAttr('Destreza');
                    setT20WCrit('19 / x2 · Perfuração');
                  },
                },
                {
                  label: 'Machado de Batalha',
                  onSelect: () => {
                    setT20WName('Machado de Batalha');
                    setT20WSkill('Luta');
                    setT20WDmg('1d8');
                    setT20WAttr('Força');
                    setT20WCrit('20 / x3 · Corte');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nome da Arma / Ataque
                  </span>
                  <input
                    type="text"
                    value={t20WName}
                    onChange={(e) => setT20WName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Perícia de Ataque
                  </span>
                  <select
                    value={t20WSkill}
                    onChange={(e) => setT20WSkill(e.target.value as typeof t20WSkill)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="Luta">Luta (Corpo a Corpo)</option>
                    <option value="Pontaria">Pontaria (Distância)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Atributo no Dano
                  </span>
                  <select
                    value={t20WAttr}
                    onChange={(e) => setT20WAttr(e.target.value as typeof t20WAttr)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="Força">+ Força</option>
                    <option value="Destreza">+ Destreza</option>
                    <option value="Nenhum">Sem atributo</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Dado de Dano
                  </span>
                  <input
                    type="text"
                    value={t20WDmg}
                    onChange={(e) => setT20WDmg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Crítico / Tipo
                  </span>
                  <input
                    type="text"
                    value={t20WCrit}
                    onChange={(e) => setT20WCrit(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              {renderFormulaPreview([
                { label: 'Teste', value: t20AttackFormula },
                { label: 'Dano', value: t20DamageFormula },
              ])}
            </>
          )}

          {detectedSystem === 'tormenta20_jda' && resolvedTab === 'armor' && (
            <>
              {renderPresetBar([
                {
                  label: 'Couro Batido (+3 / -1)',
                  onSelect: () => {
                    setT20AName('Couro Batido');
                    setT20ADef(3);
                    setT20APen(-1);
                    setT20ANotes('Armadura Leve');
                  },
                },
                {
                  label: 'Cota de Malha (+6 / -2)',
                  onSelect: () => {
                    setT20AName('Cota de Malha');
                    setT20ADef(6);
                    setT20APen(-2);
                    setT20ANotes('Armadura Pesada');
                  },
                },
                {
                  label: 'Armadura Completa (+10 / -5)',
                  onSelect: () => {
                    setT20AName('Armadura Completa');
                    setT20ADef(10);
                    setT20APen(-5);
                    setT20ANotes('Armadura Pesada');
                  },
                },
                {
                  label: 'Escudo Leve (+1 / -1)',
                  onSelect: () => {
                    setT20AName('Escudo Leve');
                    setT20ADef(1);
                    setT20APen(-1);
                    setT20ANotes('Escudo');
                  },
                },
                {
                  label: 'Escudo Pesado (+2 / -2)',
                  onSelect: () => {
                    setT20AName('Escudo Pesado');
                    setT20ADef(2);
                    setT20APen(-2);
                    setT20ANotes('Escudo');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Armadura ou Escudo
                  </span>
                  <input
                    type="text"
                    value={t20AName}
                    onChange={(e) => setT20AName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Bônus na Defesa
                  </span>
                  <input
                    type="number"
                    value={t20ADef}
                    onChange={(e) => setT20ADef(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Penalidade de Armadura
                  </span>
                  <input
                    type="number"
                    value={t20APen}
                    onChange={(e) => setT20APen(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Notas
                  </span>
                  <input
                    type="text"
                    value={t20ANotes}
                    onChange={(e) => setT20ANotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>
              {renderFormulaPreview([
                { label: 'Automação', value: 'Recalcula Defesa + Acrobacia, Furtividade e Ladinagem automaticamente' },
              ])}
            </>
          )}

          {detectedSystem === 'tormenta20_jda' && resolvedTab === 'spell' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Círculo
                </span>
                <select
                  value={t20SCircle}
                  onChange={(e) => setT20SCircle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                >
                  {['1º', '2º', '3º', '4º', '5º'].map((c) => (
                    <option key={c} value={c}>
                      {c} Círculo
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Custo PM
                </span>
                <input
                  type="text"
                  value={t20SCost}
                  onChange={(e) => setT20SCost(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Nome da Magia
                </span>
                <input
                  type="text"
                  value={t20SName}
                  onChange={(e) => setT20SName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                  required
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Efeito / Rolagem
                </span>
                <input
                  type="text"
                  value={t20SEffect}
                  onChange={(e) => setT20SEffect(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {detectedSystem === 'tormenta20_jda' && resolvedTab === 'gear' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Nome do Item
                </span>
                <input
                  type="text"
                  value={t20GName}
                  onChange={(e) => setT20GName(e.target.value)}
                  placeholder="Bálsamo Restaurador"
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                  required
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Espaços
                </span>
                <input
                  type="text"
                  value={t20GSpaces}
                  onChange={(e) => setT20GSpaces(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Preço (T$)
                </span>
                <input
                  type="text"
                  value={t20GPrice}
                  onChange={(e) => setT20GPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Notas
                </span>
                <input
                  type="text"
                  value={t20GNotes}
                  onChange={(e) => setT20GNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {/* ==================== CALL OF CTHULHU 6e / 7e ==================== */}
          {(detectedSystem === 'coc_1920s_6e' || detectedSystem === 'coc_7e_ptbr') && resolvedTab === 'firearm' && (
            <>
              {renderPresetBar([
                {
                  label: 'Revólver .38',
                  onSelect: () => {
                    setCocFName('Revólver .38');
                    setCocFSkill('20');
                    setCocFDmg('1d10');
                    setCocFAmmo('6/6');
                    setCocFRange('15m · 2/rod.');
                  },
                },
                {
                  label: 'Pistola .45',
                  onSelect: () => {
                    setCocFName('Pistola .45');
                    setCocFSkill('20');
                    setCocFDmg('1d10+2');
                    setCocFAmmo('7/7');
                    setCocFRange('15m · 1/rod.');
                  },
                },
                {
                  label: 'Espingarda cal. 12',
                  onSelect: () => {
                    setCocFName('Espingarda cal. 12 (2 canos)');
                    setCocFSkill('30');
                    setCocFDmg('4d6');
                    setCocFAmmo('2/2');
                    setCocFRange('10m · 1-2/rod.');
                  },
                },
                {
                  label: 'Rifle .30-06',
                  onSelect: () => {
                    setCocFName('Rifle .30-06');
                    setCocFSkill('25');
                    setCocFDmg('2d6+4');
                    setCocFAmmo('5/5');
                    setCocFRange('110m · 1/2 rod.');
                  },
                },
                {
                  label: 'Tommy Gun',
                  onSelect: () => {
                    setCocFName('Submetralhadora Thompson');
                    setCocFSkill('15');
                    setCocFDmg('1d10+2');
                    setCocFAmmo('30/30');
                    setCocFRange('20m · Rajada');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Arma de Fogo
                  </span>
                  <input
                    type="text"
                    value={cocFName}
                    onChange={(e) => setCocFName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Perícia (%)
                  </span>
                  <input
                    type="text"
                    value={cocFSkill}
                    onChange={(e) => setCocFSkill(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Dano
                  </span>
                  <input
                    type="text"
                    value={cocFDmg}
                    onChange={(e) => setCocFDmg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Munição (ex: 6/6)
                  </span>
                  <input
                    type="text"
                    value={cocFAmmo}
                    onChange={(e) => setCocFAmmo(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Alcance / Cadência
                  </span>
                  <input
                    type="text"
                    value={cocFRange}
                    onChange={(e) => setCocFRange(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              {renderFormulaPreview([
                { label: 'Teste d100', value: '1d100 <= {Perícia %}' },
                { label: 'Dano', value: cocFDmg.trim() || '1d10' },
              ])}
            </>
          )}

          {(detectedSystem === 'coc_1920s_6e' || detectedSystem === 'coc_7e_ptbr') && resolvedTab === 'melee' && (
            <>
              {renderPresetBar([
                {
                  label: 'Faca Grande',
                  onSelect: () => {
                    setCocMName('Faca Grande');
                    setCocMSkill('25');
                    setCocMDmg('1d6');
                    setCocMAddDb(true);
                    setCocMNotes('Toque · 1/rod.');
                  },
                },
                {
                  label: 'Porrete / Bastão',
                  onSelect: () => {
                    setCocMName('Porrete / Bastão');
                    setCocMSkill('25');
                    setCocMDmg('1d8');
                    setCocMAddDb(true);
                    setCocMNotes('Toque · 1/rod.');
                  },
                },
                {
                  label: 'Machado',
                  onSelect: () => {
                    setCocMName('Machado de Lenha');
                    setCocMSkill('20');
                    setCocMDmg('1d8+2');
                    setCocMAddDb(true);
                    setCocMNotes('Toque · 1/rod.');
                  },
                },
                {
                  label: 'Sabre / Espada',
                  onSelect: () => {
                    setCocMName('Sabre / Espada');
                    setCocMSkill('15');
                    setCocMDmg('1d8+1');
                    setCocMAddDb(true);
                    setCocMNotes('Toque · 1/rod.');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Arma Corpo a Corpo
                  </span>
                  <input
                    type="text"
                    value={cocMName}
                    onChange={(e) => setCocMName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Perícia (%)
                  </span>
                  <input
                    type="text"
                    value={cocMSkill}
                    onChange={(e) => setCocMSkill(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Dano Base
                  </span>
                  <input
                    type="text"
                    value={cocMDmg}
                    onChange={(e) => setCocMDmg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Alcance / Ataques
                  </span>
                  <input
                    type="text"
                    value={cocMNotes}
                    onChange={(e) => setCocMNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              <label className="inline-flex items-center gap-2 text-xs mt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={cocMAddDb}
                  onChange={(e) => setCocMAddDb(e.target.checked)}
                  style={{ accentColor: theme.accentColor }}
                />
                <span>Somar Bônus de Dano automaticamente</span>
              </label>

              {renderFormulaPreview([
                { label: 'Teste d100', value: '1d100 <= {Perícia %}' },
                { label: 'Dano', value: cocMeleeDamage },
              ])}
            </>
          )}

          {(detectedSystem === 'coc_1920s_6e' || detectedSystem === 'coc_7e_ptbr') && resolvedTab === 'gear' && (
            <div className="grid grid-cols-1 gap-4">
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Destino na Ficha
                </span>
                <select
                  value={cocGTarget}
                  onChange={(e) => setCocGTarget(e.target.value as typeof cocGTarget)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                >
                  <option value="gear">Equipamento & Posses</option>
                  <option value="tomes">Tomos do Mythos, Artefatos & Magias</option>
                </select>
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Nome
                </span>
                <input
                  type="text"
                  value={cocGName}
                  onChange={(e) => setCocGName(e.target.value)}
                  placeholder={cocGTarget === 'tomes' ? 'De Vermis Mysteriis' : 'Lanterna Elétrica'}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                  required
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Descrição / Efeito
                </span>
                <input
                  type="text"
                  value={cocGDesc}
                  onChange={(e) => setCocGDesc(e.target.value)}
                  placeholder="SAN -1d6 / +4% Mythos"
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {/* ==================== CYBERPUNK RED ==================== */}
          {detectedSystem === 'cyberpunk_red' && resolvedTab === 'weapon' && (
            <>
              {renderPresetBar([
                {
                  label: 'Pistola Pesada (3d6)',
                  onSelect: () => {
                    setCpWName('Pistola Pesada');
                    setCpWStat('REF');
                    setCpWSkillLvl(4);
                    setCpWDmg('3d6');
                    setCpWMag('8/8');
                    setCpWRof('ROF 2 · Ocultável');
                  },
                },
                {
                  label: 'Pistola Muito Pesada (4d6)',
                  onSelect: () => {
                    setCpWName('Pistola Muito Pesada');
                    setCpWStat('REF');
                    setCpWSkillLvl(4);
                    setCpWDmg('4d6');
                    setCpWMag('8/8');
                    setCpWRof('ROF 1 · Não ocultável');
                  },
                },
                {
                  label: 'SMG Pesada (3d6)',
                  onSelect: () => {
                    setCpWName('SMG Pesada');
                    setCpWStat('REF');
                    setCpWSkillLvl(4);
                    setCpWDmg('3d6');
                    setCpWMag('40/40');
                    setCpWRof('ROF 1 · Autofire x3');
                  },
                },
                {
                  label: 'Fuzil de Assalto (5d6)',
                  onSelect: () => {
                    setCpWName('Fuzil de Assalto');
                    setCpWStat('REF');
                    setCpWSkillLvl(4);
                    setCpWDmg('5d6');
                    setCpWMag('25/25');
                    setCpWRof('ROF 1 · Autofire x4');
                  },
                },
                {
                  label: 'Espingarda (5d6)',
                  onSelect: () => {
                    setCpWName('Espingarda');
                    setCpWStat('REF');
                    setCpWSkillLvl(4);
                    setCpWDmg('5d6');
                    setCpWMag('4/4');
                    setCpWRof('ROF 1 · Balote ou Dispersão 3d6');
                  },
                },
                {
                  label: 'Katana / Lâmina Pesada (3d6)',
                  onSelect: () => {
                    setCpWName('Katana (Arma Branca Pesada)');
                    setCpWStat('DEX');
                    setCpWSkillLvl(4);
                    setCpWDmg('3d6');
                    setCpWMag('—');
                    setCpWRof('ROF 2 · Ignora metade da SP');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nome da Arma
                  </span>
                  <input
                    type="text"
                    value={cpWName}
                    onChange={(e) => setCpWName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    STAT Base
                  </span>
                  <select
                    value={cpWStat}
                    onChange={(e) => setCpWStat(e.target.value as typeof cpWStat)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="REF">REF (Arma de Fogo / Arco)</option>
                    <option value="DEX">DEX (Arma Branca / Brawling)</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nível da Perícia de Arma
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={cpWSkillLvl}
                    onChange={(e) => setCpWSkillLvl(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Dano
                  </span>
                  <input
                    type="text"
                    value={cpWDmg}
                    onChange={(e) => setCpWDmg(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Carregador (contador interativo)
                  </span>
                  <input
                    type="text"
                    value={cpWMag}
                    onChange={(e) => setCpWMag(e.target.value)}
                    placeholder="8/8"
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    ROF & Notas
                  </span>
                  <input
                    type="text"
                    value={cpWRof}
                    onChange={(e) => setCpWRof(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              {renderFormulaPreview([
                { label: 'Teste de Ataque', value: cpAttackFormula },
                { label: 'Dano', value: cpWDmg.trim() || '3d6' },
                { label: 'Munição', value: cpWMag.trim() || '—' },
              ])}
            </>
          )}

          {detectedSystem === 'cyberpunk_red' && resolvedTab === 'cyberware' && (
            <>
              {renderPresetBar([
                {
                  label: 'Olho Cibernético (HL 7)',
                  onSelect: () => {
                    setCpCName('Olho Cibernético');
                    setCpCHl(7);
                    setCpCCost('100');
                    setCpCEffect('Base para 3 opcionais óticos');
                  },
                },
                {
                  label: 'Braço Cibernético (HL 7)',
                  onSelect: () => {
                    setCpCName('Braço Cibernético');
                    setCpCHl(7);
                    setCpCCost('500');
                    setCpCEffect('4 slots · inclui mão cibernética');
                  },
                },
                {
                  label: 'Sandevistan (HL 7)',
                  onSelect: () => {
                    setCpCName('Sandevistan');
                    setCpCHl(7);
                    setCpCCost('500');
                    setCpCEffect('+3 Iniciativa por 1 min (recarga 1h)');
                  },
                },
                {
                  label: 'Kerenzikov (HL 14)',
                  onSelect: () => {
                    setCpCName('Kerenzikov');
                    setCpCHl(14);
                    setCpCCost('500');
                    setCpCEffect('+2 Iniciativa permanente');
                  },
                },
                {
                  label: 'Subdermal Armor (HL 14)',
                  onSelect: () => {
                    setCpCName('Subdermal Armor');
                    setCpCHl(14);
                    setCpCCost('1000');
                    setCpCEffect('SP 11 na Cabeça e Corpo sem penalidade');
                  },
                },
                {
                  label: 'Lâminas Mantis / Wolvers (HL 7)',
                  onSelect: () => {
                    setCpCName('Wolvers (Lâminas Retráteis)');
                    setCpCHl(7);
                    setCpCCost('500');
                    setCpCEffect('Arma Branca Pesada 3d6 · ROF 2 · Ocultável');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nome do Implante
                  </span>
                  <input
                    type="text"
                    value={cpCName}
                    onChange={(e) => setCpCName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Perda de Humanidade (HL)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={cpCHl}
                    onChange={(e) => setCpCHl(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Custo (eb)
                  </span>
                  <input
                    type="text"
                    value={cpCCost}
                    onChange={(e) => setCpCCost(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Efeito / Regra
                  </span>
                  <input
                    type="text"
                    value={cpCEffect}
                    onChange={(e) => setCpCEffect(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              {renderFormulaPreview([
                { label: 'Automação', value: 'Soma automaticamente na Perda HL e atualiza Humanidade c/ Cyberware' },
              ])}
            </>
          )}

          {detectedSystem === 'cyberpunk_red' && resolvedTab === 'armor' && (
            <>
              {renderPresetBar([
                {
                  label: 'Kevlar (SP 7 · Pen 0)',
                  onSelect: () => {
                    setCpAName('Kevlar');
                    setCpASp(7);
                    setCpAPen('0');
                  },
                },
                {
                  label: 'Armadura Leve LAJ (SP 11 · Pen 0)',
                  onSelect: () => {
                    setCpAName('Armadura Leve (LAJ)');
                    setCpASp(11);
                    setCpAPen('0');
                  },
                },
                {
                  label: 'Armadura Média (SP 12 · Pen -2)',
                  onSelect: () => {
                    setCpAName('Armadura Média');
                    setCpASp(12);
                    setCpAPen('-2');
                  },
                },
                {
                  label: 'Armadura Pesada (SP 13 · Pen -2)',
                  onSelect: () => {
                    setCpAName('Armadura Pesada');
                    setCpASp(13);
                    setCpAPen('-2');
                  },
                },
                {
                  label: 'Flak (SP 15 · Pen -4)',
                  onSelect: () => {
                    setCpAName('Flak');
                    setCpASp(15);
                    setCpAPen('-4');
                  },
                },
              ])}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Local
                  </span>
                  <select
                    value={cpALoc}
                    onChange={(e) => setCpALoc(e.target.value as typeof cpALoc)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="Corpo">Corpo</option>
                    <option value="Cabeça">Cabeça</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    SP Inicial / Máx
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={25}
                    value={cpASp}
                    onChange={(e) => setCpASp(Math.max(1, Number(e.target.value) || 7))}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nome da Armadura
                  </span>
                  <input
                    type="text"
                    value={cpAName}
                    onChange={(e) => setCpAName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Penalidade REF/DEX/MOVE
                  </span>
                  <input
                    type="text"
                    value={cpAPen}
                    onChange={(e) => setCpAPen(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>
              </div>
              {renderFormulaPreview([
                { label: 'Contador de Ablação', value: `${cpASp}/${cpASp} (botões - / + na tabela)` },
              ])}
            </>
          )}

          {detectedSystem === 'cyberpunk_red' && resolvedTab === 'gear' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Item ou Moda
                </span>
                <input
                  type="text"
                  value={cpGName}
                  onChange={(e) => setCpGName(e.target.value)}
                  placeholder="Medtech Bag / Jaqueta Neon"
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                  required
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Quantidade
                </span>
                <input
                  type="text"
                  value={cpGQty}
                  onChange={(e) => setCpGQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Custo (eb)
                </span>
                <input
                  type="text"
                  value={cpGCost}
                  onChange={(e) => setCpGCost(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                  style={inputStyle}
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Notas
                </span>
                <input
                  type="text"
                  value={cpGNotes}
                  onChange={(e) => setCpGNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {/* ==================== CUSTOM SYSTEM ==================== */}
          {detectedSystem === 'custom' && resolvedTab === 'weapon' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Nome da Arma / Ação
                  </span>
                  <input
                    type="text"
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder="Espada de Prata / Disparo Preciso"
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                    required
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Dado de Teste
                  </span>
                  <select
                    value={custDie}
                    onChange={(e) => setCustDie(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  >
                    <option value="1d20">1d20</option>
                    <option value="1d10">1d10</option>
                    <option value="2d6">2d6</option>
                    <option value="3d6">3d6</option>
                    <option value="1d100">1d100</option>
                    <option value="1d12">1d12</option>
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Atributo Ligado
                  </span>
                  <select
                    value={custAttr}
                    onChange={(e) => setCustAttr(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  >
                    <option value="">Nenhum</option>
                    {numericAttributes.map((attr) => (
                      <option key={attr} value={attr}>
                        {attr}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Bônus Fixo
                  </span>
                  <input
                    type="number"
                    value={custBonus}
                    onChange={(e) => setCustBonus(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Fórmula de Dano / Efeito
                  </span>
                  <input
                    type="text"
                    value={custDmg}
                    onChange={(e) => setCustDmg(e.target.value)}
                    placeholder="1d8 + {Força}"
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                    style={inputStyle}
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Rótulo do Dano
                  </span>
                  <input
                    type="text"
                    value={custDmgLabel}
                    onChange={(e) => setCustDmgLabel(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>

                <label className="block">
                  <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                    Notas
                  </span>
                  <input
                    type="text"
                    value={custNotes}
                    onChange={(e) => setCustNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                    style={inputStyle}
                  />
                </label>
              </div>

              {renderFormulaPreview([
                { label: 'Rolagem', value: custAttackFormula },
                { label: custDmgLabel || 'Dano', value: custDmg.trim() || '—' },
              ])}
            </>
          )}

          {detectedSystem === 'custom' && resolvedTab === 'variable' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block sm:col-span-2">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Nome da Variável
                </span>
                <input
                  type="text"
                  value={custVarName}
                  onChange={(e) => setCustVarName(e.target.value)}
                  placeholder="Nível, Defesa, Classe..."
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                  required
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Tipo
                </span>
                <select
                  value={custVarMode}
                  onChange={(e) => setCustVarMode(e.target.value as 'number' | 'text')}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                >
                  <option value="number">Número (rolável no título)</option>
                  <option value="text">Texto (ex: Classe, Raça)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Caixas por Fileira
                </span>
                <select
                  value={custVarCols}
                  onChange={(e) => setCustVarCols(Number(e.target.value) as 1 | 2 | 3 | 4)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                >
                  <option value={4}>4 por fileira (Compacto)</option>
                  <option value={3}>3 por fileira (Padrão)</option>
                  <option value={2}>2 por fileira (Médio)</option>
                  <option value={1}>1 por fileira (Inteira)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Valor Inicial
                </span>
                <input
                  type={custVarMode === 'number' ? 'number' : 'text'}
                  value={custVarVal}
                  onChange={(e) => setCustVarVal(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                />
              </label>

              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Fórmula Automática (opcional)
                </span>
                <input
                  type="text"
                  value={custVarFormula}
                  onChange={(e) => setCustVarFormula(e.target.value)}
                  placeholder="if {Nível} >= 5 then 3 else 2"
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none font-mono"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {detectedSystem === 'custom' && resolvedTab === 'gear' && (
            <div className="grid grid-cols-1 gap-4">
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Nome do Item
                </span>
                <input
                  type="text"
                  value={custItemName}
                  onChange={(e) => setCustItemName(e.target.value)}
                  placeholder="Poção, Amuleto, Chave..."
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                  style={inputStyle}
                  required
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-medium block mb-1.5" style={{ color: theme.textMuted }}>
                  Descrição / Efeito
                </span>
                <textarea
                  rows={3}
                  value={custItemNotes}
                  onChange={(e) => setCustItemNotes(e.target.value)}
                  placeholder="Descreva propriedades, cargas ou rolagens (ex: 2d4+2)..."
                  className="w-full px-3 py-2 rounded-lg text-sm border outline-none resize-none"
                  style={inputStyle}
                />
              </label>
            </div>
          )}

          {/* Single Primary CTA Footer */}
          <div className="mt-7 flex flex-wrap items-center justify-end gap-4">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-medium opacity-70 hover:opacity-100 cursor-pointer px-2 py-2"
              style={{ color: theme.textMuted }}
            >
              Cancelar
            </button>
            {mode === 'sheet' && onShareToChat && resolvedTab !== 'variable' && (
              <button
                type="button"
                onClick={handleSendToChat}
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:underline cursor-pointer px-2 py-2"
                style={{ color: theme.accentColor }}
                title="Envia direto no chat para os jogadores adicionarem à ficha"
              >
                <Send className="w-3.5 h-3.5" />
                Enviar no Chat
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg text-xs font-semibold text-white shadow-md hover:brightness-110 transition cursor-pointer"
              style={{ backgroundColor: theme.accentColor }}
            >
              {mode === 'chat' ? (
                <>
                  <Send className="w-4 h-4" />
                  Anexar no Chat
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  Adicionar à Ficha
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
