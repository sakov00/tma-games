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
 { id: 'sound-hunt', name: 'Охота за звуком', icon: '🔎', enabled: true, access: 'free', level: 1, sounds: ['Р'], description: 'Найди слова со звуком Р.' },
 { id: 'sound-train', name: 'Звуковой поезд', icon: '🚂', enabled: true, access: 'free', level: 2, sounds: ['Л'], description: 'Определи место звука Л в слове.' },
 { id: 'phrase-builder', name: 'Собери предложение', icon: '🧩', enabled: true, access: 'free', level: 3, sounds: ['С'], description: 'Составь короткие предложения и проговори их.' },
 { id: 'syllable-garden', name: 'Слоговый сад', icon: '🌱', enabled: true, access: 'premium', level: 1, sounds: ['Р','Л'], description: 'Подбери слог и вырасти цветок.' },
 { id: 'sound-compare', name: 'Р или Л?', icon: '🎈', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л'], description: 'Различай близкие по звучанию слова.' },
 { id: 'sound-memory', name: 'Звуковые пары', icon: '🧠', enabled: true, access: 'premium', level: 3, sounds: ['С','Ш'], description: 'Открывай карточки и находи пары слов.' },
];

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
