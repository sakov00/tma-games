// Repeatable catalog source for the eighteen additional original exercises.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const rows=[
 ['harvest','Собери урожай',1,'under10','яблоко','target-collect','choice','drag','Зоопарк слов: перенеси картинку с нужной буквой в корзину.','sounds'],
 ['fishing','Весёлая рыбалка',1,'under10','рыба','target-collect','choice','catch','Поймай слово с выбранной буквой.','sounds'],
 ['bridge','Построй мост',2,'under10','шишка','syllables-order','phrase','build','Собери слово из слогов и построй мост.','reading'],
 ['story-doctor','Лесная клиника',2,'under10','лиса','doctor-story','choice','story','Подбери действие или предмет по ситуации.','speech'],
 ['treasure','Поиск сокровищ',3,'under10','звезда','pattern','choice','path','Продолжай узоры и открывай путь к сокровищу.','cognition'],
 ['sound-delivery','Звуковая доставка',1,'under10','машина','target-collect','choice','drag','Сортируй грузы по целевой букве.','sounds'],
 ['sound-lab','Лаборатория звуков',1,'10plus','шарф','contrast','choice','catch','Различай близкие буквы в словах.','contrast'],
 ['sound-balloons','Воздушные слова',2,'under10','солнце','target-collect','choice','catch','Лови шарики с нужной буквой.','sounds'],
 ['syllable-castle','Слоговый замок',3,'under10','книга','syllables-order','phrase','build','Строй замок из слогов.','reading'],
 ['word-market','Рынок слов',2,'10plus','груша','category','choice','drag','Разложи слова по смысловым группам.','lexicon'],
 ['preposition-room','Где игрушка?',1,'10plus','чашка','preposition','choice','story','Выбери предлог, подходящий к ситуации.','grammar'],
 ['opposite-gates','Ворота противоположностей',1,'10plus','солнце','opposite','choice','path','Находи антонимы и открывай ворота.','lexicon'],
 ['sound-ladder','Лестница звуков',2,'10plus','ракета','target-position','choice','path','Определи место выбранной буквы в слове.','sounds'],
 ['sentence-garden','Сад предложений',3,'10plus','цветок','sentence-build','phrase','build','Собери предложение из перемешанных слов.','speech'],
 ['story-path','Дорожка рассказа',3,'10plus','книга','event-order','phrase','story','Восстанови последовательность событий.','speech'],
 ['letter-workshop','Мастерская букв',2,'10plus','карандаш','letters-order','phrase','build','Собери слово из букв.','reading'],
 ['memory-island','Остров памяти',3,'under10','сова','picture-memory','memory','memory','Найди пары предметов на острове.','cognition'],
 ['logic-quest','Логический квест',3,'10plus','звезда','logic','choice','path','Продолжай закономерности и открывай сундук.','cognition'],
];
const sounds=['Р','Л','С','Ш','З','Ж','Ч','Ц','Б','П','Д','Т','Г','К','Щ','Ф','В'];
const template=readFileSync('public/games/word-builder/index.html','utf8');
const original=readFileSync('functions/utils/games.ts','utf8');
let src=original, added=[];
for(const [id,name,level,age,cover,mechanic,mode,interaction,description,direction] of rows){
 const cfg={id,name,level,mode,mechanic,interaction,age,icon:'✦',cover,sounds:mechanic.startsWith('target-')?sounds:mechanic==='contrast'?['С','Ш','З','Ж']:[] ,direction};
 mkdirSync('public/games/'+id,{recursive:true});
 const html=template.replace('Конструктор слов · ЛогоКлуб',name+' · ЛогоКлуб').replace('data-game="word-builder"',`data-game="${id}"`).replace(/(<script type="application\/json" id="game-data">)[\s\S]*?(<\/script>)/,(_,a,b)=>a+JSON.stringify(cfg)+b);
 writeFileSync('public/games/'+id+'/index.html',html);
 if(!src.includes(`id: '${id}'`))added.push(` { id: '${id}', name: '${name}', icon: '✦', enabled: true, access: 'premium', level: ${level}, age: '${age}', cover: '${cover}', sounds: ${JSON.stringify(cfg.sounds)}, description: '${description}', direction: '${direction}' },`);
}
if(added.length){src=src.replace('\n];', '\n'+added.join('\n')+'\n];');writeFileSync('functions/utils/games.ts',src);}
