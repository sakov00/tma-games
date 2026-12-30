// The race uses the same exercise generator and lesson bookkeeping as the catalogue.
const deliveryPlayable = (() => {
 const asset='/game-assets/delivery-playable/';
 const themes={
  'sound-delivery':{vehicle:asset+'truck.webp',scene:asset+'canyon.webp',stage:'Груз',score:'Доставлено грузов',finish:'Доставка выполнена!',guide:'Нажми на ворота с нужным словом',collected:'Груз взят: ',restart:'Рейс продолжается. Груз на месте.'},
  'scooter-jumps':{vehicle:'/game-assets/play-art/props/scooter.webp',scene:'/game-assets/play-art/race.webp',stage:'Трамплины',score:'Пройдено трамплинов',finish:'Гонка завершена!',guide:'Выбери трамплин с подходящим словом',collected:'Прыжок: ',restart:'Продолжай с этого трамплина.',wide:true},
  'moon-buggy':{vehicle:'/game-assets/play-art/props/rover.webp',scene:asset+'moon.webp',stage:'Маршрут',score:'Пройдено участков',finish:'Луноход у станции!',guide:'Выбери табличку с нужным направлением',collected:'Команда выполнена: ',restart:'Маршрут сохранён. Продолжай с этого участка.',wide:true}
 };
 const label=item=>typeof item==='string'?item:item.text;

 function mount(host,questions,{theme,position,mode,progress,onMistake,onFinish}) {
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const stage=e('section','delivery-stage');
  stage.setAttribute('aria-label',cfg.name);
  stage.style.setProperty('--delivery-art',`url("${theme.scene}")`);
  if(theme.wide)stage.classList.add('delivery-wide');
  const backdrop=e('div','delivery-backdrop');
  const motion=e('div','delivery-speed');
  const hud=e('div','delivery-hud');
  const count=e('div','delivery-counter');
  const course=e('div','delivery-course');
  const health=e('div','delivery-health');
  const prompt=e('h2','delivery-question');
  const lane=e('div','delivery-lanes');
  lane.setAttribute('role','group');
  lane.setAttribute('aria-label','Выбор полосы');
  const vehicle=e('div','delivery-vehicle');
  const truck=e('img','delivery-truck');
  truck.src=theme.vehicle;
  truck.alt='';
  truck.draggable=false;
  vehicle.append(e('div','delivery-shadow'),truck);
  const status=e('div','delivery-status');
  status.setAttribute('role','status');
  const instruction=e('div','delivery-guide',theme.guide);
  const listen=button('delivery-listen','Слушать задание',()=>say(prompt.textContent));
  const feedback=e('div','delivery-flare');
  feedback.setAttribute('aria-hidden','true');
  const markers=questions.map(()=>e('span','delivery-segment'));
  course.append(...markers);
  hud.append(count,course,health);
  stage.append(backdrop,motion,hud,prompt,listen,lane,vehicle,feedback,status,instruction);
  host.replaceChildren(stage);
  let index=0,lives=3,busy=false,closed=false,transition,restartFrame,swipe;
  let gates=[];

  function updateHud() {
   count.textContent=theme.stage+' '+index+'/'+questions.length;
   course.setAttribute('aria-label',theme.score+' '+index+' из '+questions.length);
   markers.forEach((marker,i)=>marker.classList.toggle('delivery-segment-done',i<index));
   health.setAttribute('aria-label','Жизни: '+lives+' из 3');
   health.replaceChildren(...Array.from({length:3},(_,i)=>e('span',i<lives?'delivery-heart':'delivery-heart delivery-heart-lost','♥')));
   progress(index,questions.length);
  }
  function putOnLane(side) {
   const positions=gates.length===3?['24%','50%','76%']:['32%','68%'];
   stage.style.setProperty('--delivery-lane',positions[side]||'50%');
  }
  function showGate() {
   if(closed)return;
   const question=questions[index];
   const options=question.options;
   const answer=options[question.correct];
   const distractors=options.filter((_,i)=>i!==question.correct);
   const illustratedWrong=distractors.find(item=>artwork?.source(label(item)));
   const selected=shuffle(theme.wide?[answer,...distractors]:[answer,illustratedWrong||distractors[0]]);
   stage.style.setProperty('--delivery-gates',String(selected.length));
   const placement={start:' в начале',middle:' в середине',end:' в конце'}[position]||'';
   prompt.textContent=question.prompt+placement;
   listen.hidden=!('speechSynthesis' in window)||window.LogoFeedback?.canSpeak?.()===false;
   busy=false;
   putOnLane(null);
   stage.dataset.phase='ready';
   gates=selected.map((item,side)=>{
    const word=label(item);
    const gate=button('delivery-gate',undefined,()=>choose(side,item===answer,word));
    const plate=e('span','delivery-gate-face');
    const art=mode!=='text'&&picture(word,'delivery-object');
    if(art)plate.append(art);
    plate.append(e('span','delivery-word',word));
    gate.append(e('span','delivery-post delivery-post-left'),e('span','delivery-post delivery-post-right'),plate);
    return gate;
   });
   lane.replaceChildren(...gates);
   restartFrame=requestAnimationFrame(()=>{
    if(!closed&&!busy)stage.dataset.phase='approach';
   });
  }
  function choose(side,correct,word) {
   if(busy||closed)return;
   busy=true;
   putOnLane(side);
   gates.forEach(gate=>gate.disabled=true);
   gates[side].classList.add(correct?'delivery-gate-pass':'delivery-gate-hit');
   if(correct){
    index++;
    stage.dataset.phase='jump';
    status.textContent=theme.collected+word;
    instruction.textContent='';
    window.LogoFeedback?.answer(true);
   }else{
    lives--;
    stage.dataset.phase='hit';
    status.textContent=lives?'Попробуй другую полосу':'Контрольная точка';
    instruction.textContent='';
    onMistake();
    window.LogoFeedback?.answer(false);
   }
   updateHud();
   transition=setTimeout(()=>{
    if(closed)return;
    if(index===questions.length){onFinish(questions.length);return;}
    if(lives===0){
     lives=3;
     status.textContent=theme.restart;
     updateHud();
    }
    if(correct)status.textContent='';
    showGate();
   },reduced?320:correct?900:850);
  }
  stage.addEventListener('keydown',event=>{
   const side={ArrowLeft:0,ArrowRight:gates.length-1,ArrowUp:1,'1':0,'2':1,'3':2}[event.key];
   if(side===undefined||event.repeat)return;
   event.preventDefault();
   gates[side]?.click();
  });
  stage.tabIndex=0;
  vehicle.addEventListener('pointerdown',event=>{
   if(event.button!==0||busy)return;
   event.preventDefault();
   swipe={x:event.clientX,id:event.pointerId};
   vehicle.setPointerCapture(event.pointerId);
  });
  vehicle.addEventListener('pointermove',event=>{
   if(swipe?.id!==event.pointerId)return;
   const offset=Math.max(-36,Math.min(36,(event.clientX-swipe.x)*.5));
   vehicle.style.setProperty('--delivery-drag',offset+'px');
  });
  const endSwipe=()=>{
   swipe=null;
   vehicle.style.removeProperty('--delivery-drag');
  };
  vehicle.addEventListener('pointerup',event=>{
   if(swipe?.id!==event.pointerId)return;
   const dx=event.clientX-swipe.x;
   endSwipe();
   if(Math.abs(dx)>24)gates[dx<0?0:gates.length-1]?.click();
  });
  vehicle.addEventListener('pointercancel',endSwipe);
  vehicle.addEventListener('lostpointercapture',endSwipe);
  updateHud();
  showGate();
  return ()=>{
   closed=true;
   clearTimeout(transition);
   cancelAnimationFrame(restartFrame);
  };
 }
 return {mount,theme:id=>themes[id]};
})();
