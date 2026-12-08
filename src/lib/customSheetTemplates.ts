import type { CustomSheetTemplate, SheetBlock } from '../types/vtt';
import { recalculateDerivedBars } from './sheetIntelligence';

const LOCAL_TEMPLATES_STORAGE_KEY = 'folio_vtt_custom_sheet_templates_v1';
const SHARE_CODE_PREFIX = 'FOLIO-TPL:';

function makeFreshBlockId(prefix: string, idx: number): string {
  return `${prefix}_${Date.now().toString(36)}_${idx}_${Math.random().toString(36).slice(2, 6)}`;
}

function sanitizeTemplateBlock(raw: unknown, idx: number): SheetBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const b = raw as Partial<SheetBlock>;
  const type =
    b.type === 'bar' ||
    b.type === 'attribute' ||
    b.type === 'item' ||
    b.type === 'counter' ||
    b.type === 'text' ||
    b.type === 'callout' ||
    b.type === 'table' ||
    b.type === 'checklist' ||
    b.type === 'divider'
      ? b.type
      : null;
  if (!type) return null;

  const label = String(b.label || '').trim().slice(0, 80);
  if (!label) return null;

  const clean: SheetBlock = {
    id: makeFreshBlockId(type.slice(0, 3), idx),
    type,
    label,
  };

  if (typeof b.section === 'string' && b.section.trim()) {
    clean.section = b.section.trim().slice(0, 60);
  }
  if (
    b.vttRole === 'hp' ||
    b.vttRole === 'mana' ||
    b.vttRole === 'ac' ||
    b.vttRole === 'initiative' ||
    b.vttRole === 'none'
  ) {
    clean.vttRole = b.vttRole;
  }

  if (type === 'bar') {
    const max = Math.max(1, Number(b.max ?? 10) || 10);
    clean.max = max;
    clean.current = Math.max(0, Math.min(max, Number(b.current ?? max) || max));
    if (typeof b.barColor === 'string' && b.barColor.trim()) {
      clean.barColor = b.barColor.trim().slice(0, 24);
    }
    if (typeof b.maxFormula === 'string' && b.maxFormula.trim()) {
      clean.maxFormula = b.maxFormula.trim().slice(0, 140);
    }
    if (typeof b.derivedHint === 'string' && b.derivedHint.trim()) {
      clean.derivedHint = b.derivedHint.trim().slice(0, 140);
    }
  } else if (type === 'attribute') {
    clean.value = Number.isFinite(Number(b.value)) ? Number(b.value) : 0;
    clean.diceType =
      typeof b.diceType === 'string' && b.diceType.trim()
        ? b.diceType.trim().slice(0, 24)
        : '1d20';
    if (typeof b.formula === 'string' && b.formula.trim()) {
      clean.formula = b.formula.trim().slice(0, 140);
    }
    if (typeof b.valueFormula === 'string' && b.valueFormula.trim()) {
      clean.valueFormula = b.valueFormula.trim().slice(0, 140);
    }
    if (typeof b.boxOnly === 'boolean') clean.boxOnly = b.boxOnly;
    if (b.boxMode === 'number' || b.boxMode === 'text') clean.boxMode = b.boxMode;
    if (b.boxCols === 1 || b.boxCols === 2 || b.boxCols === 3 || b.boxCols === 4) {
      clean.boxCols = b.boxCols;
    }
    if (typeof b.boxBorderColor === 'string' && b.boxBorderColor.trim()) {
      clean.boxBorderColor = b.boxBorderColor.trim().slice(0, 24);
    }
    if (typeof b.text === 'string' && b.text.trim()) {
      clean.text = b.text.trim().slice(0, 200);
    }
    if (typeof b.dndBuildJson === 'string' && b.dndBuildJson.trim()) {
      clean.dndBuildJson = b.dndBuildJson.slice(0, 4000);
    }
    if (typeof b.t20BuildJson === 'string' && b.t20BuildJson.trim()) {
      clean.t20BuildJson = b.t20BuildJson.slice(0, 4000);
    }
    if (typeof b.coc7eBuildJson === 'string' && b.coc7eBuildJson.trim()) {
      clean.coc7eBuildJson = b.coc7eBuildJson.slice(0, 4000);
    }
    if (typeof b.cpRedBuildJson === 'string' && b.cpRedBuildJson.trim()) {
      clean.cpRedBuildJson = b.cpRedBuildJson.slice(0, 4000);
    }
    if (typeof b.marked === 'boolean') clean.marked = b.marked;
    if (typeof b.attrTag === 'string' && b.attrTag.trim()) {
      clean.attrTag = b.attrTag.trim().slice(0, 32);
    }
    if (typeof b.critMin === 'number' && Number.isFinite(b.critMin)) clean.critMin = b.critMin;
    if (typeof b.critMultiplier === 'number' && Number.isFinite(b.critMultiplier)) {
      clean.critMultiplier = b.critMultiplier;
    }
    if (typeof b.fumbleMax === 'number' && Number.isFinite(b.fumbleMax)) {
      clean.fumbleMax = b.fumbleMax;
    }
  } else if (type === 'item') {
    if (typeof b.formula === 'string' && b.formula.trim()) {
      clean.formula = b.formula.trim().slice(0, 160);
    }
    if (typeof b.text === 'string' && b.text.trim()) {
      clean.text = b.text.trim().slice(0, 800);
    }
    if (typeof b.diceType === 'string' && b.diceType.trim()) {
      clean.diceType = b.diceType.trim().slice(0, 24);
    }
    if (typeof b.linkedAttribute === 'string' && b.linkedAttribute.trim()) {
      clean.linkedAttribute = b.linkedAttribute.trim().slice(0, 60);
    }
    if (typeof b.secondaryAttribute === 'string' && b.secondaryAttribute.trim()) {
      clean.secondaryAttribute = b.secondaryAttribute.trim().slice(0, 60);
    }
    if (typeof b.bonus === 'number' && Number.isFinite(b.bonus)) clean.bonus = b.bonus;
    if (typeof b.damageFormula === 'string' && b.damageFormula.trim()) {
      clean.damageFormula = b.damageFormula.trim().slice(0, 160);
    }
    if (typeof b.damageLabel === 'string' && b.damageLabel.trim()) {
      clean.damageLabel = b.damageLabel.trim().slice(0, 60);
    }
    if (typeof b.critMin === 'number' && Number.isFinite(b.critMin)) clean.critMin = b.critMin;
    if (typeof b.critMultiplier === 'number' && Number.isFinite(b.critMultiplier)) {
      clean.critMultiplier = b.critMultiplier;
    }
    if (typeof b.fumbleMax === 'number' && Number.isFinite(b.fumbleMax)) {
      clean.fumbleMax = b.fumbleMax;
    }
  } else if (type === 'counter') {
    const maxCount = Math.max(1, Math.min(20, Number(b.maxCount ?? 5) || 5));
    clean.maxCount = maxCount;
    clean.count = Math.max(0, Math.min(maxCount, Number(b.count ?? 0) || 0));
  } else if (type === 'checklist') {
    clean.checklistItems = Array.isArray(b.checklistItems)
      ? b.checklistItems.slice(0, 30).map((it, i) => ({
          id: `chk_${idx}_${i}`,
          label: String(it?.label || 'Item').slice(0, 80),
          checked: Boolean(it?.checked),
        }))
      : [];
  } else if (type === 'table') {
    clean.tableHeaders = Array.isArray(b.tableHeaders)
      ? b.tableHeaders.slice(0, 8).map((h) => String(h || '').slice(0, 40))
      : ['Nome', 'Rolagem', 'Notas'];
    clean.tableRows = Array.isArray(b.tableRows)
      ? b.tableRows.slice(0, 30).map((r) =>
          Array.isArray(r) ? r.slice(0, 8).map((c) => String(c || '').slice(0, 120)) : []
        )
      : [];
  } else if (type === 'callout') {
    clean.text = typeof b.text === 'string' ? b.text.slice(0, 1200) : '';
    if (
      b.calloutTone === 'neutral' ||
      b.calloutTone === 'amber' ||
      b.calloutTone === 'crimson' ||
      b.calloutTone === 'emerald' ||
      b.calloutTone === 'sky'
    ) {
      clean.calloutTone = b.calloutTone;
    }
  } else if (type === 'text' || type === 'divider') {
    clean.text = typeof b.text === 'string' ? b.text.slice(0, 1200) : '';
  }

  return clean;
}

