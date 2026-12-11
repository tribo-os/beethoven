import {request} from './audio-api.js';

export function studio(refresh,play){
  if(document.querySelector('.composition'))return;
  const dialog=document.createElement('article');
  dialog.className='composition';
  dialog.innerHTML=`<header><div><h2>Criar música</h2></div><button type="button" aria-label="Fechar">×</button></header>
<div class="studio-body"><form id="composition-editor">
<div class="studio-modes" role="group" aria-label="Modo de criação"><button type="button" aria-pressed="true">Simples</button><button type="button" aria-pressed="false">Personalizado</button></div><fieldset><legend>Composição</legend>
<label>Descrição musical<textarea name="estilo" required maxlength="1600" rows="3" placeholder="Descreva o ritmo, os instrumentos e o clima da faixa"></textarea></label>
<div class="studio-tags" aria-label="Adicionar estilo"><button type="button" data-tag="Bossa nova">Bossa nova</button><button type="button" data-tag="Eletrônica">Eletrônica</button><button type="button" data-tag="Acústico">Acústico</button></div>
<label class="custom-control">Letra<textarea name="letra" rows="4" maxlength="6000" placeholder="Escreva a letra ou deixe em branco para um instrumental"></textarea></label>
<div class="studio-tags custom-control"><button type="button" data-part="[Verse]">+ Verso</button><button type="button" data-part="[Chorus]">+ Refrão</button><button type="button" data-part="[Bridge]">+ Ponte</button></div></fieldset>
<fieldset class="custom-control"><legend>Remix com sua voz</legend><label>Gravação vocal<input name="voz" type="file" accept=".mp3,.wav,.m4a,.flac,.ogg,.opus"></label>
<small>A voz entra desde o início, sobre o acompanhamento gerado pelo YuE2.</small><audio controls hidden></audio>
<label>Volume da voz<input type="range" name="ganho" min="10" max="150" value="100"></label></fieldset>
<fieldset><legend>Ficha da faixa</legend><label>Título<input name="titulo" required maxlength="100"></label><div class="studio-pair"><label>Álbum<input name="album" required maxlength="100"></label><label>Artista<input name="artista" required maxlength="100"></label></div><div class="studio-pair"><label>Duração (s)<input name="segundos" type="number" min="5" max="180" value="30" required></label><label>Semente opcional<input type="number" name="seed" min="0" max="2147483647" placeholder="Aleatória"></label></div><div class="studio-art"><canvas width="400" height="400" aria-label="Capa do álbum"></canvas><label>Imagem do álbum<input name="imagem" type="file" accept="image/*"></label></div></fieldset>
</form><aside><h3>Minhas criações</h3><section></section></aside></div>
<footer><output role="status"></output><button type="submit" form="composition-editor">Salvar rascunho</button></footer>
`;
  document.querySelector('main').append(dialog);
  const form=dialog.querySelector('form'),list=dialog.querySelector('section'),status=dialog.querySelector('output');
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
  let previewURL='';
  const preview=form.querySelector('audio');
  form.elements.voz.onchange=()=>{
    if(previewURL)URL.revokeObjectURL(previewURL);
    const file=form.elements.voz.files[0];
    previewURL=file?URL.createObjectURL(file):'';
    if(file)preview.src=previewURL;else preview.removeAttribute('src');
    preview.hidden=!file;
  };
  for(const button of form.querySelectorAll('[data-tag],[data-part]')){
    button.onclick=()=>{
      const part=button.dataset.part;
      const field=part?form.elements.letra:form.elements.estilo;
      field.setRangeText((field.value?(part?'\n':', '):'')+(part||button.dataset.tag),field.selectionEnd,field.selectionEnd,'end');
      field.focus();
    };
  }
  let timer;
  const showError=e=>status.textContent=e.message;
  dialog.querySelector('header button').onclick=()=>dialog.close();
  dialog.close=()=>{clearTimeout(timer);if(previewURL)URL.revokeObjectURL(previewURL);image?.close();dialog.remove()};
  async function update(){
    clearTimeout(timer);
    const jobs=await request('criacoes');
    const nodes=[];let waiting=false;
    for(const job of jobs.reverse()){
      const item=await request('criacoes/'+job.id);
      const row=document.createElement('details'),title=document.createElement('summary'),recipe=document.createElement('p');
      title.textContent=item.titulo+' · '+item.status;
      recipe.textContent=[item.artista,item.album,item.referencia?.split('/').pop(),item.estilo,item.letra,'Semente '+item.seed,item.modelo].filter(Boolean).join('\n');
      row.append(title,recipe);
      if(['rascunho','falhou'].includes(item.status)){
        const process=document.createElement('button');process.textContent='Processar com YuE2';
        process.onclick=async()=>{process.disabled=true;try{await request('criacoes/'+job.id+'/processar',{},'POST',{});await update()}catch(e){showError(e);process.disabled=false}};
        row.append(process);
      }
      if(item.path){
        const button=document.createElement('button');button.textContent='Ouvir';button.onclick=async()=>{try{await play(item.path)}catch(e){showError(e)}};row.append(button);
      }else if(item.status==='na fila')waiting=true;
      nodes.push(row);
    }
    if(!dialog.isConnected)return;
    const opened=new Set([...list.querySelectorAll('details[open]')].map(el=>el.dataset.id));
    nodes.forEach((node,i)=>{node.dataset.id=jobs[i].id;node.open=opened.has(node.dataset.id)});
    list.replaceChildren(...nodes);
    if(waiting)timer=setTimeout(()=>update().catch(showError),2500);
    else await refresh();
  }
  form.onsubmit=async event=>{
    event.preventDefault();const button=dialog.querySelector('button[type=submit]');button.disabled=true;
    try{
      const data=Object.fromEntries(new FormData(form));delete data.imagem;delete data.voz;
      if(data.seed==='')delete data.seed;else data.seed=Number(data.seed);
      const voice=form.elements.voz.files[0];
      if(voice&&!form.elements.voz.disabled){status.textContent='Enviando gravação…';data.referencia=await importMusic(voice);}
      data.ganho=Number(data.ganho||100);
      data.capa=canvas.toDataURL('image/jpeg',0.85).split(',')[1];data.rascunho=true;data.segundos=Number(data.segundos);
      await request('criacoes',{},'POST',data);status.textContent='Rascunho salvo. Abra a faixa em Minhas criações para processar.';await update();
    }catch(e){showError(e)}finally{button.disabled=false}
  };
  update().catch(showError);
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
