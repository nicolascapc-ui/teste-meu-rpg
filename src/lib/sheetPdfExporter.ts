import { CharacterSheet } from '../types/vtt';
import { extractSheetVttStats } from './sheetIntelligence';

function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates and downloads a self-contained printable A4 HTML/PDF sheet or triggers
 * the browser's native Save-as-PDF print dialog inside an invisible iframe (never uses window.open).
 */
export function exportCharacterSheetToPdf(sheet: CharacterSheet): void {
  if (typeof document === 'undefined') return;

  const vttStats = extractSheetVttStats(sheet);

  // Group blocks by section
  const sections = new Map<string, typeof sheet.blocks>();
  for (const b of sheet.blocks) {
    const sec =
      (b.section || '').trim() ||
      (b.type === 'attribute'
        ? 'Atributos'
        : b.type === 'bar' || b.type === 'counter' || b.type === 'checklist'
        ? 'Recursos'
        : b.type === 'item'
        ? 'Itens & Habilidades'
        : 'Notas');
    const list = sections.get(sec) || [];
    list.push(b);
    sections.set(sec, list);
  }

  let sectionsHtml = '';
  for (const [secName, blocks] of sections.entries()) {
    let blocksHtml = '';
    for (const b of blocks) {
      if (b.type === 'divider') {
        blocksHtml += `<div class="divider"><strong>${escapeHtml(b.label)}</strong>${
          b.text ? `<span> — ${escapeHtml(b.text)}</span>` : ''
        }</div>`;
      } else if (b.type === 'bar') {
        blocksHtml += `<div class="block"><div class="row"><strong>${escapeHtml(
          b.label
        )}</strong><span class="badge">${b.current ?? 0} / ${b.max ?? 10}</span></div>${
          b.maxFormula ? `<div class="muted">Fórmula Máx: ${escapeHtml(b.maxFormula)}</div>` : ''
        }</div>`;
      } else if (b.type === 'attribute') {
        const val = b.value ?? 0;
        const displayVal = b.boxOnly
          ? b.boxMode === 'text'
            ? escapeHtml(b.text || '—')
            : String(val)
          : val >= 0
            ? `+${val}`
            : String(val);
        blocksHtml += `<div class="block"><div class="row"><strong>${escapeHtml(
          b.label
        )}</strong><span class="badge">${displayVal}</span></div>${
          b.valueFormula
            ? `<div class="muted">Fórmula: ${escapeHtml(b.valueFormula)}</div>`
            : ''
        }</div>`;
      } else if (b.type === 'item') {
        blocksHtml += `<div class="block"><div class="row"><strong>${escapeHtml(
          b.label
        )}</strong><span class="mono">${escapeHtml(
          b.formula || b.diceType || '1d20'
        )}</span></div>${
          b.damageFormula
            ? `<div class="muted">${escapeHtml(b.damageLabel || 'Dano')}: ${escapeHtml(
                b.damageFormula
              )}</div>`
            : ''
        }${b.text ? `<div class="notes">${escapeHtml(b.text)}</div>` : ''}</div>`;
      } else if (b.type === 'checklist') {
        const itemsHtml = (b.checklistItems || [])
          .map(
            (it) =>
              `<span class="chk">${it.checked ? '☑' : '☐'} ${escapeHtml(it.label)}</span>`
          )
          .join(' ');
        blocksHtml += `<div class="block"><strong>${escapeHtml(
          b.label
        )}</strong><div class="chk-list">${itemsHtml || '—'}</div></div>`;
      } else if (b.type === 'counter') {
        blocksHtml += `<div class="block"><div class="row"><strong>${escapeHtml(
          b.label
        )}</strong><span class="badge">${b.count ?? 0} / ${b.maxCount ?? 5}</span></div></div>`;
      } else if (b.type === 'table') {
        const headers = (b.tableHeaders || ['Nome', 'Rolagem', 'Notas'])
          .map((h) => `<th>${escapeHtml(h)}</th>`)
          .join('');
        const rows = (b.tableRows || [])
          .map(
            (r) => `<tr>${r.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
          )
          .join('');
        blocksHtml += `<div class="block"><strong>${escapeHtml(
          b.label
        )}</strong><table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table></div>`;
      } else {
        blocksHtml += `<div class="block ${b.type === 'callout' ? 'callout' : ''}"><strong>${escapeHtml(
          b.label
        )}</strong><div class="notes">${escapeHtml(b.text || '')}</div></div>`;
      }
    }
    sectionsHtml += `<section class="sec"><h2>${escapeHtml(secName)}</h2>${blocksHtml}</section>`;
  }

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<title>Ficha — ${escapeHtml(sheet.name)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { font-family: Georgia, 'Times New Roman', serif; color: #18181b; margin: 0; padding: 16px; font-size: 12px; line-height: 1.45; }
  header { border-bottom: 2px solid #18181b; padding-bottom: 10px; margin-bottom: 14px; display: flex; justify-content: space-between; align-items: flex-end; }
  h1 { margin: 0; font-size: 22px; letter-spacing: -0.02em; }
  .sub { font-size: 12px; color: #52525b; margin-top: 2px; }
  .vtt-bar { display: flex; gap: 12px; margin-bottom: 14px; padding: 8px 10px; background: #f4f4f5; border: 1px solid #d4d4d8; font-size: 11px; }
  .bio { margin-bottom: 14px; padding: 10px; border: 1px solid #d4d4d8; background: #fafafa; white-space: pre-wrap; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; align-items: start; }
  .sec { border: 1px solid #d4d4d8; padding: 10px; break-inside: avoid; }
  .sec h2 { margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #e4e4e7; padding-bottom: 4px; }
  .block { padding: 6px 0; border-bottom: 1px dashed #e4e4e7; }
  .block:last-child { border-bottom: 0; }
  .callout { background: #fef3c7; padding: 8px; border: 1px solid #f59e0b; margin: 4px 0; }
  .divider { padding: 6px 0 2px; border-bottom: 1px solid #a1a1aa; font-size: 11px; text-transform: uppercase; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .badge { font-weight: bold; font-family: monospace; background: #e4e4e7; padding: 1px 6px; }
  .mono { font-family: monospace; font-size: 11px; color: #3f3f46; }
  .muted { font-size: 10px; color: #71717a; margin-top: 2px; }
  .notes { white-space: pre-wrap; margin-top: 4px; color: #27272a; }
  .chk-list { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 4px; }
  .chk { font-size: 11px; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; font-size: 11px; }
  th, td { border: 1px solid #d4d4d8; padding: 4px 6px; text-align: left; }
  th { background: #f4f4f5; }
</style>
</head>
<body>
  <header>
    <div>
      <h1>${escapeHtml(sheet.name)}</h1>
      <div class="sub">${escapeHtml(sheet.subtitle || '')} · Sistema: ${escapeHtml(
    sheet.templateId || 'Sistema Livre'
  )}</div>
    </div>
    <div class="sub">Jogador: <strong>${escapeHtml(sheet.ownerName || 'Mestre')}</strong></div>
  </header>
  <div class="vtt-bar">
    <span><strong>Vida (PV):</strong> ${vttStats.hpCurrent} / ${vttStats.hpMax}</span>
    ${
      vttStats.acValue !== null
        ? `<span><strong>CA / Defesa:</strong> ${vttStats.acValue}</span>`
        : ''
    }
    <span><strong>Iniciativa:</strong> ${escapeHtml(vttStats.initiativeFormula)}</span>
  </div>
  ${
    sheet.bio
      ? `<div class="bio"><strong>História & Biografia:</strong><br/>${escapeHtml(sheet.bio)}</div>`
      : ''
  }
  <div class="grid">${sectionsHtml}</div>
</body>
</html>`;

  // Trigger print-to-PDF using a hidden iframe (respects iframe constraints without window.open)
  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(html);
      doc.close();
      window.setTimeout(() => {
        try {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        } catch {
          // Fallback download if print is blocked
        }
        window.setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 2000);
      }, 250);
      return;
    }
  } catch {
    // Fallback below
  }

  // Fallback: download standalone printable A4 sheet file
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (sheet.name || 'ficha')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  a.href = url;
  a.download = `${slug || 'ficha'}-a4.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
