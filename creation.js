import {request} from './audio-api.js';

export function studio(refresh,play){
  const dialog=document.createElement('dialog');
  dialog.className='composition';
  dialog.innerHTML='<header><h2>Estúdio de música</h2><button aria-label="Fechar">×</button></header><form><label>Título<input name="titulo" required maxlength="100"></label><label>Álbum<input name="album" required maxlength="100"></label><label>Artista<input name="artista" required maxlength="100"></label><label>Capa do álbum<input name="imagem" type="file" accept="image/*"></label><canvas width="400" height="400" aria-label="Prévia da capa"></canvas><label>Prompt · estilo e instrumentos<textarea name="estilo" required maxlength="1600" placeholder="Bossa nova, violão e voz suave"></textarea></label><label>Letra<textarea name="letra" rows="4" maxlength="6000" placeholder="[Verse]"></textarea></label><label>Duração máxima em segundos<input type="number" name="segundos" min="5" max="180" value="30" required></label><button type="submit">Salvar rascunho</button></form><output role="status"></output><h3>Minhas criações</h3><section></section>';
  document.body.append(dialog);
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
  let timer;
  const showError=e=>status.textContent=e.message;
  dialog.querySelector('header button').onclick=()=>dialog.close();
  dialog.onclose=()=>{clearTimeout(timer);dialog.remove()};
  async function update(){
    clearTimeout(timer);
    const jobs=await request('criacoes');
    const nodes=[];let waiting=false;
    for(const job of jobs.reverse()){
      const item=await request('criacoes/'+job.id);
      const row=document.createElement('details'),title=document.createElement('summary'),recipe=document.createElement('p');
      title.textContent=item.titulo+' · '+item.status;
      recipe.textContent=[item.artista,item.album,item.estilo,item.letra,'Semente '+item.seed,item.modelo].filter(Boolean).join('\n');
      row.append(title,recipe);
      if(['rascunho','falhou'].includes(item.status)){
        const process=document.createElement('button');process.textContent='Processar com YuE2';
        process.onclick=async()=>{process.disabled=true;try{await request('criacoes/'+job.id+'/processar',{},'POST',{});await update()}catch(e){showError(e);process.disabled=false}};
        row.append(process);
      }
      if(item.path){
        const button=document.createElement('button');button.textContent='Ouvir';button.onclick=async()=>{try{await play(item.path);dialog.close()}catch(e){showError(e)}};row.append(button);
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
    event.preventDefault();const button=form.querySelector('button');button.disabled=true;
    try{
      const data=Object.fromEntries(new FormData(form));delete data.imagem;data.capa=canvas.toDataURL('image/jpeg',0.85).split(',')[1];data.rascunho=true;data.segundos=Number(data.segundos);
      await request('criacoes',{},'POST',data);status.textContent='Rascunho salvo. Abra a faixa em Minhas criações para processar.';await update();
    }catch(e){showError(e)}finally{button.disabled=false}
  };
  dialog.showModal();update().catch(showError);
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
}
