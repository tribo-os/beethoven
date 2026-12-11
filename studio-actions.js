import {request} from './audio-api.js';

const paths={
 home:'m3 10 9-7 9 7v11h-6v-7H9v7H3z',search:'m21 21-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0',library:'M3 4v16m5-16v16m5-16 6 16',shield:'m12 2 8 4v6q0 6-8 10-8-4-8-10V6z',heart:'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z',play:'m8 4 12 8-12 8z',edit:'m4 16 12-12 4 4L8 20H4z',eye:'M2 12q10-15 20 0-10 15-20 0z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',mix:'M4 6h16M4 12h16M4 18h16M8 3v6m8 0v6m-6 0v6',comment:'M3 4h18v13H9l-6 4z',download:'M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4',share:'M12 15V2m-5 5 5-5 5 5M6 10H3v11h18V10h-3'
};
export function iconButton(icon,label,action){
 const b=document.createElement('button');b.type='button';b.className='studio-icon';b.title=label;b.setAttribute('aria-label',label);
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',paths[icon]);svg.append(path);b.append(svg);b.onclick=action;return b;
}
export async function audioFile(item){
 let offset=0;const chunks=[];let mime;
 do{
   const part=await request('audio',{path:item.path,offset});
   if(!part.chunk.byteLength)throw Error('Áudio incompleto');
   chunks.push(part.chunk);mime=part.mime;offset+=part.chunk.byteLength;
   if(offset>=part.size)break;
 }while(true);
 const extension={'audio/mpeg':'mp3','audio/mp4':'m4a','audio/ogg':'ogg','audio/wav':'wav','audio/flac':'flac'}[mime]||item.path.split('.').pop();
 return new File(chunks,[item.titulo,extension].join('.'),{type:mime});
}
export function download(file){
 const url=URL.createObjectURL(file),a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export async function master(item){
 const src=await audioFile(item);
 const decoder=new AudioContext();let buffer;
 try{buffer=await decoder.decodeAudioData(await src.arrayBuffer())}finally{await decoder.close()}
 const channels=Math.min(2,buffer.numberOfChannels),ctx=new OfflineAudioContext(channels,buffer.length,buffer.sampleRate);
 const source=ctx.createBufferSource(),compressor=ctx.createDynamicsCompressor();source.buffer=buffer;
 compressor.threshold.value=-15;compressor.ratio.value=2;source.connect(compressor).connect(ctx.destination);source.start();
 const result=await ctx.startRendering(),size=result.length*channels*2;
 const bytes=new ArrayBuffer(44+size),view=new DataView(bytes);
 const tag=(offset,value)=>[...value].forEach((c,i)=>view.setUint8(offset+i,c.charCodeAt(0)));
 tag(0,'RIFF');view.setUint32(4,36+size,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,result.sampleRate,true);view.setUint32(28,result.sampleRate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,size,true);
 const samples=Array.from({length:channels},(_,i)=>result.getChannelData(i));let peak=0;
 for(const channel of samples)for(const value of channel)peak=Math.max(peak,Math.abs(value));
 const gain=peak?0.89/peak:1;
 for(let i=0;i<result.length;i++)for(let c=0;c<channels;c++)view.setInt16(44+2*(i*channels+c),Math.round(samples[c][i]*gain*32767),true);
 return new File([bytes],item.titulo.replaceAll('/','-')+' - Master.wav',{type:'audio/wav'});
}
