// Original illustrated vocabulary; see docs/GAME_ART.md for provenance.
const speechGameArt = (() => {
 const groups = [
  ['a','рыба рак тигр корова зебра жираф черепаха слон лиса белка сова заяц яблоко груша лимон морковь'],
  ['b','шарф шапка рубашка платье плащ носок мышь ёж жук пчела чайка цыплёнок арбуз огурец сыр вишня персик шоколад ракета поезд самолёт корабль машина велосипед ложка чашка ножницы карандаш книга рюкзак цветок роза лист солнце звезда шишка']
 ];
 const files = Object.fromEntries(groups.flatMap(([group,words]) => words.split(' ').map((word,i)=>[word,`/game-assets/art/${group}${String(i+1).padStart(2,'0')}.jpg`])));
 return Object.freeze({words:Object.keys(files),source:word=>Object.hasOwn(files,word)?files[word]:null});
})();
