import type { SheetBlock } from '../types/vtt';
import tavernSceneImg from '../assets/images/scene_tavern_facade_1795656812379.jpg';
import tacticalCryptImg from '../assets/images/scene_tactical_crypt_1795656813259.jpg';
import rainyOfficeImg from '../assets/images/scene_rainy_office_1795656815931.jpg';
import waxLetterImg from '../assets/images/handout_wax_letter_1795656818133.jpg';
import npcArchivistImg from '../assets/images/handout_npc_archivist_1795656818200.jpg';

export const STARTER_ASSETS = {
  tavernScene: tavernSceneImg,
  tacticalCrypt: tacticalCryptImg,
  rainyOffice: rainyOfficeImg,
  waxLetter: waxLetterImg,
  npcArchivist: npcArchivistImg,
} as const;

// Maps legacy raw source paths previously saved in Firestore campaigns to Vite-bundled production URLs
export const STARTER_ASSET_LEGACY_MAP: Record<string, string> = {
  'scene_tavern_facade_1795656812379.jpg': tavernSceneImg,
  'scene_tactical_crypt_1795656813259.jpg': tacticalCryptImg,
  'scene_rainy_office_1795656815931.jpg': rainyOfficeImg,
  'handout_wax_letter_1795656818133.jpg': waxLetterImg,
  'handout_npc_archivist_1795656818200.jpg': npcArchivistImg,
};

export const DEFAULT_WIKI_FOLDERS = ['NPCs', 'Locais', 'Pistas', 'Sessões'] as const;

export function createBlankSheetBlocks(): SheetBlock[] {
  return [
    {
      id: `blk_${Date.now().toString(36)}_1`,
      type: 'bar',
      section: 'Recursos',
      label: 'Vida',
      current: 10,
      max: 10,
      barColor: '#8f2d2d',
    },
    {
      id: `blk_${Date.now().toString(36)}_2`,
      type: 'attribute',
      section: 'Atributos',
      label: 'Atributo Principal',
      value: 2,
      formula: '1d20 + {Atributo Principal}',
    },
    {
      id: `blk_${Date.now().toString(36)}_3`,
      type: 'text',
      section: 'Notas',
      label: 'Anotações e Equipamentos',
      text: '',
    },
  ];
}
