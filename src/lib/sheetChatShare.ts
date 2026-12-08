import {
  FIELD_LIMITS,
  type CharacterSheet,
  type ChatAttachment,
  type SheetBlock,
} from '../types/vtt';
import {
  detectOfficialSystemId,
  OFFICIAL_SYSTEM_TEMPLATES,
  type OfficialSystemId,
} from './officialSystemTemplates';
import { recalculateDerivedBars } from './sheetIntelligence';

export type ShareSystemId = OfficialSystemId | 'custom';

export function normalizeShareKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function makeShareBlockId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function getShareSystemLabel(systemId: string | undefined): string {
  if (!systemId || systemId === 'custom') return 'Sistema Livre';
  const found = OFFICIAL_SYSTEM_TEMPLATES.find((t) => t.id === systemId);
  return found ? found.shortName : systemId;
}

/**
 * Appends a row into an existing table matching `tableLabel` (accent/case insensitive),
 * replacing an initial blank/placeholder row if present, or creates the table in `fallbackSection`.
 */
export function upsertSheetTableRow(
  blocks: SheetBlock[],
  tableLabel: string,
  fallbackSection: string,
  headers: string[],
  newRow: string[],
  placeholderRowMatcher?: (row: string[]) => boolean
): SheetBlock[] {
  const targetKey = normalizeShareKey(tableLabel);
  const idx = blocks.findIndex(
    (b) => b.type === 'table' && normalizeShareKey(b.label) === targetKey
  );

  if (idx >= 0) {
    const existing = blocks[idx];
    const currentRows = (existing.tableRows || []).map((r) => [...r]);
    const cleanedRows =
      currentRows.length === 1 &&
      (currentRows[0].every((c) => !c.trim()) ||
        (placeholderRowMatcher && placeholderRowMatcher(currentRows[0])))
        ? []
        : currentRows;

    const colCount = Math.max(existing.tableHeaders?.length || 0, newRow.length);
    const paddedRow = Array.from({ length: colCount }, (_, i) => newRow[i] ?? '');
    const nextTable: SheetBlock = {
      ...existing,
      tableRows: [...cleanedRows, paddedRow],
    };
    const next = [...blocks];
    next[idx] = nextTable;
    return recalculateDerivedBars(next);
  }

  if (blocks.length >= FIELD_LIMITS.MAX_BLOCKS) {
    return blocks;
  }

  const createdTable: SheetBlock = {
    id: makeShareBlockId('tbl'),
    type: 'table',
    section: fallbackSection,
    label: tableLabel,
    tableHeaders: headers,
    tableRows: [newRow],
  };
  return recalculateDerivedBars([...blocks, createdTable]);
}

export function appendToSheetTextBlock(
  blocks: SheetBlock[],
  targetLabel: string,
  fallbackSection: string,
  line: string
): SheetBlock[] {
  const targetKey = normalizeShareKey(targetLabel);
  const idx = blocks.findIndex(
    (b) => b.type === 'text' && normalizeShareKey(b.label) === targetKey
  );
  if (idx >= 0) {
    const existing = blocks[idx];
    const prevText = (existing.text || '').trimEnd();
    const nextText = prevText ? `${prevText}\n• ${line}` : `• ${line}`;
    const next = [...blocks];
    next[idx] = { ...existing, text: nextText };
    return next;
  }
  if (blocks.length >= FIELD_LIMITS.MAX_BLOCKS) {
    return blocks;
  }
  return [
    ...blocks,
    {
      id: makeShareBlockId('txt'),
      type: 'text',
      section: fallbackSection,
      label: targetLabel,
      text: `• ${line}`,
    },
  ];
}

/**
 * Smartly applies a shared ChatAttachment to a target character sheet's blocks:
 * 1. If the attachment targets a system table and the sheet matches the system (or already has that table),
 *    upserts cleanly into the exact table and recalculates derived stats (Defesa, Penalidade, Humanidade, etc.).
 * 2. Else if it targets a text block (e.g. Call of Cthulhu Equipment/Tomes) and the sheet matches, appends cleanly.
 * 3. Otherwise appends the cloned `itemBlock` card so any sheet (even Custom/Livre) gets a rollable card!
 */
