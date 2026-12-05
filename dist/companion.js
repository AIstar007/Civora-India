(()=>{
 const c=Civora;
 const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text||''});
 const button=(text,fn)=>{const b=node('button',text);b.type='button';b.onclick=fn;return b};
 const id=v=>document.getElementById(v);
 function dialog(title,cls=''){const d=node('dialog');d.className='c-dialog '+cls;const h=node('header'),heading=node('h2',title);heading.id='heading-'+Math.random().toString(36).slice(2);d.setAttribute('aria-labelledby',heading.id);const close=button('Close',()=>d.close());h.append(heading,close);d.append(h);document.body.append(d);return d}
 const bar=node('div');bar.className='c-tools';document.querySelector('.head-utility').append(bar);
 const regionButton=button('',()=>openRegion()),langButton=button('',()=>openLanguage()),langState=node('span');langState.id='lang-state';langState.setAttribute('translate','no');bar.append(regionButton,langButton,langState);
 function labels(){regionButton.textContent=c.area?c.area.town+' · Change area':'Choose your area';langButton.textContent='Language · '+c.languages[c.lang];langButton.setAttribute('translate','no')}
 const region=dialog('Choose your area');region.innerHTML+='<p>Use your location, or find an Indian locality by name or six-digit PIN. You can also browse all India.</p><div class="actions"><button id="gps" class="primary">Use my location</button><button id="all-india">Browse all India</button></div><form id="area-search"><label for="area-query">PIN code or locality</label><input id="area-query" autocomplete="off" required minlength="2" placeholder="e.g. 560001 or Jaipur"><div class="actions"><button>Find area</button></div></form><output id="area-status" role="status"></output><div class="choices" id="area-choices"></div>';
 region.querySelector('header button').onclick=()=>region.close();
 let seq=0;function openRegion(){if(!region.open)region.showModal()}c.openRegion=openRegion;
 const language=dialog('Reading language');
 const hint=node('p'),ls=node('select');ls.id='reading-lang';ls.setAttribute('translate','no');for(const [k,v] of Object.entries(c.languages))ls.add(new Option(v,k));
 const lbl=node('label','Choose a language');lbl.htmlFor=ls.id;const apply=button('Continue',async()=>{
  const selected=ls.value;
  if(selected==='en'){c.language(selected);language.close();return}
  apply.disabled=true;
  try{await c.translate('Public services','en',selected);if(language.open&&ls.value===selected){c.language(selected);language.close()}}
  catch{hint.textContent='Translation is unavailable for '+c.languages[selected]+'. Choose another reading language or try again later.'}
  finally{apply.disabled=false}
 });apply.className='primary';
 language.append(hint,lbl,ls,node('p','Page text is machine-translated using Google Translate. Official links open in the publisher’s language.'),apply);
 function openLanguage(suggest=false){ls.value=suggest?c.suggest(c.area):c.lang;hint.textContent=suggest?'Suggested for '+c.area.state+' · '+c.languages[ls.value]+'. You can choose any language.':'Your choice applies across Civora.';language.showModal()}
 function choose(a,p){c.setArea(a,p);region.close();if(a&&!c.read('language'))openLanguage(true)}
 async function requestLocation(){openRegion();await findLocation()}
 c.requestLocation=requestLocation;
 async function findLocation(){const n=++seq;id('area-status').textContent='Finding your locality…';try{const r=await c.locate();if(n===seq&&region.open)choose(r.area,r.position)}catch(error){if(n===seq){id('area-status').textContent=error.code===1?'Location access is blocked. Allow location in your browser’s site settings, or enter your PIN code below.':'Could not determine your locality. Enter a PIN code or place name below.';id('area-query').focus()}}};
 id('gps').onclick=findLocation;
 id('all-india').onclick=()=>choose(null);
 id('area-search').onsubmit=async e=>{e.preventDefault();const n=++seq,choices=id('area-choices');choices.replaceChildren();id('area-status').textContent='Searching postal localities…';try{const results=await c.search(id('area-query').value);if(n!==seq||!region.open)return;id('area-status').textContent=results.length?'Select your locality.':'No matching locality. Try a nearby post office or PIN.';for(const a of results)choices.append(button([a.town,a.district,a.state,a.pin].join(' · '),()=>choose(a)))}catch{if(n===seq)id('area-status').textContent='Postal lookup unavailable. Try again or browse all India.'}};
 region.onclose=()=>{seq++;c.save('visited',true)};
 let watch=null,lastPosition=null,gpsMessage='',syncingRegion=false,lookupPoint=null,watchGeneration=0;
 function stopWatching(){watchGeneration++;lookupPoint=null;if(watch!==null)navigator.geolocation.clearWatch(watch);watch=null}
 function map(){
  const frame=id('location-map');if(!frame){stopWatching();lastPosition=null;return}
  const gps=lastPosition||c.gpsPosition,point=gps||c.center();
  id('map-place').textContent=gps?'Your current location':c.area?'Map of '+c.area.town:'Choose your neighborhood';
  id('map-detail').textContent=gps?'The marker shows the latest position reported by your device.':c.area?'The marker shows the approximate centre of your selected postal area.':'Use your device location or choose a PIN code to see the local street map.';
  id('map-gps').textContent=watch===null?'Use my location':'Stop following my location';
  id('map-feedback').textContent=gpsMessage;
  frame.hidden=!point;
  if(!point){frame.removeAttribute('src');return}
  const [y,x]=point.map(n=>Number(n.toFixed(4)));
  const url=new URL('https://www.openstreetmap.org/export/embed.html');
  url.search=new URLSearchParams({bbox:[x-.015,y-.010,x+.015,y+.010].join(','),layer:'mapnik',marker:y+','+x});
  if(frame.src!==url.href)frame.src=url.href;
 }
 document.addEventListener('click',e=>{
  if(e.target.closest('#map-area')){c.openRegion();return}
  if(!e.target.closest('#map-gps'))return;
  if(watch!==null){stopWatching();gpsMessage='Location updates paused.';map();return}
  if(!navigator.geolocation){gpsMessage='Location unavailable. Choose an area by PIN or locality.';map();return}
  gpsMessage='Locating your device…';
  watch=navigator.geolocation.watchPosition(p=>{lastPosition=[p.coords.latitude,p.coords.longitude];gpsMessage='';map();
    const pt=lastPosition,version=watchGeneration;
    if(!lookupPoint||c.km(...lookupPoint,...pt)>1){
      lookupPoint=pt;c.postalArea(...pt).then(area=>{
        if(version!==watchGeneration||lookupPoint!==pt)return;
        syncingRegion=true;try{c.setArea(area,lastPosition)}finally{syncingRegion=false}
      }).catch(()=>{if(version===watchGeneration&&lookupPoint===pt)lookupPoint=null});
    }
  },error=>{
    if(error.code===1)stopWatching();
    gpsMessage=error.code===1?'Location access denied. Choose an area by PIN or locality.':'Waiting for a location update. You can also choose an area by PIN or locality.';map();
  },{enableHighAccuracy:true,timeout:15000,maximumAge:10000});
  map();
 });
 labels();map();window.addEventListener('hashchange',()=>setTimeout(map));window.addEventListener('civora:region',()=>{if(!syncingRegion){stopWatching();lastPosition=null;gpsMessage=''}labels();map()});window.addEventListener('civora:language',labels);
 const launch=button('',()=>chat.showModal());launch.className='c-launch';launch.setAttribute('aria-label','Ask Mitra');const img=node('img');img.src='mitra.svg';img.alt='';launch.append(img,node('span','Ask Mitra'));document.body.append(launch);
 const chat=dialog('Ask Mitra','c-chat');
 const icons={
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  send:'<path d="M12 19V5m-7 7 7-7 7 7"/>',
  mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4m-4 0h8"/>',
  wake:'<path d="M3 10v4m4-8v12m5-16v20m5-17v14m4-10v6"/>',
  audio:'<path d="m3 9 4 0 5-4v14l-5-4H3zm12-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>'
 };
 function iconControl(b,key,label){b.classList.add('mitra-icon');b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+icons[key]+'</svg>';b.setAttribute('aria-label',label);b.title=label;return b}
 iconControl(chat.querySelector('header button'),'close','Close assistant');
 const log=node('div');log.className='c-chat-log';log.setAttribute('aria-live','polite');log.setAttribute('translate','no');
 const form=node('form'),field=node('textarea');form.className='mitra-composer';field.rows=2;field.maxLength=420;field.required=true;field.id='mitra-q';field.placeholder='Ask Mitra…';field.setAttribute('aria-label','Your question');
 const actions=node('div');actions.className='mitra-actions';const submit=iconControl(node('button'),'send','Send question');submit.type='submit';submit.classList.add('primary');
 const status=node('output');status.setAttribute('role','status');
 const engine=window.SpeechRecognition||window.webkitSpeechRecognition;
 const synth=window.speechSynthesis;
 let recognizer=null,session=false,epoch=0,timer,permission,wakeAllowed=false,blocked=false,spokenSubmit=false,previous=null;
 const speak=iconControl(button('',()=>{if(session){endSession();status.textContent='Voice conversation ended.'}else startSession()}),'mic','Voice conversation');
 const wake=iconControl(button('',()=>{const enabled=!(wakeAllowed&&c.read('wakeEnabled')!==false);c.save('wakeEnabled',enabled);endSession(false);wakeAllowed=enabled;blocked=false;if(enabled)listen(true);else status.textContent='Wake listening off.';paint()}),'wake','Listen for “Hey Mitra”');
 actions.append(wake,speak,submit);form.append(field,actions);chat.append(log,form,status);
 function paint(){wake.setAttribute('aria-pressed',String(wakeAllowed&&c.read('wakeEnabled')!==false&&!blocked));speak.setAttribute('aria-pressed',String(session));launch.classList.toggle('mitra-listening',Boolean(recognizer))}
 function stopRecognition(){clearTimeout(timer);if(recognizer){const r=recognizer;recognizer=null;r.onstart=r.onresult=r.onend=r.onerror=null;try{r.abort()}catch{}}paint()}
 function standby(){if(engine&&!blocked&&wakeAllowed&&c.read('wakeEnabled')!==false&&!document.hidden&&!session&&!recognizer&&!submit.disabled)listen(true)}
 function endSession(resume=true){epoch++;session=false;stopRecognition();if(synth)synth.cancel();if(resume)standby()}
 function startSession(t=''){if(submit.disabled)return;endSession(false);blocked=false;session=true;if(!chat.open)chat.showModal();if(t)dictated(t);else listen(false)}
 function dictated(t){stopRecognition();if(field.value.trim()){field.value=(field.value.trim()+' '+t).slice(0,420);endSession(false);field.focus();status.textContent='Review your question and send it.';return}field.value=t.slice(0,420);spokenSubmit=true;form.requestSubmit()}
 const wakePhrase=/(?:hey|हे|हाय|ஹே|ஹாய்|హే|হে|ಹೇ|ഹേ|હે|ਹੇ|ہے)[\s,،-]*(?:mitra|मित्रा?|মিত্রা?|மித்ரா|మిత్రా?|ಮಿತ್ರಾ?|മിത്ര[ാ]?|મિત્રા?|ਮਿੱਤਰਾ?|مترا)(?=$|[^\p{L}\p{M}])/iu;
 function listen(waking){
  stopRecognition();if(!engine||document.hidden)return;
  try{const r=new engine();recognizer=r;r.lang=c.lang+'-IN';r.continuous=waking;r.interimResults=false;
   r.onstart=()=>{if(recognizer===r){wakeAllowed=true;paint()}};
   r.onresult=e=>{if(r!==recognizer)return;const t=Array.from(e.results).slice(e.resultIndex).map(x=>x[0].transcript).join(' ').trim();if(!t)return;
    if(waking){const m=t.match(wakePhrase);if(m)startSession(t.slice(m.index+m[0].length).replace(/^[\s,.:!?،।-]+/,'').trim())}else dictated(t)};
   r.onerror=e=>{if(r!==recognizer)return;if(waking&&e.error==='no-speech')return;
    blocked=true;endSession(false);status.textContent=e.error==='not-allowed'?'Microphone access is blocked. Allow it in browser settings or type your question.':e.error==='language-not-supported'?'Speech is unavailable for this language on this device. Type your question.':'Listening stopped. Use the microphone to retry or type your question.';if(chat.open)field.focus()};
   r.onend=()=>{if(r!==recognizer)return;recognizer=null;paint();if(waking){timer=setTimeout(standby,400)}else{endSession();status.textContent='Listening ended. Use the microphone to speak again.'}};
   r.start();paint();status.textContent=waking?'Listening for “Hey Mitra” in this tab.':'Listening to your question…';
  }catch{blocked=true;endSession(false);status.textContent='Tap the microphone to start voice input, or type your question.'}
 }
 function readAnswer(answer,again){
  const id=epoch;stopRecognition();
  if(!synth||!window.SpeechSynthesisUtterance){status.textContent='Read the reply below. Tap the microphone for another question.';endSession(false);return}
  const voice=new SpeechSynthesisUtterance([answer.text,...answer.links.slice(0,2).map(x=>x[0])].join('. '));voice.lang=answer.language+'-IN';
  voice.onend=()=>{if(id!==epoch)return;if(again&&session&&chat.open&&!document.hidden)listen(false);else{status.textContent='';standby()}};
  voice.onerror=()=>{if(id===epoch){endSession(false);status.textContent='Audio playback unavailable. You can type or tap the microphone.'}};
  status.textContent='Reading reply…';synth.speak(voice);
 }
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();form.requestSubmit()}};
 form.onsubmit=async e=>{
  e.preventDefault();const q=field.value.trim();if(!q||submit.disabled)return;
  const verbal=spokenSubmit;spokenSubmit=false;if(!verbal)endSession(false);const id=epoch;
  stopRecognition();submit.disabled=true;field.value='';const question=node('p',q);question.dir='auto';question.className='mitra-question';log.append(question);status.textContent='Looking up sources…';
  try{const answer=await c.answer(q,previous);previous=answer.context;const msg=node('p',answer.text);msg.lang=answer.language;msg.dir='auto';log.append(msg);
   const list=node('ul');for(const [title,url] of answer.links){const li=node('li'),a=node('a',title);a.href=url;li.append(a);list.append(li)}log.append(list);
   if(synth)log.append(iconControl(button('',()=>{endSession(false);readAnswer(answer,false)}),'audio','Read answer aloud'));
   status.textContent='';if(verbal&&id===epoch&&session&&chat.open)readAnswer(answer,true);
  }catch{if(!field.value)field.value=q;endSession(false);status.textContent='Search unavailable. Try again or use the public guide.'}
  finally{submit.disabled=false;log.scrollTop=log.scrollHeight;if(!session&&!synth?.speaking)standby()}
 };
 function permissionChanged(){wakeAllowed=permission.state==='granted';blocked=false;if(!wakeAllowed)endSession(false);else standby();paint()}
 if(engine){navigator.permissions?.query({name:'microphone'}).then(p=>{permission=p;p.onchange=permissionChanged;permissionChanged()}).catch(()=>{});}
 else{speak.hidden=wake.hidden=true;status.textContent='Voice is unavailable in this browser. Type your question.'}
 chat.onclose=()=>endSession();document.addEventListener('visibilitychange',()=>{if(document.hidden)endSession(false);else standby()});
 window.addEventListener('civora:language',()=>{endSession(false);blocked=false;standby()});paint();
 async function initializeLocation(){
  if(location.hash==='#overseas')return;
  const mode=c.read('locationMode');
  if(mode==='gps'&&c.area){
    const start=seq;
    try{const permission=await navigator.permissions?.query({name:'geolocation'});
      if(permission?.state==='granted'){const fresh=await c.locate();if(seq===start&&!region.open&&c.read('locationMode')==='gps')c.setArea(fresh.area,fresh.position)}
    }catch{}
    return;
  }
  if(c.area||mode==='all'||document.querySelector('dialog[open]'))return;
  try{if(sessionStorage.getItem('civora.askedLocation'))return;sessionStorage.setItem('civora.askedLocation','1')}catch{}
  await requestLocation();
 }
 setTimeout(initializeLocation,250);
})();
