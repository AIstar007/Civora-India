let model;
self.onmessage=async({data:{audio,language}})=>{
  try{
    if(!model){
      self.postMessage({status:'Loading on-device voice recognition (first use downloads the speech model)…'});
      const {env,pipeline}=await import('https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js');
      env.allowLocalModels=false;env.backends.onnx.wasm.numThreads=1;
      model=await pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{revision:'5332fcc35e32a33b86612b9a57a89be7906102b1'});
    }
    self.postMessage({status:'Transcribing on this device…'});
    const options={task:'transcribe',max_new_tokens:96};
    if(model.tokenizer.lang_to_id?.[language] || model.model.generation_config?.lang_to_id?.['<|'+language+'|>'])options.language=language;
    const result=await model(audio,options);
    self.postMessage({text:result.text.trim()});
  }catch{self.postMessage({error:'The on-device speech model could not run. Check your connection for the initial download and try again.'})}
};
