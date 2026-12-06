// Capture mono utterances, including a short lead-in so the first syllable survives.
class MitraAudio extends AudioWorkletProcessor {
  constructor(){super();this.chunk=new Float32Array(2048);this.used=0;this.frames=[];this.active=false;this.quiet=0}
  process(inputs){
    const input=inputs[0]?.[0];if(!input)return true;
    for(const value of input){
      this.chunk[this.used++]=value;
      if(this.used!==this.chunk.length)continue;
      const frame=this.chunk;this.chunk=new Float32Array(2048);this.used=0;
      let energy=0;for(const x of frame)energy+=x*x;
      const sound=Math.sqrt(energy/frame.length)>.006;
      this.frames.push(frame);
      if(sound&&!this.active){this.active=true;this.port.postMessage({sound:true})}
      if(!this.active){if(this.frames.length>Math.ceil(.45*sampleRate/2048))this.frames.shift();continue}
      this.quiet=sound?0:this.quiet+frame.length;
      if(this.quiet<1.15*sampleRate&&this.frames.length*2048<20*sampleRate)continue;
      const raw=new Float32Array(this.frames.length*2048);
      this.frames.forEach((part,i)=>raw.set(part,i*2048));
      const ratio=sampleRate/16000;
      const audio=new Float32Array(Math.floor(raw.length/ratio));
      for(let i=0;i<audio.length;i++){const start=Math.floor(i*ratio),end=Math.max(start+1,Math.floor((i+1)*ratio));let sum=0;for(let j=start;j<end;j++)sum+=raw[j];audio[i]=sum/(end-start)}
      this.port.postMessage({audio},[audio.buffer]);this.frames=[];this.active=false;this.quiet=0;
    }
    return true;
  }
}
registerProcessor('mitra-audio',MitraAudio);
