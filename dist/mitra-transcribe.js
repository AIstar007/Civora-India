let model;
self.onmessage=async({data:{audio,language}})=>{
  try{
    if(!model){
      self.postMessage({status:'Loading on-device voice recognition (first use downloads about 80 MB of model files)…'});
      const {env,pipeline}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');
      env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1;
      model=await pipeline('automatic-speech-recognition','Xenova/whisper-base',{revision:'64da57285918e20ea79ea5c88eed7197933abaa8'});
    }
    self.postMessage({status:'Transcribing on this device…'});
    // Whisper uses a language token to distinguish similar-sounding words across scripts.
    if(!['en','hi','ta','te','bn','as','gu','kn','ml','mr','ne','pa','sa','sd','ur'].includes(language)){
      self.postMessage({error:'On-device recognition does not support this spoken language. Choose another spoken language or type your question.'});return;
    }
    const options={language,task:'transcribe',max_new_tokens:128,num_beams:3,do_sample:false};
    const result=await model(audio,options);
    self.postMessage({text:result.text.trim()});
  }catch{self.postMessage({error:'The on-device speech model could not run. Check your connection for the initial download and try again.'})}
};
