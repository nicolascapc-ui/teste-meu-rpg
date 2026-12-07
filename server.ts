import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { parseSheetPdfLocally } from './serverPdfParser.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_MIME_TYPES = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'application/pdf',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/x-m4a',
  'audio/aac',
]);

const MAX_MEDIA_BYTES = 12 * 1024 * 1024; // 12 MB
const MEDIA_DIR = path.join(os.tmpdir(), 'folio-vtt-media');
fs.mkdirSync(MEDIA_DIR, { recursive: true });

interface MediaEntry {
  id: string;
  mimeType: string;
  fileName: string;
  filePath: string;
  size: number;
  createdAt: number;
}

const mediaIndex = new Map<string, MediaEntry>();
const ID_REGEX = /^[a-zA-Z0-9_-]{8,64}$/;

async function startServer() {
  const app = express();

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Upload session media (images, PDFs, audio) so Second Screen TV and mobile players can load them
  app.post(
    '/api/media',
    express.raw({ type: '*/*', limit: '12mb' }),
    (req, res) => {
      try {
        const rawContentType = String(req.headers['content-type'] || '')
          .split(';')[0]
          .trim()
          .toLowerCase();
        if (!ALLOWED_MIME_TYPES.has(rawContentType)) {
          res.status(415).json({ error: 'Tipo de arquivo não suportado.' });
          return;
        }

        const buffer = req.body;
        if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
          res.status(400).json({ error: 'Arquivo vazio.' });
          return;
        }
        if (buffer.length > MAX_MEDIA_BYTES) {
          res.status(413).json({ error: 'Arquivo excede o limite de 12 MB.' });
          return;
        }

        const rawName = String(req.headers['x-file-name'] || 'arquivo');
        const safeName = decodeURIComponent(rawName)
          .replace(/[^a-zA-Z0-9._\-\s]/g, '_')
          .slice(0, 120);
        const id = crypto.randomUUID().replace(/-/g, '');
        const filePath = path.join(MEDIA_DIR, id);

        fs.writeFileSync(filePath, buffer);
        const entry: MediaEntry = {
          id,
          mimeType: rawContentType,
          fileName: safeName,
          filePath,
          size: buffer.length,
          createdAt: Date.now(),
        };
        mediaIndex.set(id, entry);

        if (mediaIndex.size > 150) {
          const oldestKey = mediaIndex.keys().next().value;
          if (oldestKey) {
            const oldest = mediaIndex.get(oldestKey);
            if (oldest && fs.existsSync(oldest.filePath)) {
              fs.unlinkSync(oldest.filePath);
            }
            mediaIndex.delete(oldestKey);
          }
        }

        res.status(201).json({
          id,
          url: `/api/media/${id}`,
          mimeType: rawContentType,
          fileName: safeName,
          size: buffer.length,
        });
      } catch (err) {
        console.error('Media upload failed:', err);
        res.status(500).json({ error: 'Falha ao salvar mídia da sessão.' });
      }
    }
  );

  app.get('/api/media/:id', (req, res) => {
    const id = req.params.id;
    if (!ID_REGEX.test(id)) {
      res.status(400).json({ error: 'Identificador inválido.' });
      return;
    }

    const entry = mediaIndex.get(id);
    if (!entry || !fs.existsSync(entry.filePath)) {
      res.status(404).json({ error: 'Mídia não encontrada nesta sessão.' });
      return;
    }

    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `inline; filename="${entry.fileName.replace(/"/g, '')}"`
    );
    res.setHeader('Cache-Control', 'public, max-age=3600');
    fs.createReadStream(entry.filePath).pipe(res);
  });

  function isSafeExternalHostname(hostname: string): boolean {
    const h = hostname.trim().toLowerCase();
    if (!h) return false;
    if (
      h === 'localhost' ||
      h === '0.0.0.0' ||
      h === '::1' ||
      h === '[::1]' ||
      h.endsWith('.local') ||
      h.endsWith('.internal') ||
      h.startsWith('127.') ||
      h.startsWith('10.') ||
      h.startsWith('192.168.') ||
      h.startsWith('169.254.') ||
      h.startsWith('0.')
    ) {
      return false;
    }
    const m172 = /^172\.(\d+)\./.exec(h);
    if (m172) {
      const oct = Number(m172[1]);
      if (oct >= 16 && oct <= 31) return false;
    }
    if (h.startsWith('[') || h.includes(':')) {
      // Block IPv6 private/link-local/loopback literals
      const stripped = h.replace(/^\[|\]$/g, '');
      if (/^(::1|fe80|fc|fd|::ffff:127\.|::ffff:10\.|::ffff:192\.168\.|::ffff:169\.254\.)/i.test(stripped)) {
        return false;
      }
    }
    return true;
  }

  function extractYouTubeVideoId(parsed: URL): string | null {
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtu.be') {
      const candidate = parsed.pathname.split('/').filter(Boolean)[0] || '';
      return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
      const v = parsed.searchParams.get('v') || '';
      if (/^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
    return null;
  }

  // Safe SSRF-hardened fallback proxy for external images blocked by hotlinking/CORS on player devices
  app.get('/api/proxy-image', async (req, res) => {
    try {
      const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
      if (!rawUrl || rawUrl.length > 1024) {
        res.status(400).json({ error: 'URL inválida.' });
        return;
      }
      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: 'Formato de URL inválido.' });
        return;
      }
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        res.status(400).json({ error: 'Protocolo não permitido.' });
        return;
      }
      if (!isSafeExternalHostname(parsed.hostname)) {
        res.status(400).json({ error: 'Endereço não permitido.' });
        return;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const upstream = await fetch(parsed.toString(), {
          redirect: 'follow',
          signal: controller.signal,
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; FolioVTT/1.0)',
            Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
          },
        });
        if (!upstream.ok) {
          res.status(502).json({ error: 'Não foi possível carregar a imagem externa.' });
          return;
        }
        const finalUrl = new URL(upstream.url || parsed.toString());
        if (!isSafeExternalHostname(finalUrl.hostname)) {
          res.status(400).json({ error: 'Redirecionamento não permitido.' });
          return;
        }
        const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
        if (!contentType.startsWith('image/')) {
          res.status(415).json({ error: 'O link não aponta para uma imagem.' });
          return;
        }
        const arrayBuf = await upstream.arrayBuffer();
        if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 10 * 1024 * 1024) {
          res.status(413).json({ error: 'Imagem externa muito grande.' });
          return;
        }
        res.setHeader('Content-Type', contentType);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(Buffer.from(arrayBuf));
      } finally {
        clearTimeout(timer);
      }
    } catch {
      res.status(502).json({ error: 'Falha ao buscar imagem externa.' });
    }
  });

  // Validate external audio/video/YouTube links safely (SSRF-hardened) and fetch clean metadata
  app.post('/api/resolve-media-link', express.json({ limit: '32kb' }), async (req, res) => {
    try {
      const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!rawUrl || rawUrl.length > 1024) {
        res.status(400).json({ error: 'Informe um link válido (http ou https).' });
        return;
      }

      let parsed: URL;
      try {
        parsed = new URL(rawUrl);
      } catch {
        res.status(400).json({ error: 'Formato de link inválido.' });
        return;
      }

      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        res.status(400).json({ error: 'Apenas links http:// ou https:// são permitidos.' });
        return;
      }
      if (!isSafeExternalHostname(parsed.hostname)) {
        res.status(400).json({ error: 'Endereço não permitido.' });
        return;
      }

      // 1. YouTube audio extraction mode (uses official YouTube oEmbed + browser IFrame Audio-Only API)
      const ytId = extractYouTubeVideoId(parsed);
      if (ytId) {
        let title = `YouTube (${ytId})`;
        const canonical = `https://www.youtube.com/watch?v=${ytId}`;
        try {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 3500);
          const oembedRes = await fetch(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(canonical)}&format=json`,
            { signal: controller.signal }
          );
          clearTimeout(timer);
          if (oembedRes.ok) {
            const meta = (await oembedRes.json()) as { title?: string };
            if (typeof meta.title === 'string' && meta.title.trim()) {
              title = meta.title.trim().slice(0, 96);
            }
          }
        } catch {
          // Keep clean fallback title if oEmbed times out
        }

        res.json({
          sourceType: 'youtube',
          videoId: ytId,
          url: canonical,
          title,
          mediaKind: 'audio',
        });
        return;
      }

      // 2. Direct audio or video link (MP3, WAV, OGG, M4A, MP4, WebM, MOV, etc.)
      const pathnameLower = parsed.pathname.toLowerCase();
      const baseName = decodeURIComponent(parsed.pathname.split('/').filter(Boolean).pop() || '')
        .replace(/\.[^.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim()
        .slice(0, 90);

      const isDirectVideo = /\.(mp4|webm|mov|m4v|ogv)$/i.test(pathnameLower);
      const isDirectAudio = /\.(mp3|wav|ogg|m4a|aac|flac|opus)$/i.test(pathnameLower);

      res.json({
        sourceType: 'url',
        url: parsed.toString(),
        title: baseName || parsed.hostname,
        mediaKind: isDirectVideo ? 'video' : isDirectAudio ? 'audio' : 'audio',
      });
    } catch (err) {
      console.error('Resolve media link failed:', err);
      res.status(500).json({ error: 'Não foi possível validar o link informado.' });
    }
  });

  // AI-Powered PDF -> Automated Modular Character Sheet Parser using free Gemini model (gemini-4-hydrogen)
  app.post(
    '/api/parse-sheet-pdf',
    express.json({ limit: '18mb' }),
    express.raw({ type: 'application/pdf', limit: '12mb' }),
    async (req, res) => {
      try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
          res.status(503).json({
            error:
              'Chave da API Gemini não configurada no ambiente. Verifique o painel Settings > Secrets.',
          });
          return;
        }

        let pdfBuffer: Buffer | null = null;
        let cleanB64 = '';
        let fileName = 'ficha.pdf';
        let clientLines: string[] = [];
        let clientFields: Array<{ label: string; value: string }> = [];

        if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
          const payload = req.body as {
            pdfBase64?: unknown;
            fileName?: unknown;
            extractedLines?: unknown;
            extractedFields?: unknown;
          };
          if (typeof payload.pdfBase64 === 'string' && payload.pdfBase64.trim()) {
            cleanB64 = payload.pdfBase64.replace(/^data:application\/pdf;base64,/i, '').trim();
            const estimatedBytes = Math.ceil((cleanB64.length * 3) / 4);
            if (estimatedBytes > MAX_MEDIA_BYTES) {
              res.status(413).json({ error: 'O PDF ultrapassa o limite de 12 MB.' });
              return;
            }
            pdfBuffer = Buffer.from(cleanB64, 'base64');
          }
          if (typeof payload.fileName === 'string' && payload.fileName.trim()) {
            fileName = payload.fileName.trim().slice(0, 120);
          }
          if (Array.isArray(payload.extractedLines)) {
            clientLines = payload.extractedLines
              .filter((l): l is string => typeof l === 'string' && l.trim().length > 0)
              .slice(0, 350);
          }
          if (Array.isArray(payload.extractedFields)) {
            clientFields = payload.extractedFields
              .filter(
                (f): f is { label: string; value: string } =>
                  Boolean(f && typeof f === 'object' && 'label' in f && 'value' in f)
              )
              .map((f) => ({
                label: String(f.label || '').slice(0, 80),
                value: String(f.value || '').slice(0, 600),
              }))
              .slice(0, 250);
          }
        } else if (Buffer.isBuffer(req.body) && req.body.length > 0) {
          if (req.body.length > MAX_MEDIA_BYTES) {
            res.status(413).json({ error: 'O PDF ultrapassa o limite de 12 MB.' });
            return;
          }
          pdfBuffer = req.body;
          cleanB64 = pdfBuffer.toString('base64');
          const rawFileName = String(req.headers['x-file-name'] || 'ficha.pdf');
          fileName = decodeURIComponent(rawFileName).slice(0, 120);
        }

        if ((!pdfBuffer || pdfBuffer.length === 0) && clientLines.length === 0 && clientFields.length === 0) {
          res.status(400).json({ error: 'Envie um arquivo PDF válido.' });
          return;
        }

        // Also run local text/field pre-extraction on the server if client didn't send lines
        let localFallback: Awaited<ReturnType<typeof parseSheetPdfLocally>> | null = null;
        if (pdfBuffer && pdfBuffer.length > 0) {
          localFallback = await parseSheetPdfLocally(pdfBuffer, fileName).catch(() => null);
        }

        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const supplementaryTextContext: string[] = [
          `Nome do arquivo PDF: ${fileName}`,
        ];
        if (clientFields.length > 0) {
          supplementaryTextContext.push(
            'Campos de formulário (AcroForm) extraídos do PDF:',
            ...clientFields
              .filter((f) => f.value.trim().length > 0)
              .map((f) => `- ${f.label}: ${f.value}`)
          );
        }
        if (clientLines.length > 0) {
          supplementaryTextContext.push(
            'Linhas de texto extraídas do PDF (preservando colunas):',
            ...clientLines
          );
        } else if (localFallback && localFallback.blocks.length > 0) {
          supplementaryTextContext.push(
            `Pré-leitura estrutural (${localFallback.systemName} - ${localFallback.characterName}):`,
            JSON.stringify(localFallback.blocks.slice(0, 80))
          );
        }

        const systemInstruction = [
          'Você é um especialista em RPG de mesa e engenharia de fichas de VTT (Virtual Tabletop).',
          'Sua tarefa é ler a ficha de personagem em PDF anexada (e o texto/campos extraídos) de QUALQUER sistema de RPG (D&D 5e, Ordem Paranormal, Feiticeiros & Maldições / Jujutsu, Tormenta20, Call of Cthulhu, Vampiro: A Máscara, Pathfinder, Cyberpunk RED, GURPS, Savage Worlds ou sistemas próprios/homebrew) e convertê-la sem nenhum erro em blocos interativos editáveis.',
          '',
          'REGRAS OBRIGATÓRIAS PARA NÃO COMETER ERROS:',
          '1. NOMES COMPLETOS (NUNCA CORTE OU ABREVIE): O campo `label` de cada atributo, perícia, recurso ou habilidade DEVE conter o nome completo e exato em português/idioma da ficha (ex: "Técnica Amaldiçoada", "Atletismo", "Acrobacia", "Furtividade", "Prestidigitação", "Intuição", "História", "Investigação", "Medicina", "Memória", "Percepção", "Sobrevivência", " Pontos de Vida"). NUNCA trunque nomes como "Técnica Amald", "At", "Cr".',
          '2. MARCADORES ESCRITOS E PERÍCIAS (CRÍTICO): Fichas escritas ou PDFs frequentemente trazem atributos pessoais e perícias no formato:',
          '   - `História ( ) [Mente] +2` ou `Intuição (x) [Mente] +2` ou `[x] Atletismo (Força) +5` ou `● Furtividade [Agilidade] +4` ou `○ Acrobacia [Agilidade] +4`',
          '   - NUNCA coloque linhas de perícias ou atributos com marcadores `( )`, `(x)`, `[ ]`, `[x]`, `●`, `○` dentro de blocos de `text`!',
          '   - TODA linha que tiver um nome de perícia/atributo, um marcador `( )`/`(x)`/`●`/`○`, uma tag de atributo entre colchetes/parênteses como `[Mente]`/`[Agilidade]`/`[Força]` e um número (`+2`, `+0`, `+4`, `-1`) DEVE ser convertida individualmente em um bloco `type: "attribute"` na seção `"Perícias"` (ou `"Atributos"` se for um atributo base).',
          '   - Quando houver marcador de treino/proficiência na linha: defina `hasMarker: true`, e defina `marked: true` se estiver marcado (`(x)`, `[x]`, `(*)`, `●`, `☑`, `✓`) ou `marked: false` se estiver vazio/desmarcado (`( )`, `[ ]`, `○`, `☐`).',
          '   - Quando houver um atributo-base associado entre colchetes ou parênteses (ex: `[Mente]`, `[Agilidade]`, `[Força]`, `[Corpo]`), extraia apenas o nome do atributo no campo `attrTag` (ex: `"Mente"`, `"Agilidade"`, `"Força"`) e REMOVA o marcador `( )`/`(x)` e `[Mente]` do campo `label` para que o `label` fique limpo apenas com o nome completo da perícia (ex: `label: "História"`, `attrTag: "Mente"`, `hasMarker: true`, `marked: false`, `value: 2`).',
          '3. BARRAS DE RECURSOS (`type: "bar"`, `section: "Recursos"`):',
          '   - Extraia Pontos de Vida (PV / HP), Sanidade (SAN), Pontos de Esforço (PE), Energia Amaldiçoada, Mana (PM), Sorte, Humanidade, etc. com `current` e `max` numéricos corretos.',
          '4. ATRIBUTOS PRINCIPAIS (`type: "attribute"`, `section: "Atributos"`):',
          '   - Extraia os atributos base do sistema (ex: Força, Agilidade, Vigor, Intelecto, Presença, Mente, Corpo, Alma, Sabedoria, Carisma, Destreza, Constituição, etc.) com seu valor ou modificador numérico em `value`.',
          '5. AÇÕES, ARMAS E ATAQUES (`type: "item"`, `section: "Combate"`):',
          '   - Se houver armas, técnicas de ataque ou magias com fórmulas de ataque/dano (ex: "Facão de Açougueiro: 1d20+5, dano 1d8+3"), crie blocos `type: "item"` em `"Combate"` com `formula` (teste de ataque, ex: `"1d20 + 5"`) e `damageFormula` (dano, ex: `"1d8 + 3"`).',
          '   - Valores estáticos de combate como Defesa / CA, Iniciativa ou Deslocamento podem ser `type: "attribute"` na seção `"Combate"`.',
          '6. INVENTÁRIO, HABILIDADES ESPECIAIS E HISTÓRIA (`type: "text"` ou `"callout"`, `section: "Habilidades e Inventário"` ou `"Notas"`):',
          '   - Agrupe itens de inventário reais, descrições de técnicas/habilidades especiais/passivas e notas biográficas em blocos `type: "text"` ou `type: "callout"` bem organizados.',
          '7. FÓRMULAS DE ROLAGEM AUTOMÁTICAS (`diceType` e `formula`):',
          '   - Para sistemas D20 (D&D 5e, Tormenta20, Feiticeiros & Maldições, Pathfinder, etc.): `diceType: "1d20"` e `formula: "1d20 + {<label>}"`.',
          '   - Para Ordem Paranormal: atributos base usam `diceType: "pool_d20"` e `formula: "{<label>}d20kh1"`; perícias usam `diceType: "1d20"` e `formula: "1d20 + {<label>}"`.',
          '   - Para Call of Cthulhu / d100: `diceType: "1d100"` e `formula: "1d100 <= {<label>}"`.',
          '   - Para Vampiro / Storyteller: `diceType: "pool_d10"` e `formula: "{<label>}d10>=6"`.',
        ].join('\n');

        const parts: Array<
          | { inlineData: { mimeType: string; data: string } }
          | { text: string }
        > = [];

        if (cleanB64 && cleanB64.length > 0 && cleanB64.length <= 14 * 1024 * 1024) {
          parts.push({
            inlineData: {
              mimeType: 'application/pdf',
              data: cleanB64,
            },
          });
        }
        parts.push({
          text: [
            'Extraia todos os dados desta ficha de RPG em PDF e retorne estritamente no schema JSON solicitado.',
            ...supplementaryTextContext,
          ].join('\n\n'),
        });

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                systemName: {
                  type: Type.STRING,
                  description: 'Nome do sistema de RPG detectado (ex: D&D 5e, Ordem Paranormal, Feiticeiros & Maldições, Call of Cthulhu, Sistema Próprio).',
                },
                characterName: {
                  type: Type.STRING,
                  description: 'Nome completo do personagem.',
                },
                subtitle: {
                  type: Type.STRING,
                  description: 'Resumo curto de classe, origem, nível, grau ou arquétipo do personagem.',
                },
                blocks: {
                  type: Type.ARRAY,
                  description: 'Lista completa de blocos interativos da ficha.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        description: 'Tipo do bloco: "bar", "attribute", "item", "counter", "text" ou "callout".',
                      },
                      section: {
                        type: Type.STRING,
                        description: 'Nome da aba/seção: "Recursos", "Atributos", "Perícias", "Combate", "Habilidades e Inventário" ou "Notas".',
                      },
                      label: {
                        type: Type.STRING,
                        description: 'Nome COMPLETO e sem abreviações do atributo, perícia, barra, item ou seção de texto (sem os marcadores (x)/( ) e sem a tag [Atributo]).',
                      },
                      current: {
                        type: Type.NUMBER,
                        description: 'Valor atual para blocos do tipo "bar".',
                      },
                      max: {
                        type: Type.NUMBER,
                        description: 'Valor máximo para blocos do tipo "bar".',
                      },
                      value: {
                        type: Type.NUMBER,
                        description: 'Modificador ou valor numérico para blocos do tipo "attribute" (ex: 5, 2, 0, -1).',
                      },
                      hasMarker: {
                        type: Type.BOOLEAN,
                        description: 'True se a perícia/atributo possui marcador de treino/proficiência na ficha como (x), ( ), [x], [ ], ● ou ○.',
                      },
                      marked: {
                        type: Type.BOOLEAN,
                        description: 'True se o marcador estiver preenchido/treinado ((x), [x], ●, ☑); False se estiver desmarcado (( ), [ ], ○, ☐).',
                      },
                      attrTag: {
                        type: Type.STRING,
                        description: 'Atributo base associado entre colchetes/parênteses na perícia (ex: "Mente", "Agilidade", "Força", "Corpo"), sem colchetes.',
                      },
                      diceType: {
                        type: Type.STRING,
                        description: 'Dado base: "1d20", "pool_d20", "1d100", "pool_d10", "2d6" ou "1d6".',
                      },
                      formula: {
                        type: Type.STRING,
                        description: 'Fórmula de rolagem clicável (ex: "1d20 + {Técnica Amaldiçoada}" ou "1d20 + 5").',
                      },
                      damageFormula: {
                        type: Type.STRING,
                        description: 'Fórmula de dano para blocos do tipo "item" (ex: "1d8 + 3").',
                      },
                      count: {
                        type: Type.NUMBER,
                        description: 'Valor atual para blocos do tipo "counter".',
                      },
                      maxCount: {
                        type: Type.NUMBER,
                        description: 'Valor máximo para blocos do tipo "counter".',
                      },
                      text: {
                        type: Type.STRING,
                        description: 'Conteúdo de texto completo para blocos "text", "callout" ou descrição de "item".',
                      },
                    },
                    required: ['type', 'section', 'label'],
                  },
                },
              },
              required: ['systemName', 'characterName', 'subtitle', 'blocks'],
            },
          },
        });

        const rawJson = (response.text ?? '').trim();
        let aiParsed: {
          systemName?: string;
          characterName?: string;
          subtitle?: string;
          blocks?: Array<{
            type?: string;
            section?: string;
            label?: string;
            current?: number;
            max?: number;
            value?: number;
            hasMarker?: boolean;
            marked?: boolean;
            attrTag?: string;
            diceType?: string;
            formula?: string;
            damageFormula?: string;
            count?: number;
            maxCount?: number;
            text?: string;
          }>;
        };

        try {
          aiParsed = JSON.parse(rawJson);
        } catch {
          res.status(502).json({
            error: 'A resposta do Gemini não pôde ser interpretada como JSON. Tente novamente.',
          });
          return;
        }

        const ts = Date.now().toString(36);
        const rawBlocks = Array.isArray(aiParsed.blocks) ? aiParsed.blocks : [];

        const chooseBarColor = (lbl: string): string => {
          const norm = lbl.toLowerCase();
          if (/vida|hp|pv|vital|sangue/.test(norm)) return '#8f2d2d';
          if (/san|mana|pm|esfor|pe| amaldi|energia|mente|vontade/.test(norm)) return '#34517a';
          return '#7a5a26';
        };

        const sanitizedBlocks = rawBlocks
          .map((b, idx) => {
            const rawType = String(b.type || 'attribute').toLowerCase();
            const validType = (
              ['bar', 'attribute', 'item', 'counter', 'text', 'callout'].includes(rawType)
                ? rawType
                : 'attribute'
            ) as 'bar' | 'attribute' | 'item' | 'counter' | 'text' | 'callout';

            // Clean any leftover ( ) / (x) or [Attr] from label if the model left them in
            let cleanLabel = String(b.label || '').trim();
            let inferredMarked: boolean | undefined = b.hasMarker
              ? Boolean(b.marked)
              : typeof b.marked === 'boolean' && b.hasMarker !== false
                ? b.marked
                : undefined;
            let inferredAttrTag =
              typeof b.attrTag === 'string' && b.attrTag.trim()
                ? b.attrTag.replace(/^\[|\]$|^\(|\)$/g, '').trim()
                : undefined;

            if (validType === 'attribute') {
              if (/(\(\s*[xXvV*•✓✔+]\s*\)|\[\s*[xXvV*•✓✔+]\s*\])/.test(cleanLabel)) {
                inferredMarked = true;
                cleanLabel = cleanLabel
                  .replace(/(\(\s*[xXvV*•✓✔+]\s*\)|\[\s*[xXvV*•✓✔+]\s*\])/g, ' ')
                  .trim();
              } else if (/(\(\s*\)|\[\s*\])/.test(cleanLabel)) {
                inferredMarked = false;
                cleanLabel = cleanLabel.replace(/(\(\s*\)|\[\s*\])/g, ' ').trim();
              }
              const tagInLabel = /\[([A-Za-zÀ-ÖØ-öø-ÿ]{2,18})\]/.exec(cleanLabel);
              if (tagInLabel) {
                if (!inferredAttrTag) inferredAttrTag = tagInLabel[1].trim();
                cleanLabel = cleanLabel.replace(/\[[A-Za-zÀ-ÖØ-öø-ÿ]{2,18}\]/g, ' ').trim();
              }
              cleanLabel = cleanLabel.replace(/\s+[+-]?\d{1,3}%?\s*$/, '').replace(/\s+/g, ' ').trim();
            }

            if (!cleanLabel) return null;

            const section = String(
              b.section ||
                (validType === 'bar' || validType === 'counter'
                  ? 'Recursos'
                  : validType === 'item'
                    ? 'Combate'
                    : validType === 'text' || validType === 'callout'
                      ? 'Habilidades e Inventário'
                      : 'Perícias')
            ).trim();

            const id = `gemblk_${ts}_${idx}`;

            if (validType === 'bar') {
              const max = Math.max(1, Math.round(Number(b.max ?? b.current ?? 10) || 10));
              const current = Math.round(Number(b.current ?? max) || 0);
              return {
                id,
                type: 'bar' as const,
                section,
                label: cleanLabel,
                current,
                max,
                barColor: chooseBarColor(cleanLabel),
              };
            }

            if (validType === 'counter') {
              const count = Math.max(0, Math.min(20, Math.round(Number(b.count ?? 0) || 0)));
              const maxCount = Math.max(1, Math.min(20, Math.round(Number(b.maxCount ?? Math.max(5, count)) || 5)));
              return {
                id,
                type: 'counter' as const,
                section,
                label: cleanLabel,
                count,
                maxCount,
              };
            }

            if (validType === 'item') {
              const diceType = typeof b.diceType === 'string' && b.diceType.trim() ? b.diceType.trim() : '1d20';
              const formula =
                typeof b.formula === 'string' && b.formula.trim()
                  ? b.formula.trim()
                  : '1d20';
              const damageFormula =
                typeof b.damageFormula === 'string' && b.damageFormula.trim()
                  ? b.damageFormula.trim()
                  : undefined;
              return {
                id,
                type: 'item' as const,
                section,
                label: cleanLabel,
                diceType,
                formula,
                ...(damageFormula ? { damageLabel: 'Dano', damageFormula } : {}),
                ...(typeof b.text === 'string' && b.text.trim() ? { text: b.text.trim() } : {}),
              };
            }

            if (validType === 'text' || validType === 'callout') {
              const textContent = typeof b.text === 'string' ? b.text.trim() : '';
              if (!textContent) return null;
              return {
                id,
                type: validType,
                section,
                label: cleanLabel,
                text: textContent.slice(0, 3500),
                ...(validType === 'callout' ? { calloutTone: 'amber' as const } : {}),
              };
            }

            // Default: 'attribute'
            const valNum = Number.isFinite(Number(b.value)) ? Number(b.value) : 0;
            const diceType =
              typeof b.diceType === 'string' && b.diceType.trim() ? b.diceType.trim() : '1d20';
            const formula =
              typeof b.formula === 'string' && b.formula.trim()
                ? b.formula.trim()
                : diceType === '1d100'
                  ? `1d100 <= {${cleanLabel}}`
                  : diceType === 'pool_d20'
                    ? `{${cleanLabel}}d20kh1`
                    : diceType === 'pool_d10'
                      ? `{${cleanLabel}}d10>=6`
                      : `1d20 + {${cleanLabel}}`;

            return {
              id,
              type: 'attribute' as const,
              section,
              label: cleanLabel,
              value: valNum,
              diceType,
              formula,
              ...(inferredMarked !== undefined ? { marked: inferredMarked } : {}),
              ...(inferredAttrTag ? { attrTag: inferredAttrTag } : {}),
            };
          })
          .filter((blk): blk is NonNullable<typeof blk> => blk !== null);

        const cleanFileTitle = fileName
          .replace(/\.pdf$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim();

        res.json({
          systemName:
            (typeof aiParsed.systemName === 'string' && aiParsed.systemName.trim()) ||
            localFallback?.systemName ||
            'Sistema do PDF',
          characterName:
            (typeof aiParsed.characterName === 'string' && aiParsed.characterName.trim()) ||
            localFallback?.characterName ||
            cleanFileTitle ||
            'Personagem PDF',
          subtitle:
            (typeof aiParsed.subtitle === 'string' && aiParsed.subtitle.trim()) ||
            localFallback?.subtitle ||
            '',
          blocks:
            sanitizedBlocks.length > 0
              ? sanitizedBlocks
              : localFallback?.blocks || [],
        });
      } catch (err) {
        console.error('Gemini PDF sheet parse failed:', err);
        const message =
          err instanceof Error ? err.message : 'Erro ao interpretar o PDF da ficha com Gemini.';
        res.status(500).json({ error: `Falha ao ler PDF com Gemini: ${message}` });
      }
    }
  );

  // Experimental: AI-assisted Tactical Map Auto-Wall Detection (Gemini Vision)
  app.post(
    '/api/detect-tactical-walls',
    express.json({ limit: '10mb' }),
    async (req, res) => {
      try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
          res.status(503).json({
            error:
              'Chave da API Gemini não configurada no ambiente (Settings > Secrets).',
          });
          return;
        }

        const body = req.body as {
          imageBase64?: unknown;
          mimeType?: unknown;
        };
        const rawB64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
        const mimeType =
          typeof body?.mimeType === 'string' &&
          ['image/jpeg', 'image/png', 'image/webp'].includes(body.mimeType.toLowerCase())
            ? body.mimeType.toLowerCase()
            : 'image/jpeg';

        if (!rawB64 || rawB64.length > 9 * 1024 * 1024) {
          res.status(400).json({ error: 'Imagem do mapa inválida ou muito grande.' });
          return;
        }

        const cleanB64 = rawB64.replace(/^data:image\/[a-z+.-]+;base64,/i, '');
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: {
            headers: {
              'User-Agent': 'aistudio-build',
            },
          },
        });

        const prompt = [
          'Analyze this image for a tabletop RPG virtual tabletop (VTT) dynamic line-of-sight wall system.',
          'Step 1: Determine if this image is a top-down / overhead tactical battlemap or floorplan (dungeon, building interior, cave corridors, tavern layout, ship deck, streets).',
          'Set isTacticalMap=false if it is a landscape painting, first-person view, character portrait, isometric non-map illustration, or blank texture without clear walkable rooms/walls.',
          'Step 2: If isTacticalMap=true, output a CLEAN, SIMPLIFIED base of structural line-of-sight walls and obvious doors.',
          'Coordinate system: x and y are integers from 0 to 1000 where (0,0) is top-left and (1000,1000) is bottom-right of the image.',
          'Rules for walls:',
          '- Trace the main solid walls (outer building walls, room dividers, cavern rock faces, thick columns) that block vision.',
          '- Mark clear doorway openings with kind="door" and solid walls with kind="wall".',
          '- Keep it SIMPLE and clean: merge straight collinear wall runs into single segments, connect wall corners neatly at matching endpoints, and return roughly 8 to 80 high-value segments.',
          '- Ignore floor tiles, tactical grid lines, chairs, tables, carpets, beds, rugs, crates, torches, and small decorative props.',
          'Respond strictly in the JSON schema, with reason written concisely in Portuguese (pt-BR).',
        ].join('\n');

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: cleanB64,
                },
              },
              { text: prompt },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                isTacticalMap: {
                  type: Type.BOOLEAN,
                  description: 'True only if the image is a top-down tactical RPG map or floorplan.',
                },
                reason: {
                  type: Type.STRING,
                  description: 'Short Portuguese explanation of what was identified on the map.',
                },
                walls: {
                  type: Type.ARRAY,
                  description: 'Simplified structural wall and door line segments in 0..1000 normalized coordinates.',
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      x1: { type: Type.NUMBER },
                      y1: { type: Type.NUMBER },
                      x2: { type: Type.NUMBER },
                      y2: { type: Type.NUMBER },
                      kind: {
                        type: Type.STRING,
                        description: 'Either "wall" or "door".',
                      },
                    },
                    required: ['x1', 'y1', 'x2', 'y2', 'kind'],
                  },
                },
              },
              required: ['isTacticalMap', 'reason', 'walls'],
            },
          },
        });

        const rawJson = (response.text ?? '').trim();
        let parsed: {
          isTacticalMap?: boolean;
          reason?: string;
          walls?: Array<{ x1: number; y1: number; x2: number; y2: number; kind?: string }>;
        };
        try {
          parsed = JSON.parse(rawJson);
        } catch {
          res.status(502).json({ error: 'Resposta inválida da análise de mapa. Tente novamente.' });
          return;
        }

        const isTacticalMap = Boolean(parsed.isTacticalMap);
        const reason = typeof parsed.reason === 'string' ? parsed.reason.trim().slice(0, 240) : '';

        if (!isTacticalMap) {
          res.json({
            isTacticalMap: false,
            reason:
              reason ||
              'A imagem não parece ser um mapa tático visto de cima com paredes bem definidas.',
            walls: [],
          });
          return;
        }

        // Normalize 0..1000 -> 0..1, drop degenerate micro-segments, and snap nearby corners cleanly
        const normalized = (Array.isArray(parsed.walls) ? parsed.walls : [])
          .map((w) => {
            const x1 = Math.max(0, Math.min(1000, Number(w.x1) || 0)) / 1000;
            const y1 = Math.max(0, Math.min(1000, Number(w.y1) || 0)) / 1000;
            const x2 = Math.max(0, Math.min(1000, Number(w.x2) || 0)) / 1000;
            const y2 = Math.max(0, Math.min(1000, Number(w.y2) || 0)) / 1000;
            return {
              x1,
              y1,
              x2,
              y2,
              kind: w.kind === 'door' ? ('door' as const) : ('wall' as const),
            };
          })
          .filter((w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1) >= 0.015)
          .slice(0, 140);

        // Snap endpoints within 1.4% of each other so room corners seal without light leaks
        const SNAP_DIST = 0.014;
        const anchors: Array<{ x: number; y: number }> = [];
        const snapPt = (x: number, y: number) => {
          for (const a of anchors) {
            if (Math.hypot(a.x - x, a.y - y) <= SNAP_DIST) {
              return { x: a.x, y: a.y };
            }
          }
          const pt = {
            x: Math.round(x * 1000) / 1000,
            y: Math.round(y * 1000) / 1000,
          };
          anchors.push(pt);
          return pt;
        };

        const cleanedWalls = normalized
          .map((w) => {
            const p1 = snapPt(w.x1, w.y1);
            const p2 = snapPt(w.x2, w.y2);
            return {
              x1: p1.x,
              y1: p1.y,
              x2: p2.x,
              y2: p2.y,
              kind: w.kind,
            };
          })
          .filter((w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1) >= 0.015);

        res.json({
          isTacticalMap: true,
          reason:
            reason ||
            `${cleanedWalls.length} segmento(s) estruturais detectados no mapa tático.`,
          walls: cleanedWalls,
        });
      } catch (err) {
        console.error('Detect tactical walls failed:', err);
        const msg = err instanceof Error ? err.message : 'Erro ao analisar o mapa tático.';
        res.status(500).json({ error: `Falha na análise de muros: ${msg}` });
      }
    }
  );

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Folio VTT server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