export function applyChatAttachmentToSheet(
  sheet: CharacterSheet,
  attachment: ChatAttachment
): { blocks: SheetBlock[]; feedback: string } {
  const targetSystem = detectOfficialSystemId(sheet.templateId, sheet.blocks);

  if (attachment.tableInsert) {
    const { tableLabel, fallbackSection, headers, row, placeholderFirstCol } =
      attachment.tableInsert;
    const targetTableKey = normalizeShareKey(tableLabel);
    const hasExactTable = sheet.blocks.some(
      (b) => b.type === 'table' && normalizeShareKey(b.label) === targetTableKey
    );
    const matchesSystem =
      Boolean(attachment.systemId) &&
      attachment.systemId !== 'custom' &&
      attachment.systemId === targetSystem;

    if (hasExactTable || matchesSystem) {
      const placeholderMatcher = placeholderFirstCol
        ? (r: string[]) => normalizeShareKey(r[0] || '') === normalizeShareKey(placeholderFirstCol)
        : (r: string[]) => r.every((c) => !c.trim());
      const nextBlocks = upsertSheetTableRow(
        sheet.blocks,
        tableLabel,
        fallbackSection,
        headers,
        row,
        placeholderMatcher
      );
      return {
        blocks: nextBlocks,
        feedback: `"${attachment.title}" adicionado em ${tableLabel} (${sheet.name}).`,
      };
    }
  }

  if (attachment.textAppend) {
    const { blockLabel, fallbackSection, line } = attachment.textAppend;
    const targetKey = normalizeShareKey(blockLabel);
    const hasTextBlock = sheet.blocks.some(
      (b) => b.type === 'text' && normalizeShareKey(b.label) === targetKey
    );
    const matchesSystem =
      Boolean(attachment.systemId) &&
      attachment.systemId !== 'custom' &&
      attachment.systemId === targetSystem;

    if (hasTextBlock || matchesSystem) {
      const nextBlocks = appendToSheetTextBlock(sheet.blocks, blockLabel, fallbackSection, line);
      return {
        blocks: nextBlocks,
        feedback: `"${attachment.title}" anotado em ${blockLabel} (${sheet.name}).`,
      };
    }
  }

  const baseBlock: SheetBlock = attachment.itemBlock
    ? {
        ...attachment.itemBlock,
        id: makeShareBlockId('item'),
      }
    : {
        id: makeShareBlockId('item'),
        type: 'item',
        section: 'Inventário',
        label: attachment.title || 'Item compartilhado',
        text: attachment.subtitle || attachment.statsSummary || '',
      };

  const nextBlocks =
    sheet.blocks.length < FIELD_LIMITS.MAX_BLOCKS
      ? recalculateDerivedBars([...sheet.blocks, baseBlock])
      : sheet.blocks;

  return {
    blocks: nextBlocks,
    feedback: `"${baseBlock.label}" adicionado à ficha "${sheet.name}".`,
  };
}

function looksLikeDiceCell(value: string): boolean {
  return /\b\d*d\d+\b/i.test(value);
}

function inferTableCategory(tableLabel: string): string {
  const key = normalizeShareKey(tableLabel);
  if (key.includes('cyberware') || key.includes('implante')) return 'Cyberware';
  if (key.includes('armadura') || key.includes('prote')) return 'Proteção';
  if (key.includes('magia') || key.includes('feitic')) return 'Magia';
  if (key.includes('arma') || key.includes('ataque')) return 'Arma';
  return 'Equipamento';
}

/**
 * Builds a rich, system-aware ChatAttachment from a standalone `item` SheetBlock.
 */
export function buildChatAttachmentFromItemBlock(
  block: SheetBlock,
  sheet: CharacterSheet
): ChatAttachment {
  const systemId = detectOfficialSystemId(sheet.templateId, sheet.blocks);
  const systemLabel =
    systemId !== 'custom' ? getShareSystemLabel(systemId) : sheet.templateId || 'Sistema Livre';
  const summaryParts: string[] = [];
  if (block.formula) summaryParts.push(`Ataque: ${block.formula}`);
  if (block.damageFormula) {
    summaryParts.push(`${block.damageLabel || 'Dano'}: ${block.damageFormula}`);
  }
  if (block.linkedAttribute && !block.formula) {
    summaryParts.push(`Atributo: ${block.linkedAttribute}`);
  }

  return {
    kind: 'item',
    title: block.label || 'Item',
    subtitle: (block.text || '').slice(0, 220),
    statsSummary: summaryParts.join(' · ') || undefined,
    systemId,
    systemLabel,
    categoryLabel: block.formula || block.damageFormula ? 'Arma / Ação' : 'Item',
    sourceSheetName: sheet.name,
    itemBlock: {
      ...block,
      id: makeShareBlockId('shared_item'),
    },
  };
}

/**
 * Builds a rich, system-aware ChatAttachment from a row of any table block
 * (e.g. Weapons, Spells, Armor, Cyberware, Equipment). Carries BOTH exact `tableInsert`
 * metadata AND a fallback rollable `itemBlock` so players on ANY sheet can claim it!
 */
