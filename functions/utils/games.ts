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
 { id: 'syllable-count', age: 'under10', cover: 'ракета', name: 'Слогомёт', icon: '🥁', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Построй башню из стольких кубиков, сколько слогов в слове.' },
 { id: 'letter-count', age: 'under10', cover: 'книга', name: 'Сколько букв?', icon: '🔢', enabled: true, access: 'premium', level: 2, sounds: ['Р','Л','С','Ш','З','Ж','Ч','Ц'], description: 'Добавь по кубику за каждую букву в слове.' },
 { id: 'odd-one', age: 'under10', cover: 'груша', name: 'Что лишнее?', icon: '🧺', enabled: true, access: 'premium', level: 3, sounds: [], description: 'Найди лишнее слово среди предметов одной категории.' },
 { id: 'opposites', age: '10plus', cover: 'солнце', name: 'Наоборот', icon: '↔️', enabled: true, access: 'premium', level: 3, sounds: [], description: 'Подбери слово с противоположным значением.' },
 { id: 'picture-match', name: 'Картинка и слово', icon: '🖼️', enabled: true, access: 'free', level: 1, age: 'under10', cover: 'яблоко', sounds: [], description: 'Найди название изображённого предмета.' },
 { id: 'meaning-detective', name: 'Детектив значений', icon: '🔎', enabled: true, access: 'free', level: 2, age: '10plus', cover: 'книга', sounds: [], description: 'Узнай слово по его определению.' },
 { id: 'logic-chain', name: 'Логическая цепочка', icon: '🧩', enabled: true, access: 'free', level: 3, age: '10plus', cover: 'звезда', sounds: [], description: 'Восстанови мост: расставь пропущенные числа по закономерности.' },
 { id: 'color-basket', name: 'Цветные корзинки', icon: '🎨', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'вишня', sounds: [], description: 'Распредели цветные предметы по цвету.' },
 { id: 'animal-home', name: 'Кто где живёт?', icon: '🏡', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'лиса', sounds: [], description: 'Подбери жилище животного.' },
 { id: 'count-pictures', name: 'Посчитай картинки', icon: '🔢', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'груша', sounds: [], description: 'Сосчитай предметы на поле и собери столько же кубиков.' },
 { id: 'alphabet-order', name: 'Алфавитный порядок', icon: '🔤', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Расставь все слова по алфавиту на полке.' },
 { id: 'vowel-count', name: 'Охота за гласными', icon: '🔠', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'книга', sounds: [], description: 'Посчитай гласные в слове и добавь по кубику за каждую.' },
 { id: 'consonant-count', name: 'Согласные под лупой', icon: '🔍', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Собери башню из кубиков по числу согласных букв.' },
 { id: 'word-category', name: 'Словарный навигатор', icon: '🗂️', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'рюкзак', sounds: [], description: 'Определи тематическую группу слова.' },
 { id: 'word-length', name: 'Длиннее или короче', icon: '📏', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Сравни количество букв в словах.' },
 { id: 'missing-vowel', name: 'Пропавшая гласная', icon: '✏️', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'карандаш', sounds: [], description: 'Восстанови гласную в слове по подсказке.' },
 { id: 'sound-pairs', name: 'Звуковые близнецы', icon: '👂', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'мышь', sounds: [], description: 'Различай близкие буквы в словах.' },
 { id: 'shape-match', name: 'Мастерская форм', icon: '🔷', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'звезда', sounds: [], description: 'Найди фигуру заданной формы.' },
 { id: 'picture-sequence', name: 'Повтори ряд', icon: '🧠', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'поезд', sounds: [], description: 'Запомни картинки и восстанови их порядок после скрытия образца.' },
 { id: 'synonym-search', name: 'Поиск синонимов', icon: '💬', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'книга', sounds: [], description: 'Подбери близкое по смыслу слово.' },
 { id: 'word-relation', name: 'Словесные пары', icon: '🔗', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'ложка', sounds: [], description: 'Выбери слово с такой же смысловой связью.' },
 { id: 'odd-letter', name: 'Лишняя буква', icon: '🔡', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'карандаш', sounds: [], description: 'Найди букву, которой нет в исходном слове.' },
 { id: 'word-builder', name: 'Конструктор слов', icon: '🧱', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'машина', sounds: [], description: 'Собери слово из перемешанных букв.' },
 { id: 'plural-choice', name: 'Один и много', icon: '👥', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'груша', sounds: [], description: 'Выбери правильную форму множественного числа.' },
 { id: 'word-position', name: 'Позиция в слове', icon: '🎯', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'ракета', sounds: [], description: 'Определи порядковый номер буквы.' },
 { id: 'pattern-pictures', name: 'Узор из картинок', icon: '🌈', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'цветок', sounds: [], description: 'Заполни пробелы в узоре и собери слово на карте.' },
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
 { id: 'sound-delivery', name: 'Звуковая доставка', icon: '✦', enabled: true, access: 'premium', level: 1, age: 'under10', cover: 'машина', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Веди грузовик по трём полосам, объезжай препятствия и подбери карточку с нужной буквой.', direction: 'sounds' },
 { id: 'sound-lab', name: 'Лаборатория звуков', icon: '✦', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'шарф', sounds: ["С","Ш","З","Ж"], description: 'Прослушай слово и выбери букву; доступна текстовая подсказка.', direction: 'hearing' },
 { id: 'sound-balloons', name: 'Воздушные слова', icon: '✦', enabled: true, access: 'premium', level: 2, age: 'under10', cover: 'солнце', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Лови шарики с нужной буквой.', direction: 'sounds' },
 { id: 'syllable-castle', name: 'Слоговый замок', icon: '✦', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'книга', sounds: [], description: 'Строй замок из слогов.', direction: 'reading' },
 { id: 'word-market', name: 'Рынок слов', icon: '✦', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'груша', sounds: [], description: 'Разложи слова по смысловым группам.', direction: 'lexicon' },
 { id: 'preposition-room', name: 'Где игрушка?', icon: '✦', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'чашка', sounds: [], description: 'Выбери предлог, подходящий к ситуации.', direction: 'grammar' },
 { id: 'opposite-gates', name: 'Ворота противоположностей', icon: '✦', enabled: true, access: 'premium', level: 1, age: '10plus', cover: 'солнце', sounds: [], description: 'Находи антонимы и открывай ворота.', direction: 'lexicon' },
 { id: 'sound-ladder', name: 'Лестница звуков', icon: '✦', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'ракета', sounds: ["Р","Л","С","Ш","З","Ж","Ч","Ц","Б","П","Д","Т","Г","К","Щ","Ф","В"], description: 'Поднимайся по ступеням, отмечая букву в начале, середине или конце слова.', direction: 'sounds' },
 { id: 'sentence-garden', name: 'Сад предложений', icon: '✦', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'цветок', sounds: [], description: 'Собери предложение из перемешанных слов.', direction: 'speech' },
 { id: 'story-path', name: 'Дорожка рассказа', icon: '✦', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'книга', sounds: [], description: 'Восстанови последовательность событий.', direction: 'speech' },
 { id: 'letter-workshop', name: 'Мастерская букв', icon: '✦', enabled: true, access: 'premium', level: 2, age: '10plus', cover: 'карандаш', sounds: [], description: 'Собери слово из букв.', direction: 'reading' },
 { id: 'memory-island', name: 'Остров памяти', icon: '✦', enabled: true, access: 'premium', level: 3, age: 'under10', cover: 'сова', sounds: [], description: 'Найди пары предметов на острове.', direction: 'cognition' },
 { id: 'logic-quest', name: 'Логический квест', icon: '✦', enabled: true, access: 'premium', level: 3, age: '10plus', cover: 'звезда', sounds: [], description: 'Продолжай закономерности и открывай сундук.', direction: 'cognition' },
 {"id":"cub-post","name":"Почта для зверят","icon":"🐾","enabled":true,"access":"premium","level":1,"age":"under10","cover":"кот","sounds":[],"description":"Собери из букв имена зверей и отправь каждому письмо.","direction":"reading"},
 {"id":"jam-pot","name":"Бабушкино варенье","icon":"🍒","enabled":true,"access":"premium","level":1,"age":"under10","cover":"вишня","sounds":[],"description":"Верни гласные в названия ягод и прочитай рецепт варенья.","direction":"reading"},
 {"id":"wind-hats","name":"Ветер в гардеробе","icon":"🧢","enabled":true,"access":"premium","level":1,"age":"under10","cover":"шапка","sounds":[],"description":"Поменяй местами перепутанные буквы на ярлыках одежды.","direction":"reading"},
 {"id":"fog-pier","name":"Туманный причал","icon":"⚓","enabled":true,"access":"premium","level":1,"age":"under10","cover":"катер","sounds":[],"description":"Запомни название судна до прихода тумана и набери его по памяти.","direction":"cognition"},
 {"id":"morning-bakery","name":"Утренняя пекарня","icon":"🥨","enabled":true,"access":"premium","level":1,"age":"under10","cover":"хлеб","sounds":[],"description":"Выложи заказ из букв и назови выпечку на витрине.","direction":"reading"},
 {"id":"rain-window","name":"Капли на стекле","icon":"☔","enabled":true,"access":"premium","level":1,"age":"under10","cover":"зонт","sounds":[],"description":"Собери смытые дождём согласные в словах о погоде.","direction":"reading"},
 {"id":"garden-beds","name":"Грядки вразброс","icon":"🥕","enabled":true,"access":"premium","level":1,"age":"under10","cover":"лук","sounds":[],"description":"Расставь буквы на табличках у овощных грядок.","direction":"reading"},
 {"id":"pencil-box","name":"Секрет пенала","icon":"✏️","enabled":true,"access":"premium","level":1,"age":"under10","cover":"пенал","sounds":[],"description":"Посмотри на школьную вещь и восстанови её название после исчезновения образца.","direction":"cognition"},
 {"id":"soft-paws","name":"Тихие лапки","icon":"🐁","enabled":true,"access":"premium","level":1,"age":"under10","cover":"мышь","sounds":[],"description":"Собери названия животных с мягким знаком и прочитай их целиком.","direction":"reading"},
 {"id":"bee-hive","name":"Гудящий улей","icon":"🐝","enabled":true,"access":"premium","level":1,"age":"under10","cover":"пчела","sounds":[],"description":"Вставь пропавшие гласные в названия насекомых у улья.","direction":"reading"},
 {"id":"toy-crane","name":"Кран игрушек","icon":"🧸","enabled":true,"access":"premium","level":1,"age":"under10","cover":"мяч","sounds":[],"description":"Почини подписи игрушек, меняя буквы местами.","direction":"reading"},
 {"id":"echo-city","name":"Город наоборот","icon":"🏙️","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"автобус","sounds":[],"description":"Разверни зеркальные названия городских мест и собери их слева направо.","direction":"reading"},
 {"id":"hard-sign","name":"Твёрдый пропуск","icon":"🗝️","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"ключ","sounds":[],"description":"Верни согласные в слова с твёрдым знаком и проговори границу приставки.","direction":"reading"},
 {"id":"book-bind","name":"Переплётная","icon":"📖","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"книга","sounds":[],"description":"Восстанови типографские термины на корешках книг.","direction":"reading"},
 {"id":"orbit-flash","name":"Сигналы планет","icon":"🪐","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"звезда","sounds":[],"description":"Запомни имя планеты на вспышке и повтори его буквами.","direction":"cognition"},
 {"id":"winter-code","name":"Морозная вязь","icon":"❄️","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"санки","sounds":[],"description":"Расшифруй зимние слова, читая узор от последней буквы.","direction":"reading"},
 {"id":"harbor-radio","name":"Радио гавани","icon":"📡","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"корабль","sounds":[],"description":"Распознай гласные в морских командах и названиях снастей.","direction":"reading"},
 {"id":"repair-bench","name":"Мастерская слов","icon":"🔧","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"молоток","sounds":[],"description":"Исправь перестановки на ящиках с инструментами.","direction":"reading"},
 {"id":"stage-call","name":"За кулисами","icon":"🎭","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"маска","sounds":[],"description":"Удержи в памяти театральное слово, пока опускается занавес.","direction":"cognition"},
 {"id":"map-room","name":"Перевёрнутый атлас","icon":"🌍","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"глобус","sounds":[],"description":"Прочти шифр географа справа налево и запиши название формы рельефа.","direction":"reading"},
 {"id":"double-ink","name":"Двойные чернила","icon":"🖋️","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"ручка","sounds":[],"description":"Дополни слова согласными и проверь, где нужна двойная буква.","direction":"reading"},
 {"id":"museum-box","name":"Витрина времени","icon":"🏺","enabled":true,"access":"premium","level":1,"age":"10plus","cover":"часы","sounds":[],"description":"Собери подписи музейных экспонатов из рассыпанных литер.","direction":"reading"},
 {"id":"forest-trail","name":"Следопыт в чаще","icon":"🦊","enabled":true,"access":"premium","level":2,"age":"under10","cover":"лиса","sounds":[],"description":"Соедини соседние следы в названия лесных зверей, обходя ложные буквы.","direction":"reading"},
 {"id":"fruit-gears","name":"Фруктовый пресс","icon":"🍐","enabled":true,"access":"premium","level":2,"age":"under10","cover":"груша","sounds":[],"description":"Вращай колонки пресса, пока не появится название фрукта.","direction":"reading"},
 {"id":"bird-twins","name":"Птичьи гнёзда","icon":"🪶","enabled":true,"access":"premium","level":2,"age":"under10","cover":"сова","sounds":[],"description":"Запоминай гнёзда и находи каждой птице её пару.","direction":"cognition"},
 {"id":"blue-stream","name":"По камушкам","icon":"🐟","enabled":true,"access":"premium","level":2,"age":"under10","cover":"рыба","sounds":[],"description":"Перейди ручей по цепочке букв в названиях рыб.","direction":"reading"},
 {"id":"soup-dial","name":"Кухня повара","icon":"🥣","enabled":true,"access":"premium","level":2,"age":"under10","cover":"суп","sounds":[],"description":"Настрой барабаны меню и прочитай название готового блюда.","direction":"reading"},
 {"id":"wheel-pairs","name":"Парковка для двоих","icon":"🚘","enabled":true,"access":"premium","level":2,"age":"under10","cover":"машина","sounds":[],"description":"Запомни места машин и открой два одинаковых транспорта подряд.","direction":"cognition"},
 {"id":"moon-ladder","name":"Лунная лесенка","icon":"🌙","enabled":true,"access":"premium","level":2,"age":"under10","cover":"ракета","sounds":[],"description":"Проложи звёздную дорожку из букв космического слова.","direction":"reading"},
 {"id":"kettle-lock","name":"Буфет с секретом","icon":"🫖","enabled":true,"access":"premium","level":2,"age":"under10","cover":"чашка","sounds":[],"description":"Поверни буквенные диски замка и назови спрятанную посуду.","direction":"reading"},
 {"id":"beach-cache","name":"Тайники на пляже","icon":"🐚","enabled":true,"access":"premium","level":2,"age":"under10","cover":"краб","sounds":[],"description":"Запомни местоположение пар морских обитателей под ракушками.","direction":"cognition"},
 {"id":"pet-traces","name":"Следы у дома","icon":"🐕","enabled":true,"access":"premium","level":2,"age":"under10","cover":"собака","sounds":[],"description":"Найди непрерывную цепочку букв с названием домашнего животного.","direction":"reading"},
 {"id":"clock-dial","name":"Режим дня","icon":"⏰","enabled":true,"access":"premium","level":2,"age":"under10","cover":"часы","sounds":[],"description":"Настрой часы на слово о времени суток или занятии.","direction":"reading"},
 {"id":"contrast-cards","name":"Полюса смысла","icon":"☯️","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"солнце","sounds":[],"description":"Открывай карточки и связывай слова с противоположным значением.","direction":"lexicon"},
 {"id":"library-path","name":"Строка по лабиринту","icon":"📚","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"закладка","sounds":[],"description":"Веди строку через соседние клетки и собирай литературные жанры.","direction":"reading"},
 {"id":"cipher-case","name":"Чемодан шифров","icon":"🧳","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"чемодан","sounds":[],"description":"Подбери буквенный код чемодана по названию вещи в поездке.","direction":"reading"},
 {"id":"young-pairs","name":"Кто чей малыш","icon":"🐐","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"коза","sounds":[],"description":"Найди взрослое животное и его детёныша по памяти.","direction":"lexicon"},
 {"id":"river-names","name":"Речная карта","icon":"🗺️","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"карта","sounds":[],"description":"Соедини буквы имён рек, затем произнеси название целиком.","direction":"reading"},
 {"id":"root-wheels","name":"Родня слов","icon":"🍃","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"лист","sounds":[],"description":"Вращай диски и сравнивай слова с корнем лес и разными суффиксами.","direction":"reading"},
 {"id":"trade-pairs","name":"Инструмент мастера","icon":"🛠️","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"пила","sounds":[],"description":"Запомни, где лежат инструменты, и найди их владельцев.","direction":"lexicon"},
 {"id":"stone-line","name":"Тропа минералов","icon":"💎","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"лупа","sounds":[],"description":"Проведи экспедицию через буквенную сетку и назови находки геолога.","direction":"reading"},
 {"id":"past-dial","name":"Машина времени","icon":"🕰️","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"лампа","sounds":[],"description":"Переключай буквы, превращая настоящее время глагола в прошедшее.","direction":"grammar"},
 {"id":"near-pairs","name":"Близкие соседи","icon":"🏘️","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"книга","sounds":[],"description":"Открывай по две карточки и запоминай, где спрятаны синонимы.","direction":"lexicon"},
 {"id":"science-path","name":"Тропа открытий","icon":"🔭","enabled":true,"access":"premium","level":2,"age":"10plus","cover":"телескоп","sounds":[],"description":"Собери названия наук в буквенном поле без повторного шага.","direction":"reading"},
 {"id":"fox-courier","name":"Лисёнок-курьер","icon":"🦊","enabled":true,"access":"premium","level":3,"age":"under10","cover":"лиса","sounds":[],"description":"Проведи лисёнка мимо пней, собери адрес по буквам и доставь письмо к флагу.","direction":"reading"},
 {"id":"snow-pilot","name":"Полярный пилот","icon":"🛩️","enabled":true,"access":"premium","level":3,"age":"under10","cover":"самолёт","sounds":[],"description":"Запиши маршрут самолёта над льдинами и собери названия полярных животных.","direction":"cognition"},
 {"id":"bamboo-gate","name":"Ворота панды","icon":"🐼","enabled":true,"access":"premium","level":3,"age":"under10","cover":"панда","sounds":[],"description":"Добудь ключ в бамбуковой роще, собери слово и открой ворота.","direction":"reading"},
 {"id":"owl-night","name":"Ночная разведка","icon":"🦉","enabled":true,"access":"premium","level":3,"age":"under10","cover":"сова","sounds":[],"description":"Запомни карту до темноты и помоги сове найти буквы ночного леса.","direction":"cognition"},
 {"id":"crab-tide","name":"Краб и прилив","icon":"🦀","enabled":true,"access":"premium","level":3,"age":"under10","cover":"краб","sounds":[],"description":"Проведи краба по отмели, меняя направление обхода после каждого прилива.","direction":"cognition"},
 {"id":"train-code","name":"Команды машиниста","icon":"🚂","enabled":true,"access":"premium","level":3,"age":"under10","cover":"поезд","sounds":[],"description":"Составь программу движения паровоза, чтобы собрать детали поезда и прибыть на станцию.","direction":"cognition"},
 {"id":"honey-gate","name":"Соты под замком","icon":"🐝","enabled":true,"access":"premium","level":3,"age":"under10","cover":"пчела","sounds":[],"description":"Собери названия цветов и найди ключ к медовому улью.","direction":"reading"},
 {"id":"frog-night","name":"Лягушка в тумане","icon":"🐸","enabled":true,"access":"premium","level":3,"age":"under10","cover":"лягушка","sounds":[],"description":"Запомни кочки и отыщи буквы пруда в узком круге видимости.","direction":"cognition"},
 {"id":"kite-wind","name":"Воздушный змей","icon":"🪁","enabled":true,"access":"premium","level":3,"age":"under10","cover":"зонт","sounds":[],"description":"Лови момент между порывами ветра и собирай слова о небе.","direction":"cognition"},
 {"id":"mouse-shop","name":"Сырная лавка","icon":"🐭","enabled":true,"access":"premium","level":3,"age":"under10","cover":"сыр","sounds":[],"description":"Обойди препятствия на складе и принеси мышонку заказ из букв.","direction":"reading"},
 {"id":"robot-farm","name":"Робот на ферме","icon":"🚜","enabled":true,"access":"premium","level":3,"age":"under10","cover":"трактор","sounds":[],"description":"Задай трактору серию поворотов и собери урожай по буквам.","direction":"cognition"},
 {"id":"cipher-vault","name":"Хранилище шифров","icon":"🔐","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"ключ","sounds":[],"description":"Восстанови слово по подсказке-антониму и принеси ключ к выходу.","direction":"lexicon"},
 {"id":"moon-base","name":"Тёмная сторона","icon":"🧑‍🚀","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"ракета","sounds":[],"description":"Изучи карту лунной базы, затем найди оборудование по памяти в темноте.","direction":"cognition"},
 {"id":"canal-lock","name":"Шлюзы канала","icon":"🚢","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"буксир","sounds":[],"description":"Рассчитай открытие шлюзов и проведи судно по буквам речных терминов.","direction":"cognition"},
 {"id":"mars-rover","name":"Марсоход","icon":"🤖","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"автомобиль","sounds":[],"description":"Программируй разведку Марса по частям и собирай названия пород и рельефа.","direction":"cognition"},
 {"id":"lost-scroll","name":"Потерянный свиток","icon":"📜","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"книга","sounds":[],"description":"Найди ключ архива и собери множественное число указанного слова.","direction":"grammar"},
 {"id":"shadow-stage","name":"Театр теней","icon":"🎭","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"маска","sounds":[],"description":"Запомни план сцены и собери названия профессий при свете фонаря.","direction":"cognition"},
 {"id":"storm-rescue","name":"Штормовой патруль","icon":"🚁","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"вертолёт","sounds":[],"description":"Проведи спасателя через грозовые фронты и собери снаряжение.","direction":"cognition"},
 {"id":"polar-lab","name":"Экспедиция на полюс","icon":"🧭","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"компас","sounds":[],"description":"Составь маршрут исследователя по ледяному полю и восстанови названия приборов.","direction":"cognition"},
 {"id":"dragon-lock","name":"Дракон слов","icon":"🐉","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"змея","sounds":[],"description":"Подбери синоним, собери его по буквам и открой сокровищницу дракона.","direction":"lexicon"},
 {"id":"deep-dive","name":"Погружение","icon":"🤿","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"подлодка","sounds":[],"description":"Проведи водолаза по памяти и найди обитателей глубин в свете фонаря.","direction":"cognition"},
 {"id":"time-bridge","name":"Мост времён","icon":"⌛","enabled":true,"access":"premium","level":3,"age":"10plus","cover":"часы","sounds":[],"description":"Обойди исчезающие клетки и собери форму прошедшего времени.","direction":"grammar"},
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