export function buildSheetBlocksFromTemplate(template: CustomSheetTemplate): SheetBlock[] {
  const cloned = (template.blocks || [])
    .slice(0, 100)
    .map((b, idx) => sanitizeTemplateBlock(b, idx))
    .filter((b): b is SheetBlock => b !== null);
  return recalculateDerivedBars(cloned);
}

export function loadLocalCustomTemplates(): CustomSheetTemplate[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_TEMPLATES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.name === 'string')
      .slice(0, 40) as CustomSheetTemplate[];
  } catch {
    return [];
  }
}

export function saveLocalCustomTemplate(template: CustomSheetTemplate): CustomSheetTemplate[] {
  const existing = loadLocalCustomTemplates().filter((t) => t.id !== template.id);
  const next = [template, ...existing].slice(0, 40);
  try {
    window.localStorage.setItem(LOCAL_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteLocalCustomTemplate(templateId: string): CustomSheetTemplate[] {
  const next = loadLocalCustomTemplates().filter((t) => t.id !== templateId);
  try {
    window.localStorage.setItem(LOCAL_TEMPLATES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}

/**
 * Encodes a custom sheet/system template into a compact, copy-pasteable share code
 * (`FOLIO-TPL:...`) that any friend or GM can paste into any campaign.
 */
export function encodeTemplateShareCode(template: CustomSheetTemplate): string {
  const compactPayload = {
    v: 1,
    name: template.name.slice(0, 100),
    systemName: (template.systemName || 'Sistema Próprio').slice(0, 80),
    description: (template.description || '').slice(0, 300),
    creatorName: (template.creatorName || 'Mestre').slice(0, 60),
    defaultDiceType: template.defaultDiceType || '1d20',
    defaultCritMin: template.defaultCritMin,
    defaultFumbleMax: template.defaultFumbleMax,
    blocks: (template.blocks || []).slice(0, 100),
  };
  const json = JSON.stringify(compactPayload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `${SHARE_CODE_PREFIX}${btoa(binary)}`;
}

/**
 * Decodes either a `FOLIO-TPL:...` share code OR raw JSON text into a sanitized CustomSheetTemplate.
 */
export function decodeTemplateImport(
  rawInput: string,
  importerUid: string,
  importerName: string
): CustomSheetTemplate {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Cole um código FOLIO-TPL ou JSON válido.');
  }

  let jsonStr = trimmed;
  if (trimmed.startsWith(SHARE_CODE_PREFIX)) {
    const b64 = trimmed.slice(SHARE_CODE_PREFIX.length).replace(/\s+/g, '');
    try {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      jsonStr = new TextDecoder().decode(bytes);
    } catch {
      throw new Error('Código de compartilhamento inválido ou incompleto.');
    }
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonStr) as Record<string, unknown>;
  } catch {
    throw new Error('Formato inválido. Cole um código FOLIO-TPL:... ou um arquivo JSON exportado.');
  }

  const rawBlocks = Array.isArray(parsed.blocks) ? parsed.blocks : [];
  const blocks = rawBlocks
    .slice(0, 100)
    .map((b, idx) => sanitizeTemplateBlock(b, idx))
    .filter((b): b is SheetBlock => b !== null);

  if (blocks.length === 0) {
    throw new Error('O modelo importado não contém blocos de ficha válidos.');
  }

  const name =
    typeof parsed.name === 'string' && parsed.name.trim()
      ? parsed.name.trim().slice(0, 100)
      : 'Modelo Importado';
  const systemName =
    typeof parsed.systemName === 'string' && parsed.systemName.trim()
      ? parsed.systemName.trim().slice(0, 80)
      : 'Sistema Personalizado';
  const description =
    typeof parsed.description === 'string' ? parsed.description.trim().slice(0, 400) : '';
  const creatorName =
    typeof parsed.creatorName === 'string' && parsed.creatorName.trim()
      ? parsed.creatorName.trim().slice(0, 60)
      : importerName || 'Mestre';

  return {
    id: `tpl_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    creatorUid: importerUid,
    creatorName,
    name,
    systemName,
    description,
    defaultDiceType:
      typeof parsed.defaultDiceType === 'string' ? parsed.defaultDiceType.slice(0, 24) : '1d20',
    defaultCritMin:
      typeof parsed.defaultCritMin === 'number' ? parsed.defaultCritMin : undefined,
    defaultFumbleMax:
      typeof parsed.defaultFumbleMax === 'number' ? parsed.defaultFumbleMax : undefined,
    blocks,
    updatedAt: Date.now(),
  };
}
