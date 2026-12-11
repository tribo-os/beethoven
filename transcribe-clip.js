import {requestVoice} from '/paje-ui/js/services/TriboVoice.js';

// The editor exports PCM16 mono WAV. Split on sample boundaries to respect
// the shared ASR API's 30-second limit and preserve the final samples.
export async function transcribeClip(file, language, progress) {
  const header=await file.slice(0,44).arrayBuffer();
  const rate=new DataView(header).getUint32(24,true);
  const bytesPerChunk=rate*2*30;
  const count=Math.ceil((file.size-44)/bytesPerChunk);
  const lines=[];
  for(let i=0;i<count;i++){
    const start=44+i*bytesPerChunk;
    const chunk=file.slice(start,start+bytesPerChunk);
    const view=new DataView(header);
    view.setUint32(4,36+chunk.size,true);
    view.setUint32(40,chunk.size,true);
    progress('Transcrevendo com Whisper · '+(i+1)+'/'+count);
    const result=await requestVoice('transcribe',{file:new Blob([header,chunk],{type:'audio/wav'}),language});
    if(result.text?.trim())lines.push(result.text.trim());
  }
  return lines.join('\n');
}
