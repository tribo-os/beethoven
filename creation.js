import {voiceEditor} from './voice-editor.js';
import {iconButton,audioFile,download,master} from './studio-actions.js';
import {artwork} from './capas.js';
import {request} from './audio-api.js';

export function studio(refresh,play,library){
  if(document.querySelector('.composition'))return;
  const dialog=document.createElement('article');
  dialog.className='composition';
  dialog.innerHTML=`<nav class="studio-rail"><button type="button" aria-label="Voltar à biblioteca" title="Biblioteca">♫</button><button type="button" aria-label="Editar composição" title="Criar música">✎</button></nav>
<div class="studio-body"><div class="edit-pane"><header><h2>Criar música</h2></header><form id="composition-editor">
<details class="comfy-settings"><summary>Servidor ComfyUI</summary><label>Endereço do servidor<input type="url" data-server-url placeholder="http://127.0.0.1:8188"></label><button type="button" data-server-save>Testar e salvar</button><output role="status" data-server-state></output></details>
<div class="studio-modes" role="group" aria-label="Modo de criação"><button type="button" aria-pressed="true">Simples</button><button type="button" aria-pressed="false">Personalizado</button></div><fieldset><legend>Composição</legend>
<label>Idioma da voz<select name="idioma"><option value="pt">Português</option><option value="en">English</option><option value="es">Español</option></select></label><label class="instrumental"><input type="checkbox" name="instrumental">Instrumental</label><label>Voz cantada<select name="vocal"><option value="auto">Automática</option><option value="masculina">Masculina</option><option value="feminina">Feminina</option></select></label><label>Descrição musical<textarea name="estilo" required maxlength="1600" rows="3" placeholder="Descreva o ritmo, os instrumentos e o clima da faixa"></textarea></label>
<div class="studio-tags" aria-label="Adicionar estilo"><button type="button" data-tag="Bossa nova">Bossa nova</button><button type="button" data-tag="Eletrônica">Eletrônica</button><button type="button" data-tag="Acústico">Acústico</button></div>
<label class="custom-control">Letra<textarea name="letra" rows="4" maxlength="6000" placeholder="Escreva a letra ou deixe em branco para um instrumental"></textarea></label>
<div class="studio-tags custom-control"><button type="button" data-part="[Intro]">+ Introdução</button><button type="button" data-part="[Outro]">+ Final</button><button type="button" data-part="[Verse]">+ Verso</button><button type="button" data-part="[Chorus]">+ Refrão</button><button type="button" data-part="[Bridge]">+ Ponte</button></div></fieldset>
<fieldset class="custom-control voice-edit"></fieldset>
<fieldset><legend>Ficha da faixa</legend><label>Título<input name="titulo" required maxlength="100"></label><div class="studio-pair"><label>Álbum<input name="album" required maxlength="100"></label><label>Artista<input name="artista" required maxlength="100"></label></div><div class="studio-pair"><label>Duração máxima (segundos)<input name="segundos" type="number" min="5" max="900" value="180" required></label><label>Semente opcional<input type="number" name="seed" min="0" max="2147483647" placeholder="Aleatória"></label></div><div class="studio-art"><canvas width="400" height="400" aria-label="Capa do álbum"></canvas><label>Imagem do álbum<input name="imagem" type="file" accept="image/*"></label></div></fieldset>
<details class="custom-control advanced"><summary>Parâmetros avançados</summary><label>Temperatura<input name="temperatura" type="number" min=".01" max="5" step=".01" value="1.25"></label><label>Top P<input name="top_p" type="number" min=".01" max="1" step=".01" value=".95"></label><label>Top K<input name="top_k" type="number" min="1" max="1024" value="100"></label><label>Etapas de difusão<input name="etapas" type="number" min="1" max="64" value="32"></label></details></form>
<footer><output role="status"></output><button type="submit" form="composition-editor">Salvar rascunho</button></footer></div><div class="songs-pane"><h3>Faixas</h3><div class="generation-status" role="status" aria-live="polite" hidden></div><section></section></div><aside class="inspector"><h3>Detalhes da faixa</h3><div></div></aside></div>
`;
  document.querySelector('main').append(dialog);
  const form=dialog.querySelector('form'),list=dialog.querySelector('section'),status=dialog.querySelector('output');
  const serverInput=form.querySelector('[data-server-url]');
  const serverSave=form.querySelector('[data-server-save]');
  const serverState=form.querySelector('[data-server-state]');
  serverInput.disabled=serverSave.disabled=true;
  request('servidor').then(value=>{serverInput.value=value.url}).catch(e=>{serverState.textContent=e.message})
    .finally(()=>{serverInput.disabled=serverSave.disabled=false});
  serverSave.onclick=async()=>{
    serverState.textContent='Verificando o YuE2…';serverInput.disabled=serverSave.disabled=true;
    try{
      const saved=await request('servidor',{},'POST',{url:serverInput.value.trim()});
      serverInput.value=saved.url;serverState.textContent='Conexão verificada. Endereço salvo.';
    }catch(e){serverState.textContent=e.message}
    finally{serverInput.disabled=serverSave.disabled=false}
  };
  const canvas=form.querySelector('canvas'),ctx=canvas.getContext('2d');
  let image=null;
  function draw(){
    if(image){
      const size=Math.min(image.width,image.height);
      ctx.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,400,400);
      return;
    }
    const album=form.elements.album.value||'Beethoven';
    const hue=[...album].reduce((sum,c)=>sum+c.codePointAt(0),0)%360;
    const gradient=ctx.createLinearGradient(0,0,400,400);
    gradient.addColorStop(0,'hsl('+hue+' 60% 48%)');
    gradient.addColorStop(1,'hsl('+hue+' 60% 10%)');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,400,400);
    ctx.strokeStyle='rgba(255,255,255,.32)';
    for(let r=24;r<330;r+=9){ctx.beginPath();ctx.arc(320,70,r,0,Math.PI*2);ctx.stroke();}
    ctx.fillStyle='white';ctx.font='bold 32px sans-serif';ctx.fillText(album,20,335,360);
    ctx.font='20px sans-serif';ctx.fillText(form.elements.artista.value,20,367,360);
  }
  form.elements.imagem.onchange=async()=>{
    try{const file=form.elements.imagem.files[0];image?.close();image=file?await createImageBitmap(file):null;draw();}
    catch(e){image=null;draw();showError(e);}
  };
  form.oninput=draw;draw();
  const modes=[...form.querySelectorAll('.studio-modes button')];
  const setMode=active=>{
    modes.forEach((button,index)=>button.setAttribute('aria-pressed',String(index===active)));
    for(const control of form.querySelectorAll('.custom-control')){
      control.hidden=active===0;
      for(const input of control.querySelectorAll('input,textarea'))input.disabled=active===0;
    }
  };
  modes.forEach((button,index)=>button.onclick=()=>setMode(index));setMode(0);
  const voicePane=form.querySelector('.voice-edit');
  const editor=voiceEditor(voicePane,e=>status.textContent=e.message);
  const transcribe=document.createElement('button');
  transcribe.type='button';
  transcribe.textContent='Transcrever trecho como letra';
  const mixLabel=document.createElement('label');
  const mix=document.createElement('input');mix.type='checkbox';mix.checked=true;
  mixLabel.className='instrumental';mixLabel.append(mix,'Incluir voz original na mixagem');
  voicePane.append(transcribe,mixLabel);
  transcribe.onclick=async()=>{
    transcribe.disabled=true;
    const note=voicePane.querySelector('output');
    try {
      const file=editor.file();
      if(!file)throw Error('Grave ou escolha um som da biblioteca.');
      const {transcribeClip}=await import('./transcribe-clip.js');
      const text=await transcribeClip(file,form.elements.idioma.value,message=>note.textContent=message);
      const lyrics=form.elements.letra;
      if(!text)throw Error('O Whisper não reconheceu palavras nesse trecho.');
      if(!voicePane.isConnected)return;
      const combined=[lyrics.value.trim(),text].filter(Boolean).join('\n');
      if(combined.length>lyrics.maxLength)throw Error('A letra excede o tamanho permitido.');
      lyrics.value=combined;
      mix.checked=false;form.elements.instrumental.checked=false;
      note.textContent='Letra pronta para revisar. O YuE2 vai cantar o texto.';
      lyrics.focus();
    } catch(error){note.textContent=error.message}
    finally{transcribe.disabled=false}
  };
  for(const button of form.querySelectorAll('[data-tag],[data-part]')){
    button.onclick=()=>{
      const part=button.dataset.part;
      const field=part?form.elements.letra:form.elements.estilo;
      field.setRangeText((field.value?(part?'\n':', '):'')+(part||button.dataset.tag),field.selectionEnd,field.selectionEnd,'end');
      field.focus();
    };
  }
  let timer, trackedJob, fingerprint='';
  const banner=dialog.querySelector('.generation-status');
  function announce(message,busy=false){
    banner.hidden=false;
    if(banner.textContent!==message)banner.textContent=message;
    banner.classList.toggle('busy',busy);
  }
  function retry(error){
    if(!dialog.isConnected)return;
    announce('Falha ao consultar a geração. Tentando novamente…');
    showError(error);timer=setTimeout(()=>update().catch(retry),4000);
  }
  async function monitor(){
    if(!dialog.isConnected)return;
    const jobs=await request('criacoes');
    if(JSON.stringify(jobs)!==fingerprint)await update();
    else timer=setTimeout(()=>monitor().catch(retry),4000);
  }
  const showError=e=>status.textContent=e.message;
  const rail=dialog.querySelector('.studio-rail');
  rail.replaceChildren();
  for(const [icon,label] of [['home','Início'],['edit','Criar música'],['search','Buscar'],['library','Playlists'],['heart','Curtidas'],['shield','Privacidade']]){
    rail.append(iconButton(icon,label,()=>{
      if(icon==='edit'){form.elements.estilo.focus();return}
      if(icon==='shield'){
        const panel=document.createElement('dialog');panel.append(node('h3','Privacidade'),node('p','A biblioteca pertence à conta do Tribo. O áudio para geração é processado pelo ComfyUI configurado no sistema. Compartilhar ou baixar exporta a faixa selecionada.'),iconButton('eye','Voltar',()=>panel.close()));
        dialog.append(panel);panel.onclose=()=>panel.remove();panel.showModal();return;
      }
      dialog.close();library.navigate(label);
    }));
  }
  dialog.close=()=>{clearTimeout(timer);editor.dispose();image?.close();document.removeEventListener('beethoven:favoritos',syncLikes);dialog.remove()};
  const syncLikes=()=>{const btn=inspector.querySelector('[data-favorite]');if(btn)btn.setAttribute('aria-pressed',String(library.liked(btn.dataset.favorite)))};
  document.addEventListener('beethoven:favoritos',syncLikes);
  let selected;
  const inspector=dialog.querySelector('.inspector>div');
  const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text??'';return el};
  function select(item){
    selected=item.id;
    for(const row of list.children)row.setAttribute('aria-pressed',String(row.dataset.id===selected));
    const cover=node('div');cover.className='inspector-art';cover.append(artwork(item));
    const act=(icon,label,handler)=>iconButton(icon,label,async event=>{
      const button=event.currentTarget;button.disabled=true;
      try{await handler()}catch(error){showError(error)}finally{button.disabled=false}
    });
    if(item.path)cover.append(act('play','Reproduzir '+item.titulo,()=>play(item.path)));
    const heading=node('div');heading.className='song-heading';heading.append(node('h2',item.titulo));
    const metadata=node('div');metadata.className='song-metadata';
    heading.append(iconButton('eye','Mostrar ou ocultar informações',()=>metadata.hidden=!metadata.hidden));
    inspector.replaceChildren(cover,heading,node('small',[item.artista,item.album].filter(Boolean).join(' · ')));
    const actions=node('div');actions.className='song-actions';
    actions.append(act('edit','Editar como nova versão',()=>{
      setMode(1);
      for(const key of ['titulo','album','artista','estilo','letra','idioma','segundos','seed','top_k','top_p','temperatura','etapas'])if(item[key]!=null)form.elements[key].value=item[key];
      form.elements.vocal.value=item.vocal||'auto';form.elements.titulo.value=item.titulo+' (versão)';form.elements.instrumental.checked=!!item.instrumental;draw();form.elements.titulo.focus();
    }));
    if(item.path){
      actions.append(act('mix','Remasterizar em nova faixa',async()=>{status.textContent='Remasterizando…';await importMusic(await master(item));await update();status.textContent='Master salva na biblioteca.'}));
      const like=act('heart','Curtir faixa',async()=>{await library.like(item.path);syncLikes()});like.dataset.favorite=item.path;actions.append(like);
      actions.append(act('comment','Comentários locais',()=>{
        const panel=document.createElement('dialog'),text=document.createElement('textarea'),key='beethoven:comentario:'+item.id;
        text.value=localStorage.getItem(key)||'';text.setAttribute('aria-label','Comentário');const save=node('button','Salvar'),close=node('button','Cancelar');
        save.onclick=()=>{localStorage.setItem(key,text.value);panel.close()};close.onclick=()=>panel.close();
        panel.append(node('h3','Comentário neste navegador'),text,save,close);dialog.append(panel);panel.onclose=()=>panel.remove();panel.showModal();
      }),act('share','Compartilhar faixa',async()=>{
        const file=await audioFile(item);
        if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file],title:item.titulo});return}
        download(file);status.textContent='Arquivo exportado para compartilhar.';
      }),act('download','Baixar áudio',async()=>download(await audioFile(item))));
    }else{
      const process=node('button','Processar com YuE2');process.disabled=!['rascunho','falhou'].includes(item.status);
      process.onclick=async()=>{process.disabled=true;status.textContent='';trackedJob=item.id;announce(item.titulo+' · Enviando ao YuE2…',true);try{await request('criacoes/'+item.id+'/processar',{},'POST',{});await update()}catch(e){announce(item.titulo+' · '+e.message);showError(e);process.disabled=false}};actions.append(process);
    }
    inspector.append(actions,metadata);syncLikes();
    if(item.estilo){metadata.append(node('h4','Estilos e tags'));const tags=node('div');tags.className='song-tags';for(const tag of item.estilo.split(/[,;]/).map(t=>t.trim()).filter(Boolean))tags.append(node('span',tag));metadata.append(tags)}
    for(const [label,value] of [['Letra',item.letra],['Modelo',item.modelo],['Semente',item.seed]])if(value!=null&&value!=='')metadata.append(node('h4',label),node('p',value));
  }
  async function update(){
    clearTimeout(timer);
    const jobs=await request('criacoes');
    fingerprint=JSON.stringify(jobs);
    const items=await Promise.all(jobs.map(async job=>{
      const item=await request('criacoes/'+job.id);
      if(item.path)Object.assign(item,await request('detalhes',{path:item.path}));
      return item;
    }));
    if(!dialog.isConnected)return;
    const active=items.filter(i=>['enviando','na fila'].includes(i.status));
    if(active.length){
      trackedJob=active.find(i=>i.id===trackedJob)?.id||active[0].id;
      announce(active.map(i=>i.titulo+' · '+(i.fase||'Enviando ao YuE2')).join(' | '),true);
    }else{
      const last=items.find(i=>i.id===trackedJob);
      if(last)announce(last.titulo+' · '+(last.path?'Pronta para ouvir':last.status));
    }
    const known=new Set(items.map(t=>t.path));
    for(const t of await request('faixas')){
      if(known.has(t.path))continue;
      const meta=await request('detalhes',{path:t.path});
      items.push({...meta,id:t.path,path:t.path,titulo:meta.title,artista:meta.artist,status:'Biblioteca'});
    }
    if(!dialog.isConnected)return;
    list.replaceChildren();
    for(const item of items){
      const row=node('button');row.dataset.id=item.id;row.className='studio-track';
      const text=node('span');text.append(node('strong',item.titulo),node('small',item.artista||item.album),node('small',item.estilo||item.status));
      row.append(artwork(item),text,node('small',item.duration?Math.floor(item.duration/60)+':'+String(Math.floor(item.duration%60)).padStart(2,'0'):(item.fase||item.status)));
      row.onclick=()=>select(item);list.append(row);
    }
    if(items.length)select(items.find(i=>i.id===selected)||items.find(i=>i.cover)||items[0]);
    else list.append(node('p','Suas faixas aparecerão aqui.'));
    if(active.length)timer=setTimeout(()=>update().catch(retry),2500);
    else {await refresh();if(dialog.isConnected)timer=setTimeout(()=>monitor().catch(retry),4000)}
  }
  form.onsubmit=async event=>{
    event.preventDefault();const button=dialog.querySelector('button[type=submit]');button.disabled=true;
    try{
      const data=Object.fromEntries(new FormData(form));data.instrumental=form.elements.instrumental.checked;delete data.imagem;delete data.voz;
      if(data.seed==='')delete data.seed;else data.seed=Number(data.seed);
      const voice=voicePane.hidden||!mix.checked?null:editor.file();
      if(voice){status.textContent='Enviando gravação…';data.referencia=await importMusic(voice);}
      data.ganho=Number(data.ganho||100);
      data.capa=canvas.toDataURL('image/jpeg',0.85).split(',')[1];data.rascunho=true;data.segundos=Number(data.segundos);
      selected=(await request('criacoes',{},'POST',data)).id;status.textContent='Rascunho salvo. Selecione Processar com YuE2 nos detalhes.';await update();
    }catch(e){showError(e)}finally{button.disabled=false}
  };
  update().catch(retry);
}

export async function importMusic(file){
  const size=512*1024;let id='';
  for(let offset=0;offset<file.size;offset+=size){
    const bytes=new Uint8Array(await file.slice(offset,offset+size).arrayBuffer());
    let binary='';
    for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
    const result=await request('importar',{},'POST',{id,nome:file.name,total:file.size,offset,dados:btoa(binary)});
    id=result.id;
  }
  return 'Importadas/'+id+'/'+file.name;
}
