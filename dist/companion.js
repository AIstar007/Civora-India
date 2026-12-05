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
 const explanation=node('p','Ask about a service, a notice or a nearby place. Results link to their sources.');const log=node('div');log.className='c-chat-log';log.setAttribute('aria-live','polite');log.setAttribute('translate','no');
 const form=node('form'),field=node('input'),qLabel=node('label','Your question');field.id='mitra-q';field.maxLength=420;field.required=true;qLabel.htmlFor=field.id;field.placeholder='Where is a passport office near me?';
 const actions=node('div');actions.className='actions';const submit=node('button','Ask');submit.className='primary';actions.append(submit);form.append(qLabel,field,actions);chat.append(explanation,log,form);
 const status=node('output');status.setAttribute('role','status');chat.append(status);
 const engine=window.SpeechRecognition||window.webkitSpeechRecognition;let recognizer,armed=false;
 function stop(){
  armed=false;
  if(recognizer){const old=recognizer;recognizer=null;old.onend=old.onerror=old.onresult=null;try{old.abort()}catch{}}
  wake.textContent='Enable “Hey Mitra”';wake.setAttribute('aria-pressed','false');speak.setAttribute('aria-pressed','false');
 }
 function typeInstead(message){stop();status.textContent=message;if(chat.open)field.focus()}
 function listen(waking){
  stop();if(!engine)return;
  try{
   const rec=new engine();recognizer=rec;armed=waking;rec.lang=c.lang+'-IN';rec.continuous=waking;rec.interimResults=false;
   rec.onresult=e=>{
    if(recognizer!==rec)return;
    const t=e.results[e.resultIndex][0].transcript.trim();if(!t)return;
    if(waking){if(!/(hey|हे|हाय|ஹே|హే|হে|ಹೇ)\s*(mitra|मित्र[ा]?|মিত্র|மித்ரா|మిత్ర|ಮಿತ್ರ[ಾ]?)/i.test(t))return;stop();if(!chat.open)chat.showModal();listen(false);return}
    stop();
    if(field.value.trim()){field.value=(field.value.trim()+' '+t).slice(0,field.maxLength);field.focus();status.textContent='Review your question and choose Ask.'}
    else{field.value=t.slice(0,field.maxLength);form.requestSubmit()}
   };
   rec.onerror=e=>{
    if(recognizer!==rec)return;
    const messages={'language-not-supported':'Speech recognition is unavailable for this language on this device. Type your question below.','not-allowed':'Microphone access is blocked. Type your question or allow microphone access in browser settings.','no-speech':'No speech detected. Try again or type your question.'};
    typeInstead(messages[e.error]||'Voice input is unavailable. Type your question below.');
   };
   rec.onend=()=>{
    if(recognizer!==rec)return;
    if(armed&&waking&&!document.hidden){try{rec.start();return}catch{}}
    typeInstead('Listening ended. Try again or type your question.');
   };
   rec.start();status.textContent=waking?'Wake listening is on while this tab is active. Close the panel and say “Hey Mitra”.':'Listening…';
   wake.textContent=waking?'Stop wake listening':'Enable “Hey Mitra”';wake.setAttribute('aria-pressed',String(waking));speak.setAttribute('aria-pressed',String(!waking));
  }catch{typeInstead('Microphone unavailable. Type your question below.')}
 }
 const speak=button('Speak',()=>recognizer&&!armed?typeInstead('Listening stopped.'):listen(false));
 const wake=button('Enable “Hey Mitra”',()=>armed?typeInstead('Wake listening stopped.'):listen(true));
 actions.append(speak,wake);stop();
 const voiceHint=node('p');voiceHint.textContent=engine?'Speak in the selected reading language, or type your question.':'Voice input is unavailable in this browser. Type your question below.';
 form.insertBefore(voiceHint,field);if(!engine){speak.hidden=wake.hidden=true}
 chat.onclose=()=>{if(!armed)stop()};document.addEventListener('visibilitychange',()=>{if(document.hidden&&recognizer){stop();status.textContent='Listening paused.'}});
 window.addEventListener('civora:language',()=>{if(recognizer)typeInstead('Language changed. Choose Speak to listen again.');if(window.speechSynthesis)window.speechSynthesis.cancel()});
 form.onsubmit=async e=>{e.preventDefault();const q=field.value.trim();if(!q||submit.disabled)return;submit.disabled=true;field.value='';const question=node('p',q);question.dir='auto';log.append(question);status.textContent='Looking up sources…';try{const answer=await c.answer(q);const msg=node('p',answer.text);msg.lang=answer.language;msg.dir='auto';log.append(msg);const list=node('ul');for(const r of answer.links){const li=node('li'),a=node('a',r[0]);a.href=r[1];li.append(a);list.append(li)}log.append(list);if('speechSynthesis' in window){const read=button('Read answer aloud',()=>{speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(answer.text+' '+answer.links.map(r=>r[0]).join('. '));utterance.lang=answer.language+'-IN';utterance.onerror=()=>{status.textContent='A voice for this language is unavailable on this device.'};speechSynthesis.speak(utterance)});log.append(read)}status.textContent=''}catch{if(!field.value)field.value=q;status.textContent='Search unavailable. Try again or use the public guide.'}finally{submit.disabled=false;log.scrollTop=log.scrollHeight}};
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
