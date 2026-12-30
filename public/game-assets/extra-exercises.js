// Lightweight, original exercise generators. No network or AI calls during play.
function makeExtraExercise(cfg,random=Math.random){
 const choose=(a,n)=>exerciseShuffle(a,random).slice(0,n), pick=a=>choose(a,1)[0];
 const size=5+Math.floor(random()*4), bank=exerciseWords.filter(x=>x.word.length>=4&&x.word.length<=12);
 const illustratedWords=exerciseWords.filter(x=>x.icon&&x.word.length>=3);
 const pictureNames=typeof speechGameArt!=='undefined'?new Set(speechGameArt.words):new Set(['рыба','рак','тигр','корова','зебра','жираф','черепаха','слон','лиса','белка','сова','заяц','яблоко','груша','лимон','морковь','шарф','шапка','рубашка','платье','мышь','ёж','жук','пчела','арбуз','огурец','сыр','вишня','персик','ракета','поезд','самолёт','корабль','машина','велосипед','ложка','чашка','ножницы','карандаш','книга','рюкзак','цветок','роза','лист','солнце','звезда','шишка']);
 const pics=exerciseWords.filter(x=>pictureNames.has(x.word));
 const item=x=>({text:x.word,icon:x.icon});
 const label=x=>typeof x==='string'?x:x.text;
 const opts=(answer,others,n=3)=>{const unique=[...new Map(others.filter(x=>label(x)!==label(answer)).map(x=>[label(x),x])).values()];return {options:[answer,...choose(unique,n)],correct:0};};
 const nums=n=>opts(String(n),Array.from({length:Math.max(n+3,8)},(_,i)=>String(i+1)));
 const question=(prompt,cue,answer,others,extra={})=>({prompt,cue,...opts(answer,others),...extra});
 const rows=(entries,fn)=>choose(entries,Math.min(size,entries.length)).map(fn);
 const repeat=fn=>Array.from({length:size},fn);
 const vowels=/[аеёиоуыэюя]/g, consonants=/[бвгджзйклмнпрстфхцчшщ]/g;
 const homes=[['лиса','нора'],['белка','дупло'],['пчела','улей'],['корова','хлев'],['собака','будка'],['птица','гнездо'],['муравей','муравейник'],['лошадь','конюшня']];
 const babies=[['корова','телёнок'],['лошадь','жеребёнок'],['кошка','котёнок'],['собака','щенок'],['овца','ягнёнок'],['утка','утёнок'],['курица','цыплёнок'],['коза','козлёнок']];
 const definitions=[['Книга с объяснением значений слов','словарь'],['Прибор для измерения температуры','термометр'],['Человек, который изучает звёзды','астроном'],['Место хранения и выдачи книг','библиотека'],['Изображение местности в уменьшенном виде','карта'],['Наука о прошлом человечества','история'],['Устройство для наблюдения далёких объектов','телескоп'],['Совокупность правил письма','орфография'],['Разговор двух людей','диалог'],['Список событий по времени','хронология']];
 const synonyms=[['смелый','храбрый'],['быстрый','скорый'],['грустный','печальный'],['огромный','громадный'],['крошечный','маленький'],['добрый','отзывчивый'],['вежливый','учтивый'],['тихий','негромкий'],['умный','сообразительный'],['трудный','сложный']];
 const relations=[['ложка : суп','вилка','салат'],['кисть : краска','карандаш','графит'],['врач : больница','учитель','школа'],['птица : гнездо','пчела','улей'],['книга : страницы','дом','комнаты'],['час : минуты','минута','секунды'],['рыба : вода','птица','воздух'],['сапог : нога','перчатка','рука']];
 const plurals=[['дерево','деревья','деревы','деревоы'],['лист','листья','листовья','листя'],['стул','стулья','стулы','стульи'],['ухо','уши','уха','ухи'],['ребёнок','дети','ребёнки','ребёнков'],['друг','друзья','други','друзьи'],['крыло','крылья','крылы','крыльи'],['перо','перья','перы','перьи'],['человек','люди','человеки','людья']];
 const grammar=[['Мы прочитали интересную книгу.','Мы прочитали интересный книгу.','Мы прочитала интересную книгу.'],['В саду растут высокие деревья.','В саду растёт высокие деревья.','В саду растут высокий деревья.'],['Девочка нарисовала корабль.','Девочка нарисовал корабль.','Девочка нарисовали корабль.'],['У меня нет синего карандаша.','У меня нет синий карандаш.','У меня нет синей карандаша.'],['На столе лежат две тетради.','На столе лежит две тетради.','На столе лежат два тетради.'],['Мы подошли к большому дереву.','Мы подошли к большое дерево.','Мы подошли к большой дереву.'],['Дети играли на площадке.','Дети играла на площадке.','Дети играли на площадка.'],['Утром я выпил стакан воды.','Утром я выпил стакан вода.','Утром я выпили стакан воды.']];
 const events=[['Вымыть руки','Взять продукты','Приготовить салат','Подать к столу'],['Открыть тетрадь','Прочитать задание','Выполнить упражнение','Проверить ответ'],['Выбрать семена','Посадить семена','Полить землю','Дождаться ростков'],['Выбрать книгу','Открыть книгу','Прочитать рассказ','Пересказать сюжет'],['Вскипятить воду','Заварить чай','Дать настояться','Налить в кружку'],['Выбрать маршрут','Собрать рюкзак','Отправиться в путь','Дойти до цели']];
 const syllables=['ра-ке-та','ка-ран-даш','ма-ши-на','че-ре-па-ха','ко-ро-ва','са-мо-лёт','ве-ло-си-пед','огур-ец','те-ле-фон','би-бли-о-те-ка','ко-ра-бль','а-пель-син','пе-ре-нос'];
 const statements=[['Что верно о годе?','Двенадцать месяцев','Десять месяцев','Пять месяцев'],['Что верно о треугольнике?','Три стороны','Четыре стороны','Пять сторон'],['Что верно о неделе?','Семь дней','Восемь дней','Шесть месяцев'],['Что верно о рыбах?','Дышат жабрами','Все имеют крылья','Все живут на деревьях'],['Что верно о льде?','Это замёрзшая вода','Это горячий пар','Это жидкий металл'],['Что верно о Земле?','Вращается вокруг Солнца','Солнце вращается вокруг неё','Не движется'],['Что верно о пчёлах?','Они насекомые','Они рыбы','Они птицы'],['Что верно о человеке?','Дышит лёгкими','Дышит жабрами','Имеет три сердца']];
 const pairRounds=(entries,prompt)=>rows(entries,([a,b])=>question(prompt,a,b,entries.map(x=>x[1]),{cueArt:a}));
 let rounds;
 switch(cfg.mechanic){
 case 'target-collect':case 'target-position':{
  const letter=(cfg.target||'Р').toLowerCase();const pool=cfg.settings?.mode==='text'||(cfg.settings?.mode!=='picture'&&!pics.some(x=>matchesPosition(x.word,letter,cfg.settings?.position)))?exerciseWords:pics;
  const shortChoices=words=>{
   if(cfg.id!=='sound-delivery'||!cfg.defaultCount||pool!==pics)return words;
   const short=words.filter(item=>item.word.length<=6);
   return short.length>=3?short:words;
  };
  const correct=shortChoices(pool.filter(x=>matchesPosition(x.word,letter,cfg.settings?.position)&&(cfg.mechanic!=='target-position'||x.word.indexOf(letter)===x.word.lastIndexOf(letter))));
  const distractors=shortChoices(pool.filter(x=>!x.word.includes(letter)));
  if(!correct.length||distractors.length<2)throw Error('Для этой буквы и позиции пока недостаточно картинок. Выберите режим «Слова» или другую букву.');
  const prompt=(cfg.id==='sound-delivery'?'Подбери груз с буквой ':'Найди слово с буквой ')+letter.toUpperCase();
  rounds=repeat(()=>{const w=pick(correct);return cfg.mechanic==='target-position'?{prompt:'Где находится буква '+letter.toUpperCase()+'?',cue:w.word,cueArt:w.word,speech:w.word,options:['В начале','В середине','В конце'],correct:w.word.startsWith(letter)?0:w.word.endsWith(letter)?2:1}:question(prompt,' ',item(w),distractors.map(item));});break;
 }
 case 'picture-memory':return {pairs:choose(pics,6+Math.floor(random()*3))};
 case 'opposite':rounds=rows(exerciseOpposites,([a,b])=>question('Выбери противоположное слово',a,b,exerciseOpposites.map(x=>x[1])));break;
 case 'doctor-story':{const stories=[['У зайца испачкались лапы. Чем их вымыть?','вода','шарф','книга'],['Лиса хочет рисовать. Что ей дать?','карандаш','ложка','поезд'],['Медвежонок хочет пить. Что взять?','чашка','шапка','мяч'],['Кукла замёрзла на прогулке. Что надеть?','шарф','тарелка','карандаш'],['Сова хочет читать. Что ей дать?','книга','морковь','носок'],['Котёнок идёт под дождём. Что пригодится?','зонт','чашка','яблоко'],['Ёжик собирает игрушки. Куда положить их?','коробка','ложка','облако'],['Лиса хочет расчесать шерсть. Что выбрать?','расчёска','книга','мяч']];rounds=rows(stories,([prompt,a,...others])=>question(prompt,'',a,others));break;}
 case 'preposition':{const examples=[['Мяч лежит сверху на столешнице. Мяч лежит ___ столе.','на','под','за'],['Книга лежит внутри рюкзака. Книга лежит ___ рюкзаке.','в','на','над'],['Кот спрятался внизу под стулом. Кот сидит ___ стулом.','под','на','над'],['Две чашки стоят по бокам от ложки. Ложка лежит ___ чашками.','между','над','под'],['Мяч находится позади шкафа. Мяч ___ шкафом.','за','перед','на'],['Кукла стоит рядом со стулом. Кукла стоит ___ стула.','около','в','под'],['Лампа висит выше стола. Лампа висит ___ столом.','над','под','за']];rounds=rows(examples,([prompt,a,...others])=>question(prompt,'',a,others));break;}
 case 'sentence-build':{const subjects=['Маша','Петя','Лена','Саша','Ира','Коля'],actions=[['рисует','картину'],['читает','книгу'],['несёт','рюкзак'],['поливает','цветы'],['собирает','листья'],['моет','чашку'],['кормит','рыбок']];rounds=repeat(()=>{const words=[pick(subjects),...pick(actions)];return {prompt:'Составь предложение по образцу',cue:words.join(' '),words};});break;}
 case 'picture':{
  const terms=typeof speechGameArt==='undefined'?[]:speechGameArt.terms.filter(word=>!pictureNames.has(word));
  const pool=[...pics,...terms.map(word=>({word}))];
  rounds=rows(pool,x=>question('Что изображено на картинке?','',item(x),pool.map(item),{cueArt:x.word,hideOptionArt:true}));
  break;
 }
 case 'definition':rounds=pairRounds(definitions,'Какое слово описано?');break;
 case 'logic':{
  const difficulty=cfg.settings?.difficulty;
  rounds=repeat(()=>{
   const first=1+Math.floor(random()*9);
   const step=1+Math.floor(random()*(difficulty==='hard'?8:5));
   const reverse=difficulty==='hard'&&random()<.5;
   const values=Array.from({length:6},(_,i)=>String(first+i*step));
   const sequence=reverse?values.slice().reverse():values;
   const gaps=difficulty==='easy'?[3,5]:difficulty==='hard'?[1,3,5]:[2,4,5];
   return {prompt:'Восстанови мост из чисел',chain:{sequence,gaps,tiles:gaps.map(i=>sequence[i])}};
  });
  break;
 }
 case 'color':{const colors=[['красный','🔴'],['синий','🔵'],['зелёный','🟢'],['жёлтый','🟡'],['фиолетовый','🟣'],['оранжевый','🟠']];rounds=repeat(()=>{const [name,icon]=pick(colors);return {prompt:'Какого цвета шар?',cue:icon,...opts(name,colors.map(x=>x[0]))};});break;}
 case 'home':rounds=pairRounds(homes,'Где живёт это животное?');break;
 case 'count':rounds=repeat(()=>{const w=pick(pics);const n=2+Math.floor(random()*7);return {prompt:'Сколько предметов?',visual:Array(n).fill(w.word),...nums(n)};});break;
 case 'alphabet':rounds=repeat(()=>({
  prompt:'Расставь слова по алфавиту',
  words:choose(bank,cfg.settings?.difficulty==='easy'?3:4).map(x=>x.word).sort((a,b)=>a.localeCompare(b,'ru'))
 }));break;
 case 'vowels':case 'consonants':rounds=rows(bank.filter(x=>x.word.match(cfg.mechanic==='vowels'?vowels:consonants)?.length>=1),x=>({prompt:cfg.mechanic==='vowels'?'Сколько гласных букв?':'Сколько согласных букв?',cue:x.word,cueArt:x.word,...nums(x.word.match(cfg.mechanic==='vowels'?vowels:consonants).length)}));break;
 case 'category':{const categories=[...new Set(bank.map(x=>x.category))];rounds=rows(bank,x=>question('К какой группе относится слово?',x.word,x.category,categories,{cueArt:x.word}));break;}
 case 'longer':rounds=repeat(()=>{const x=pick(bank.filter(w=>w.word.length>=8));const other=choose(bank.filter(w=>w.word.length<x.word.length),3);return {prompt:'Какое слово содержит больше букв?',...opts(x.word,other.map(w=>w.word))};});break;
 case 'missing-vowel':rounds=rows(bank.filter(x=>/[аеёиоуыэюя]/.test(x.word)),x=>{const i=x.word.search(/[аеёиоуыэюя]/);return question('Вставь пропущенную гласную',x.word.slice(0,i)+'_'+x.word.slice(i+1),x.word[i].toUpperCase(),'А Е Ё И О У Ы Э Ю Я'.split(' '),{speech:x.word,cueArt:x.word});});break;
 case 'contrast':rounds=rows(pics.filter(x=>/[сшзж]/.test(x.word)),x=>{const i=x.word.search(/[сшзж]/);return question('Какая буква пропущена?',x.word.slice(0,i)+'_'+x.word.slice(i+1),x.word[i].toUpperCase(),['С','Ш','З','Ж'],{speech:x.word,cueArt:x.word});});break;
 case 'listening':{
  const letters=['С','Ш','З','Ж'];const pair=cfg.target==='З'||cfg.target==='Ж'?['З','Ж']:cfg.target==='С'||cfg.target==='Ш'?['С','Ш']:letters;
  const candidates=pics.filter(x=>[...new Set((x.word.match(/[сшзж]/g)||[]))].length===1&&pair.some(l=>x.word.includes(l.toLowerCase()))&&!/[сзжш]$/.test(x.word));
  rounds=rows(candidates,x=>question('Прослушай слово. Выбери букву из слова.','',x.word.match(/[сшзж]/)[0].toUpperCase(),pair,{speech:x.word,auditory:true}));break;
 }
 case 'shape':{const shapes=[['круг','●'],['квадрат','■'],['треугольник','▲'],['ромб','◆'],['звезда','★'],['сердце','♥']];rounds=repeat(()=>{const [name,icon]=pick(shapes);return question('Выбери фигуру: '+name,'',icon,shapes.map(x=>x[1]));});break;}
 case 'picture-order':rounds=repeat(()=>{const words=choose(pics,3).map(x=>x.word);return {prompt:'Повтори порядок картинок',visual:words,words};});break;
 case 'synonym':rounds=pairRounds(synonyms,'Подбери синоним');break;
 case 'relation':rounds=pairRounds([['ключ','замок'],['зонт','дождь'],['ножницы','бумага'],['кисть','краска'],['чашка','чай'],['ложка','суп'],['карандаш','тетрадь'],['шапка','голова']],'Подбери связанный по смыслу предмет');break;
 case 'analogy':rounds=rows(relations,([a,b,c])=>question('Заверши аналогию',a+' · '+b+' : ?',c,relations.map(x=>x[2])));break;
 case 'letter-odd':rounds=rows(bank,x=>{const letters=[...new Set(x.word.toUpperCase())];const absent=pick(exerciseLetters.filter(l=>!letters.includes(l)));return {prompt:'Какой буквы нет в слове?',cue:x.word,...opts(absent,letters)};});break;
 case 'letters-order':rounds=rows(bank.filter(x=>x.word.length<=7),x=>({prompt:'Собери слово по образцу',cue:x.word,cueArt:x.word,words:[...x.word.toUpperCase()]}));break;
 case 'plural':rounds=rows(plurals,([a,b,...rest])=>({prompt:'Выбери правильную форму множественного числа',cue:a,...opts(b,rest,2)}));break;
 case 'position':rounds=rows(bank.filter(x=>[...x.word].some(c=>x.word.indexOf(c)===x.word.lastIndexOf(c))),x=>{const letter=pick([...x.word].filter(c=>x.word.indexOf(c)===x.word.lastIndexOf(c)));return {prompt:'На каком месте буква '+letter.toUpperCase()+'?',cue:x.word,...nums(x.word.indexOf(letter)+1)};});break;
 case 'pattern':{
  const difficulty=cfg.settings?.difficulty;
  rounds=repeat(()=>{
   const count=difficulty==='hard'?3:2;
   const motif=choose(pics,count).map(x=>x.word);
   const sequence=Array.from({length:6},(_,i)=>motif[i%count]);
   const gaps=difficulty==='easy'?[4,5]:[3,4,5];
   return {prompt:'Восстанови узор',chain:{sequence,gaps,tiles:gaps.map(i=>sequence[i])},routeWord:motif[0]};
  });
  break;
 }
 case 'category-picture':{const cats=[...new Set(pics.map(x=>x.category))].filter(c=>pics.filter(x=>x.category===c).length>=2);rounds=repeat(()=>{const cat=pick(cats);const w=pick(pics.filter(x=>x.category===cat));return {prompt:'Найди предмет группы «'+cat+'»',...opts(item(w),pics.filter(x=>x.category!==cat).map(item))};});break;}
 case 'baby':rounds=pairRounds(babies,'Как называют детёныша?');break;
 case 'missing-picture':rounds=repeat(()=>{const items=choose(pics,4);const missing=pick(items);return {prompt:'Какой предмет исчез из второго ряда?',visual:items.map(x=>x.word),visualAfter:items.filter(x=>x!==missing).map(x=>x.word),...opts(item(missing),items.filter(x=>x!==missing).map(item))};});break;
 case 'grammar':rounds=rows(grammar,([a,...rest])=>({prompt:'Выбери правильное предложение',...opts(a,rest,2)}));break;
 case 'event-order':rounds=rows(events,words=>({prompt:'Что делать сначала, а что потом?',words}));break;
 case 'syllables-order':rounds=rows(syllables.filter(s=>!['огур-ец','ко-ра-бль'].includes(s)),s=>({prompt:'Собери слово из слогов',cue:s.replaceAll('-',''),words:s.split('-')}));break;
 case 'statement':rounds=rows(statements,([a,b,...rest])=>({prompt:a,...opts(b,rest,2)}));break;
 default:throw Error('Unknown extra exercise: '+cfg.mechanic);
 }
 return {rounds};
}
