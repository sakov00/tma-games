import type { Env } from './telegram';

export interface Game {
 id: string;
 name: string;
 icon: string;
 enabled: boolean;
 access: 'free' | 'premium';
 level: 1 | 2 | 3;
 sounds: readonly string[];
 age: 'under10' | '10plus';
 cover: string;
 description: string;
 direction?: string;
}

// The server decides access; the same catalog is returned to the frontend.
export const games: readonly Game[] = [
 { id: 'sound-hunt', age: 'under10', cover: 'тигр', name: 'Охота за звуком', icon: '🔎', enabled: true, access: 'free', level: 1, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Найди слова с выбранной буквой и проговори их.' },
 { id: 'sound-train', age: 'under10', cover: 'поезд', name: 'Звуковой поезд', icon: '🚂', enabled: true, access: 'free', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Определи место выбранной буквы в слове.' },
 { id: 'phrase-builder', age: '10plus', cover: 'книга', name: 'Собери предложение', icon: '🧩', enabled: true, access: 'free', level: 3, sounds: ['С'], description: 'Составь короткие предложения и проговори их.' },
 { id: 'syllable-garden', age: 'under10', cover: 'цветок', name: 'Слоговый сад', icon: '🌱', enabled: true, access: 'premium', level: 1, sounds: ['Р','Л'], description: 'Подбери слог и вырасти цветок.' },
 { id: 'sound-compare', age: 'under10', cover: 'шарф', name: 'Р или Л?', icon: '🎈', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л'], description: 'Различай близкие по звучанию слова.' },
 { id: 'sound-memory', age: 'under10', cover: 'шишка', name: 'Звуковые пары', icon: '🧠', enabled: true, access: 'premium', level: 3, sounds: ['С','Ш'], description: 'Открывай карточки и находи пары слов.' },
 { id: 'first-letter', age: 'under10', cover: 'яблоко', name: 'Первая буква', icon: '🔤', enabled: true, access: 'premium', level: 1, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Выбери первую букву слова или названия картинки.' },
 { id: 'last-letter', age: 'under10', cover: 'карандаш', name: 'Последняя буква', icon: '🚩', enabled: true, access: 'premium', level: 1, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Определи последнюю букву слова.' },
 { id: 'syllable-count', age: 'under10', cover: 'ракета', name: 'Слогомёт', icon: '🥁', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Посчитай слоги в слове по гласным.' },
 { id: 'letter-count', age: 'under10', cover: 'книга', name: 'Сколько букв?', icon: '🔢', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Посчитай буквы в слове.' },
 { id: 'odd-one', age: 'under10', cover: 'груша', name: 'Что лишнее?', icon: '🧺', enabled: true, access: 'premium', level: 3, sounds: [], description: 'Найди лишнее слово среди предметов одной категории.' },
 { id: 'opposites', age: '10plus', cover: 'солнце', name: 'Наоборот', icon: '↔️', enabled: true, access: 'premium', level: 3, sounds: [], description: 'Подбери слово с противоположным значением.' },
 { id: 'picture-match', name: 'Картинка и слово', icon: '🖼️', enabled: true, access: 'free', level: 1, age: 'under10', cover: 'яблоко', sounds: [], description: 'Найди название изображённого предмета.' },
 { id: 'meaning-detective', name: 'Детектив значений', icon: '🔎', enabled: true, access: 'free', level: 2, age: '10plus', cover: 'книга', sounds: [], description: 'Узнай слово по его определению.' },
 { id: 'logic-chain', name: 'Логическая цепочка', icon: '🧩', enabled: true, access: 'free', level: 3, age: '10plus', cover: 'звезда', sounds: [], description: 'Продолжи закономерность.' },
 { id: 'color-basket', name: 'Цветные корзинки', icon: '🎨', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'вишня', sounds: [], description: 'Распредели цветные предметы по цвету.' },
 { id: 'animal-home', name: 'Кто где живёт?', icon: '🏡', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'лиса', sounds: [], description: 'Подбери жилище животного.' },
 { id: 'count-pictures', name: 'Посчитай картинки', icon: '🔢', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'груша', sounds: [], description: 'Посчитай предметы на поле.' },
 { id: 'alphabet-order', name: 'Алфавитный порядок', icon: '🔤', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Выбери слово, которое идёт первым в алфавите.' },
 { id: 'vowel-count', name: 'Охота за гласными', icon: '🔠', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'книга', sounds: [], description: 'Посчитай гласные в слове.' },
 { id: 'consonant-count', name: 'Согласные под лупой', icon: '🔍', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Посчитай согласные буквы.' },
 { id: 'word-category', name: 'Словарный навигатор', icon: '🗂️', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'рюкзак', sounds: [], description: 'Определи тематическую группу слова.' },
 { id: 'word-length', name: 'Длиннее или короче', icon: '📏', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Сравни количество букв в словах.' },
 { id: 'missing-vowel', name: 'Пропавшая гласная', icon: '✏️', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Восстанови гласную в слове по подсказке.' },
 { id: 'sound-pairs', name: 'Звуковые близнецы', icon: '👂', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'мышь', sounds: [], description: 'Различай близкие буквы в словах.' },
 { id: 'shape-match', name: 'Мастерская форм', icon: '🔷', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'звезда', sounds: [], description: 'Найди фигуру заданной формы.' },
 { id: 'picture-sequence', name: 'Повтори ряд', icon: '🧠', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'поезд', sounds: [], description: 'Восстанови ряд картинок по образцу.' },
 { id: 'synonym-search', name: 'Поиск синонимов', icon: '💬', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'книга', sounds: [], description: 'Подбери близкое по смыслу слово.' },
 { id: 'word-relation', name: 'Словесные пары', icon: '🔗', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'ложка', sounds: [], description: 'Выбери слово с такой же смысловой связью.' },
 { id: 'odd-letter', name: 'Лишняя буква', icon: '🔡', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'карандаш', sounds: [], description: 'Найди букву, которой нет в исходном слове.' },
 { id: 'word-builder', name: 'Конструктор слов', icon: '🧱', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'машина', sounds: [], description: 'Собери слово из перемешанных букв.' },
 { id: 'plural-choice', name: 'Один и много', icon: '👥', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'груша', sounds: [], description: 'Выбери правильную форму множественного числа.' },
 { id: 'word-position', name: 'Позиция в слове', icon: '🎯', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'ракета', sounds: [], description: 'Определи порядковый номер буквы.' },
 { id: 'pattern-pictures', name: 'Узор из картинок', icon: '🌈', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'цветок', sounds: [], description: 'Продолжи чередование предметов.' },
 { id: 'match-category', name: 'Разложи по полочкам', icon: '🧺', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'чашка', sounds: [], description: 'Найди предмет нужной группы.' },
 { id: 'animal-pairs', name: 'Найди детёныша', icon: '🐾', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'корова', sounds: [], description: 'Соедини животное с названием детёныша.' },
 { id: 'what-changed', name: 'Что исчезло?', icon: '✨', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'звезда', sounds: [], description: 'Сравни два ряда и найди исчезнувший предмет.' },
 { id: 'sentence-fix', name: 'Редактор предложений', icon: '📝', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'книга', sounds: [], description: 'Выбери грамматически правильное предложение.' },
 { id: 'analogy-master', name: 'Мастер аналогий', icon: '🧠', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'сова', sounds: [], description: 'Заверши словесную аналогию.' },
 { id: 'phrase-order', name: 'Порядок событий', icon: '📚', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'поезд', sounds: [], description: 'Восстанови логический порядок действий.' },
 { id: 'word-composition', name: 'Слово и слоги', icon: '🧩', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'ракета', sounds: [], description: 'Собери слово из слогов.' },
 { id: 'logic-statements', name: 'Верно или неверно', icon: '💡', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'солнце', sounds: [], description: 'Выбери утверждение, которое соответствует фактам.' },
 { id: 'harvest', name: 'Собери урожай', icon: '✦', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'яблоко', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Зоопарк слов: перенеси картинку с нужной буквой в корзину.', direction: 'sounds' },
 { id: 'fishing', name: 'Весёлая рыбалка', icon: '✦', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'рыба', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Поймай слово с выбранной буквой.', direction: 'sounds' },
 { id: 'bridge', name: 'Построй мост', icon: '✦', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'шишка', sounds: [], description: 'Собери слово из слогов и построй мост.', direction: 'reading' },
 { id: 'story-doctor', name: 'Лесная клиника', icon: '✦', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'лиса', sounds: [], description: 'Подбери действие или предмет по ситуации.', direction: 'speech' },
 { id: 'treasure', name: 'Поиск сокровищ', icon: '✦', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'звезда', sounds: [], description: 'Продолжай узоры и открывай путь к сокровищу.', direction: 'cognition' },
 { id: 'sound-delivery', name: 'Звуковая доставка', icon: '✦', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'машина', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Сортируй грузы по целевой букве.', direction: 'sounds' },
 { id: 'sound-lab', name: 'Лаборатория звуков', icon: '✦', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'шарф', sounds: ["С","Ш","З","Ж"], description: 'Прослушай слово и выбери букву; доступна текстовая подсказка.', direction: 'hearing' },
 { id: 'sound-balloons', name: 'Воздушные слова', icon: '✦', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'солнце', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Лови шарики с нужной буквой.', direction: 'sounds' },
 { id: 'syllable-castle', name: 'Слоговый замок', icon: '✦', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'книга', sounds: [], description: 'Строй замок из слогов.', direction: 'reading' },
 { id: 'word-market', name: 'Рынок слов', icon: '✦', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'груша', sounds: [], description: 'Разложи слова по смысловым группам.', direction: 'lexicon' },
 { id: 'preposition-room', name: 'Где игрушка?', icon: '✦', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'чашка', sounds: [], description: 'Выбери предлог, подходящий к ситуации.', direction: 'grammar' },
 { id: 'opposite-gates', name: 'Ворота противоположностей', icon: '✦', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'солнце', sounds: [], description: 'Находи антонимы и открывай ворота.', direction: 'lexicon' },
 { id: 'sound-ladder', name: 'Лестница звуков', icon: '✦', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'ракета', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Определи место выбранной буквы в слове.', direction: 'sounds' },
 { id: 'sentence-garden', name: 'Сад предложений', icon: '✦', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'цветок', sounds: [], description: 'Собери предложение из перемешанных слов.', direction: 'speech' },
 { id: 'story-path', name: 'Дорожка рассказа', icon: '✦', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'книга', sounds: [], description: 'Восстанови последовательность событий.', direction: 'speech' },
 { id: 'letter-workshop', name: 'Мастерская букв', icon: '✦', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'карандаш', sounds: [], description: 'Собери слово из букв.', direction: 'reading' },
 { id: 'memory-island', name: 'Остров памяти', icon: '✦', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'сова', sounds: [], description: 'Найди пары предметов на острове.', direction: 'cognition' },
 { id: 'logic-quest', name: 'Логический квест', icon: '✦', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'звезда', sounds: [], description: 'Продолжай закономерности и открывай сундук.', direction: 'cognition' },
];

export async function catalogWithLikes(env: Env,id:number) {
 const {results} = await env.DB.prepare('SELECT game_id, COUNT(*) AS likes, MAX(CASE WHEN telegram_id=? THEN 1 ELSE 0 END) AS liked FROM game_likes GROUP BY game_id').bind(id).all<{game_id:string;likes:number;liked:number}>();
 const byId = new Map(results.map(row=>[row.game_id,row]));
 return games.map(game=>({...game,...gameMetadata(game),likes:byId.get(game.id)?.likes ?? 0,liked:byId.get(game.id)?.liked === 1}));
}

export function gameMetadata(game:Game){
 const groups:Record<string,string[]>={sounds:['sound-hunt','sound-train','syllable-garden','sound-memory'],contrast:['sound-compare','sound-pairs'],phonemic:['first-letter','last-letter','word-position','syllable-count','letter-count','vowel-count','consonant-count'],grammar:['plural-choice','sentence-fix'],speech:['phrase-builder','phrase-order'],reading:['alphabet-order','missing-vowel','odd-letter','word-builder','word-composition'],cognition:['logic-chain','color-basket','count-pictures','shape-match','picture-sequence','pattern-pictures','what-changed','logic-statements'],lexicon:['odd-one','opposites','picture-match','meaning-detective','animal-home','word-category','word-length','synonym-search','word-relation','match-category','animal-pairs','analogy-master']};
 const direction=game.direction||Object.keys(groups).find(k=>groups[k].includes(game.id))||'lexicon';
 const preschool=['sound-hunt','picture-match','color-basket','animal-home','count-pictures','shape-match','match-category','animal-pairs','harvest','fishing','sound-balloons','sound-delivery','memory-island','treasure','story-doctor','picture-sequence','pattern-pictures','what-changed'];
 return {direction,ageBands:game.age==='10plus'?['10plus']:preschool.includes(game.id)?['3-5','6-7','8-10']:['6-7','8-10']};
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
