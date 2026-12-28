import type { Env } from './telegram';

export interface Game {
 id: string;
 name: string;
 icon: string;
 enabled: boolean;
 access: 'free' | 'premium';
 level: 1 | 2 | 3;
 sounds: readonly string[];
 description: string;
}

// The server decides access; the same catalog is returned to the frontend.
export const games: readonly Game[] = [
 { id: 'sound-hunt', name: 'Охота за звуком', icon: '🔎', enabled: true, access: 'free', level: 1, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Найди слова с выбранной буквой и проговори их.' },
 { id: 'sound-train', name: 'Звуковой поезд', icon: '🚂', enabled: true, access: 'free', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Определи место выбранной буквы в слове.' },
 { id: 'phrase-builder', name: 'Собери предложение', icon: '🧩', enabled: true, access: 'free', level: 3, sounds: ['С'], description: 'Составь короткие предложения и проговори их.' },
 { id: 'syllable-garden', name: 'Слоговый сад', icon: '🌱', enabled: true, access: 'premium', level: 1, sounds: ['Р','Л'], description: 'Подбери слог и вырасти цветок.' },
 { id: 'sound-compare', name: 'Р или Л?', icon: '🎈', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л'], description: 'Различай близкие по звучанию слова.' },
 { id: 'sound-memory', name: 'Звуковые пары', icon: '🧠', enabled: true, access: 'premium', level: 3, sounds: ['С','Ш'], description: 'Открывай карточки и находи пары слов.' },
 { id: 'first-letter', name: 'Первая буква', icon: '🔤', enabled: true, access: 'premium', level: 1, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Выбери первую букву слова или названия картинки.' },
 { id: 'last-letter', name: 'Последняя буква', icon: '🚩', enabled: true, access: 'premium', level: 1, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Определи последнюю букву слова.' },
 { id: 'syllable-count', name: 'Слогомёт', icon: '🥁', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Посчитай слоги в слове по гласным.' },
 { id: 'letter-count', name: 'Сколько букв?', icon: '🔢', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Посчитай буквы в слове.' },
 { id: 'odd-one', name: 'Что лишнее?', icon: '🧺', enabled: true, access: 'premium', level: 3, sounds: [], description: 'Найди лишнее слово среди предметов одной категории.' },
 { id: 'opposites', name: 'Наоборот', icon: '↔️', enabled: true, access: 'premium', level: 3, sounds: [], description: 'Подбери слово с противоположным значением.' },
];

export async function catalogWithLikes(env: Env,id:number) {
 const {results} = await env.DB.prepare('SELECT game_id, COUNT(*) AS likes, MAX(CASE WHEN telegram_id=? THEN 1 ELSE 0 END) AS liked FROM game_likes GROUP BY game_id').bind(id).all<{game_id:string;likes:number;liked:number}>();
 const byId = new Map(results.map(row=>[row.game_id,row]));
 return games.map(game=>({...game,likes:byId.get(game.id)?.likes ?? 0,liked:byId.get(game.id)?.liked === 1}));
}

export function gameFromPath(pathname: string): Game | undefined {
 if (!pathname.startsWith('/games/')) return undefined;
 try {
  const parts = pathname.slice('/games/'.length).split('/').map(decodeURIComponent);
  // Reject ambiguous paths, including encoded separators and double encoding.
  if (parts.some(part => part === '.' || part === '..' || /[\\/%\x00-\x1f]/.test(part))) return undefined;
  return games.find(game => game.enabled && game.id === parts[0]);
 } catch {
  return undefined;
 }
}
