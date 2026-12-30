// The race uses the same exercise generator and lesson bookkeeping as the catalogue.
const deliveryPlayable = (() => {
 const asset='/game-assets/delivery-playable/';
 const label=item=>typeof item==='string'?item:item.text;

 function mount(host,questions,{position,mode,progress,onMistake,onFinish}) {
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const stage=e('section','delivery-stage');
  stage.setAttribute('aria-label','Звуковая доставка');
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
  truck.src=asset+'truck.webp';
  truck.alt='';
  truck.draggable=false;
  vehicle.append(e('div','delivery-shadow'),truck);
  const status=e('div','delivery-status');
  status.setAttribute('role','status');
  const instruction=e('div','delivery-guide','Нажми на ворота с нужным словом');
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
   count.textContent='Груз '+index+'/'+questions.length;
   course.setAttribute('aria-label','Доставлено '+index+' из '+questions.length);
   markers.forEach((marker,i)=>marker.classList.toggle('delivery-segment-done',i<index));
   health.setAttribute('aria-label','Жизни: '+lives+' из 3');
   health.replaceChildren(...Array.from({length:3},(_,i)=>e('span',i<lives?'delivery-heart':'delivery-heart delivery-heart-lost','♥')));
   progress(index,questions.length);
  }
  function putOnLane(side) {
   stage.style.setProperty('--delivery-lane',side===0?'32%':side===1?'68%':'50%');
  }
  function showGate() {
   if(closed)return;
   const question=questions[index];
   const options=question.options;
   const answer=options[question.correct];
   const distractors=options.filter((_,i)=>i!==question.correct);
   const illustratedWrong=distractors.find(item=>artwork?.source(label(item)));
   const selected=shuffle([answer,illustratedWrong||distractors[0]]);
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
    status.textContent='Груз взят: '+word;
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
     status.textContent='Рейс продолжается. Груз на месте.';
     updateHud();
    }
    if(correct)status.textContent='';
    showGate();
   },reduced?320:correct?900:850);
  }
  stage.addEventListener('keydown',event=>{
   const side={ArrowLeft:0,ArrowRight:1,'1':0,'2':1}[event.key];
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
   if(Math.abs(dx)>24)gates[dx<0?0:1]?.click();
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
 return {mount};
})();