export function buildChatAttachmentFromTableRow(
  block: SheetBlock,
  row: string[],
  sheet: CharacterSheet
): ChatAttachment {
  const systemId = detectOfficialSystemId(sheet.templateId, sheet.blocks);
  const systemLabel =
    systemId !== 'custom' ? getShareSystemLabel(systemId) : sheet.templateId || 'Sistema Livre';
  const headers = block.tableHeaders || ['Nome', 'Rolagem', 'Notas'];
  const categoryLabel = inferTableCategory(block.label);

  // Determine the display title of the row (usually col 0, except spells/armor where col 1 is name)
  const firstHeaderKey = normalizeShareKey(headers[0] || '');
  const useSecondColAsName =
    (firstHeaderKey.includes('circulo') || firstHeaderKey === 'local') && Boolean(row[1]?.trim());
  const title = (useSecondColAsName ? row[1] : row[0])?.trim() || block.label;

  // Build readable stats pairs & extract dice formulas for fallback itemBlock
  let attackFormula = '';
  let damageFormula = '';
  const summaryPairs: string[] = [];
  const noteParts: string[] = [];

  row.forEach((cell, idx) => {
    const val = (cell || '').trim();
    if (!val) return;
    const h = (headers[idx] || '').trim();
    const hKey = normalizeShareKey(h);

    if ((useSecondColAsName && idx === 1) || (!useSecondColAsName && idx === 0)) {
      return;
    }

    // Resolve row-local {Perícia %} placeholder for standalone card fallback (e.g. Call of Cthulhu)
    let resolvedCell = val;
    if (resolvedCell.includes('{Perícia %}') || resolvedCell.includes('{Pericia %}')) {
      const skillIdx = headers.findIndex((hdr) => normalizeShareKey(hdr).includes('pericia'));
      const skillVal = skillIdx >= 0 ? (row[skillIdx] || '').trim() : '';
      if (skillVal) {
        resolvedCell = resolvedCell.replace(/\{Per[ií]cia %\}/gi, skillVal);
      }
    }

    if (
      !attackFormula &&
      (hKey.includes('ataque') || hKey.includes('teste') || hKey.includes('rolagem')) &&
      looksLikeDiceCell(resolvedCell)
    ) {
      attackFormula = resolvedCell;
    } else if (!damageFormula && hKey.includes('dano') && looksLikeDiceCell(resolvedCell)) {
      damageFormula = resolvedCell;
    } else if (!attackFormula && looksLikeDiceCell(resolvedCell)) {
      attackFormula = resolvedCell;
    }

    if (hKey.includes('nota') || hKey.includes('efeito')) {
      noteParts.push(val);
    } else {
      summaryPairs.push(h ? `${h}: ${val}` : val);
    }
  });

  const statsSummary = summaryPairs.join(' · ');
  const subtitle = noteParts.join(' · ');

  const fallbackItemBlock: SheetBlock = {
    id: makeShareBlockId('shared_row'),
    type: 'item',
    section: block.section || 'Combate',
    label: title,
    formula: attackFormula || undefined,
    damageFormula: damageFormula || undefined,
    damageLabel: damageFormula ? 'Dano' : undefined,
    text: [statsSummary, subtitle].filter(Boolean).join('\n'),
  };

  return {
    kind: 'item',
    title,
    subtitle: subtitle || undefined,
    statsSummary: statsSummary || undefined,
    systemId,
    systemLabel,
    categoryLabel,
    sourceSheetName: sheet.name,
    itemBlock: fallbackItemBlock,
    tableInsert: {
      tableLabel: block.label,
      fallbackSection: block.section || 'Combate',
      headers: [...headers],
      row: [...row],
      placeholderFirstCol:
        normalizeShareKey(block.label) === 'protecoes' ? 'Sem armadura' : undefined,
    },
  };
}

export interface SheetShareableEntry {
  id: string;
  sheetId: string;
  sheetName: string;
  title: string;
  category: string;
  summary: string;
  attachment: ChatAttachment;
}

/**
 * Extracts all shareable weapons, spells, armor, cyberware, and items from a character sheet
 * (both standalone `item` blocks and rows from combat/magic/inventory tables).
 */
export function extractShareableEntriesFromSheet(sheet: CharacterSheet): SheetShareableEntry[] {
  const entries: SheetShareableEntry[] = [];

  for (const block of sheet.blocks || []) {
    if (block.type === 'item' && block.label?.trim()) {
      const att = buildChatAttachmentFromItemBlock(block, sheet);
      entries.push({
        id: `${sheet.id}:${block.id}`,
        sheetId: sheet.id,
        sheetName: sheet.name,
        title: att.title,
        category: att.categoryLabel || 'Item',
        summary: att.statsSummary || att.subtitle || '',
        attachment: att,
      });
    } else if (block.type === 'table' && (block.tableRows?.length || 0) > 0) {
      const cat = inferTableCategory(block.label);
      (block.tableRows || []).forEach((row, rIdx) => {
        const hasAnyContent = row.some((cell) => cell && cell.trim() && cell.trim() !== '—');
        if (!hasAnyContent) return;
        const firstNorm = normalizeShareKey(row[0] || '');
        if (firstNorm === 'sem armadura') return;
        const att = buildChatAttachmentFromTableRow(block, row, sheet);
        entries.push({
          id: `${sheet.id}:${block.id}:${rIdx}`,
          sheetId: sheet.id,
          sheetName: sheet.name,
          title: att.title,
          category: cat,
          summary: att.statsSummary || att.subtitle || '',
          attachment: att,
        });
      });
    }
  }

  return entries;
}
