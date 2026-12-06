(()=>{
 let worker,queue=Promise.resolve();
 function transcribe(audio,language,progress,active){
  const run=queue.then(()=>new Promise((resolve,reject)=>{
   if(!active()){resolve('');return}
   worker??=new Worker('mitra-transcribe.js',{type:'module'});
   function failed(message){clearTimeout(timer);worker.terminate();worker=null;reject(Error(message))}
   const timer=setTimeout(()=>failed('Speech model loading timed out. Check your connection and retry.'),180000);
   worker.onerror=()=>failed('On-device speech recognition could not load.');
   worker.onmessage=({data})=>{if(data.status){if(active())progress(data.status);return}if(data.error){failed(data.error);return}clearTimeout(timer);resolve(data.text)};
   worker.postMessage({audio,language},[audio.buffer]);
  }));
  queue=run.catch(()=>{});return run;
 }
 window.MitraLocalSpeech=class {
  static supported(){return !!(window.AudioContext&&window.AudioWorkletNode&&window.Worker&&navigator.mediaDevices?.getUserMedia)}
  abort(){this.closed=true;this.stream?.getTracks().forEach(track=>track.stop());this.node?.disconnect();if(this.context&&this.context.state!=='closed')this.context.close().catch(()=>{})}
  async start(){
   try{
    this.stream=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true}});
    if(this.closed){this.abort();return}
    this.context=new AudioContext();
    await this.context.audioWorklet.addModule('mitra-audio.js');
    if(this.closed)return;
    if(this.context.state==='suspended'){this.onstatus?.('Tap the microphone to enable on-device audio in this browser.');await this.context.resume()}
    if(this.closed)return;
    this.node=new AudioWorkletNode(this.context,'mitra-audio');this.source=this.context.createMediaStreamSource(this.stream);
    this.node.port.onmessage=async({data})=>{
     if(this.closed||this.busy)return;
     if(data.sound){this.onsoundstart?.();return}
     this.busy=true;
     try{const text=await transcribe(data.audio,this.lang.split('-')[0],msg=>this.onstatus?.(msg),()=>!this.closed);
      if(!this.closed){if(text)this.onresult?.({resultIndex:0,results:[[{transcript:text}]]});if(!this.closed)this.onstatus?.('Listening on this device…')}}
     catch(e){if(!this.closed)this.onerror?.({error:'local-model',message:e.message})}
     finally{this.busy=false}
    };
    this.source.connect(this.node);this.node.connect(this.context.destination);this.onstart?.();
   }catch(e){console.warn('Mitra microphone capture:',e.name,e.message);if(!this.closed)this.onerror?.({error:e.name==='NotAllowedError'?'not-allowed':'audio-capture'})}
  }
 };
})();
