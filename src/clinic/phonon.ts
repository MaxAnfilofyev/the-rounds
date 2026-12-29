type Engine = {
  sampleRate: number;
  stream(text: string, opts: {signal: AbortSignal}): AsyncIterable<Float32Array>;
};
let pending: Promise<Engine> | undefined;

export function loadPhonon() {
  if (!pending) {
    pending = (async () => {
      const url = '/adult.local/phonon/index.js';
      const {PhononTTS} = await import(/* @vite-ignore */ url);
      const root = location.origin + '/adult.local/phonon-model/';
      return PhononTTS.load({
        lang: 'en', threads: 1,
        model: {
          config: root+'config.json', voices: {hannah: root+'default-voice.safetensors'}, defaultVoice:'hannah',
          tokenizer: root+'tokenizer.json',
          weights: {q8:root+'model.q8.gguf'},
        },
      }) as Promise<Engine>;
    })().catch(e=>{pending=undefined;throw e});
  }
  return pending;
}

export async function streamPhonon(text:string,ctx:AudioContext,signal:AbortSignal,level:{current:number},playbackRate=1){
  const engine=await loadPhonon();
  signal.throwIfAborted();
  const meter=ctx.createAnalyser();
  meter.fftSize=1024;
  meter.connect(ctx.destination);
  const samples=new Float32Array(meter.fftSize);
  let frame=0;
  function sample(){
    meter.getFloatTimeDomainData(samples);
    let energy=0;
    for(const v of samples)energy+=v*v;
    level.current=Math.min(1,9*Math.sqrt(energy/samples.length));
    frame=requestAnimationFrame(sample);
  }
  let end=0, finished:Promise<void>|undefined;
  try{
    sample();
    for await(const pcm of engine.stream(text,{signal})){
      signal.throwIfAborted();
      const buffer=ctx.createBuffer(1,pcm.length,engine.sampleRate);
      buffer.getChannelData(0).set(pcm);
      const node=ctx.createBufferSource();
      node.buffer=buffer;
      node.connect(meter);
      end=Math.max(ctx.currentTime+.015,end);
      finished=new Promise<void>(resolve=>{node.onended=()=>resolve()});
      node.playbackRate.value=playbackRate;
      node.start(end);
      end+=buffer.duration/playbackRate;
    }
    if(!finished)throw Error('Empty Phonon stream');
    await Promise.race([finished,new Promise<void>(resolve=>signal.addEventListener('abort',()=>resolve(),{once:true}))]);
  } finally {
    cancelAnimationFrame(frame);
    level.current=0;
  }
}
