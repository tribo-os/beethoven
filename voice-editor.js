import {showSoundLibrary} from './sound-library.js';

export function voiceEditor(host,onError){
  host.innerHTML=`<legend>Edição de voz</legend><button type="button" class="library-picker">Escolher som da biblioteca</button>
  <button type="button" class="record">Gravar microfone</button><small>Você também pode soltar um arquivo de áudio aqui.</small>
  <output aria-live="polite"></output><audio controls hidden></audio>
  <div class="studio-pair"><label>Cortar de (s)<input data-from type="number" min="0" step="0.01" value="0"></label><label>Até (s)<input data-to type="number" min="0" step="0.01"></label></div>
  <label>Inserir na música em (s)<input name="entrada" type="number" min="0" max="899" step="0.01" value="0"></label>
  <label>Volume da voz<input type="range" name="ganho" min="10" max="150" value="100"></label><div><button type="button" class="listen">Ouvir corte</button> <button type="button" class="remove">Remover voz</button></div>`;
  const picker=host.querySelector('.library-picker'),audio=host.querySelector('audio'),record=host.querySelector('.record'),status=host.querySelector('output');
  const start=host.querySelector('[data-from]'),end=host.querySelector('[data-to]');
  let cutSound;
  let buffer,stream,recorder,url='',name='',version=0,closed=false;
  function stopMic(){stream?.getTracks().forEach(track=>track.stop());stream=null}
  function clear(){
    version++;cutSound?.unload();cutSound=null;audio.pause();audio.removeAttribute('src');audio.hidden=true;buffer=null;
    if(url)URL.revokeObjectURL(url);url='';name='';start.value=0;end.value='';status.textContent='';
  }
  async function open(file){
    clear();const revision=version;
    if(file.size>64*1024*1024)throw Error('Escolha uma gravação de até 64 MB.');
    const ctx=new AudioContext();
    try{
      const decoded=await ctx.decodeAudioData(await file.arrayBuffer());
      if(closed||revision!==version)return;
      buffer=decoded;name=file.name;url=URL.createObjectURL(file);audio.src=url;audio.hidden=false;
      end.value=Math.floor(buffer.duration*100)/100;start.max=end.max=end.value;status.textContent=name;
    }finally{await ctx.close()}
  }
  let library;
  picker.onclick=()=>{if(!library?.open)library=showSoundLibrary(picker,open)};
  host.ondragover=e=>e.preventDefault();host.ondrop=async e=>{e.preventDefault();try{if(e.dataTransfer.files[0])await open(e.dataTransfer.files[0])}catch(err){onError(err)}};
  let capturePort, connectionTimer;
  record.onclick=async()=>{
    if(location.origin==='http://127.0.0.1:8001' && parent!==window){
      const channel=new MessageChannel();capturePort=channel.port1;record.disabled=true;
      status.textContent='Abrindo o gravador do desktop…';
      connectionTimer=setTimeout(()=>{
        capturePort?.postMessage({cancel:true});capturePort?.close();capturePort=null;record.disabled=false;
        status.textContent='O desktop não respondeu. Feche e reabra o Beethoven para tentar novamente.';
      },4000);
      capturePort.onmessage=async({data})=>{
        clearTimeout(connectionTimer);
        if(data.ready){status.textContent='Gravador aberto no desktop.';return}
        capturePort.close();capturePort=null;record.disabled=false;status.textContent=data.error||'';
        try{if(data.error)throw Error(data.error);if(data.blob)await open(new File([data.blob],'Voz-'+Date.now(),{type:data.blob.type}))}
        catch(e){onError(e)}
      };
      parent.postMessage({type:'beethoven:record'},'http://127.0.0.1:8000',[channel.port2]);return;
    }
    if(recorder?.state==='recording'){recorder.stop();return}
    record.disabled=true;status.textContent='Aguardando acesso ao microfone…';
    try{
      const incoming=await navigator.mediaDevices.getUserMedia({audio:true});
      if(closed){incoming.getTracks().forEach(t=>t.stop());return}
      stream=incoming;recorder=new MediaRecorder(stream);const chunks=[];
      recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
      recorder.onstop=async()=>{stopMic();record.textContent='Gravar microfone';if(closed)return;
        try{await open(new File(chunks,['Voz',Date.now()].join('-'),{type:recorder.mimeType}))}catch(e){onError(e)}};
      recorder.start();status.textContent='Microfone gravando';record.textContent='Parar gravação';
    }catch(e){stopMic();status.textContent='Microfone indisponível: '+e.name;onError(Error('Microfone indisponível. Verifique a permissão deste site no navegador. '+e.name))}
    finally{record.disabled=false}
  };
  function range(){const a=Number(start.value),b=Number(end.value);if(!buffer||a<0||b<=a||b>buffer.duration)throw Error('Confira o início e o fim do corte.');return [a,b]}
  host.querySelector('.listen').onclick=async()=>{try{const [a,b]=range();audio.pause();cutSound?.unload();
    cutSound=new Howl({src:[url],html5:true,format:['wav'],sprite:{corte:[1000*a,1000*(b-a)]},
      volume:Number(host.querySelector('[name=ganho]').value)/150,
      onplay(){status.textContent='Ouvindo corte · '+a+' – '+b+' s'},
      onend(){status.textContent=name},onplayerror(){onError(Error('Falha ao reproduzir o corte.'))}});
    cutSound.play('corte')}catch(e){onError(e)}};
  host.querySelector('.remove').onclick=()=>{clear()};
  return {dispose(){closed=true;clearTimeout(connectionTimer);library?.close();capturePort?.postMessage({cancel:true});capturePort?.close();if(recorder?.state==='recording')recorder.stop();stopMic();clear()},file(){
    if(recorder?.state==='recording')throw Error('Pare a gravação antes de salvar.');
    if(!buffer)return null;
    const [a,b]=range(),first=Math.floor(a*buffer.sampleRate),count=Math.floor(b*buffer.sampleRate)-first;
    const bytes=new ArrayBuffer(44+2*count),view=new DataView(bytes);
    const tag=(i,t)=>[...t].forEach((c,j)=>view.setUint8(i+j,c.charCodeAt(0)));
    tag(0,'RIFF');view.setUint32(4,36+2*count,true);tag(8,'WAVE');tag(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);view.setUint32(24,buffer.sampleRate,true);view.setUint32(28,buffer.sampleRate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);tag(36,'data');view.setUint32(40,2*count,true);
    const channels=Array.from({length:buffer.numberOfChannels},(_,i)=>buffer.getChannelData(i));
    for(let i=0;i<count;i++){let v=0;for(const channel of channels)v+=channel[first+i];view.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,v/channels.length))*32767),true)}
    return new File([bytes],name.replace(/\.[^.]+$/,'').slice(0,140)+' - corte.wav',{type:'audio/wav'});
  }};
}
