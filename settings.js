import {cutBackdrop} from './portrait.js';
import {request} from './audio-api.js';

export function openSettings(){
  if(document.querySelector('.beethoven-settings'))return;
  const dialog=document.createElement('dialog');
  dialog.className='beethoven-settings';
  dialog.setAttribute('aria-label','Perfil e configurações');
  dialog.innerHTML=`<header><h2>Perfil e configurações</h2><button type="button" aria-label="Fechar">×</button></header>
  <nav aria-label="Configurações"><button>Perfil</button><button>Servidores</button><button>Privacidade</button></nav>
  <section><div class="music-profile"><span></span></div><h3 data-name></h3><p data-account></p>
  <label>Fundo do perfil no Beethoven <input type="color" disabled></label>
  <label>Imagem de fundo <input type="file" accept="image/*" disabled></label>
  <label hidden data-cut-label><span><input type="checkbox" data-cut> Remover fundo uniforme da foto</span></label><button data-reset disabled>Restaurar fundo</button><p role="status"></p></section>
  <section hidden><h3>ComfyUI</h3><label>Endereço do servidor<input type="url" placeholder="http://127.0.0.1:8188"></label><button data-save>Testar e salvar</button><p role="status"></p></section>
  <section hidden><h3>Privacidade</h3><p>A biblioteca pertence à sua conta do Tribo. O servidor ComfyUI selecionado recebe os dados usados na geração musical.</p></section>`;
  document.body.append(dialog);dialog.showModal();
  dialog.querySelector('header button').onclick=()=>dialog.close();
  dialog.onclose=()=>dialog.remove();
  const pages=[...dialog.querySelectorAll('section')],tabs=[...dialog.querySelectorAll('nav button')];
  function select(i){pages.forEach((p,n)=>p.hidden=n!==i);tabs.forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));}
  tabs.forEach((b,i)=>b.onclick=()=>select(i));select(0);
  const [profile,servers]=pages;
  const preview=profile.querySelector('.music-profile'),avatar=preview.firstChild;
  const color=profile.querySelector('[type=color]'),file=profile.querySelector('[type=file]'),reset=profile.querySelector('[data-reset]');
  const message=profile.querySelector('[role=status]');
  request('perfil').then(account=>{
    profile.querySelector('[data-name]').textContent=account.nome;
    profile.querySelector('[data-account]').textContent=account.usuario;
    if(account.foto){const img=new Image();img.alt=account.nome;avatar.append(img);
      const toggle=profile.querySelector('[data-cut]'),key='beethoven:portrait-cut:'+account.usuario;
      const original=new Image();original.onload=()=>{
        profile.querySelector('[data-cut-label]').hidden=false;
        toggle.checked=localStorage.getItem(key)==='1';
        const draw=()=>{img.src=toggle.checked?cutBackdrop(original):account.foto;avatar.style.background=toggle.checked?'transparent':'';};
        toggle.onchange=()=>{localStorage.setItem(key,toggle.checked?'1':'0');draw();};draw();
      };original.src=account.foto;}
    else avatar.textContent=account.nome.split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase();
    const key='beethoven:profile-background:'+account.usuario;
    function apply(value){preview.style.backgroundImage=value.startsWith('data:image/jpeg;base64,')?'url('+value+')':'';preview.style.backgroundColor=/^#[\da-f]{6}$/i.test(value)?value:'';color.value=preview.style.backgroundColor?value:'#354045';}
    function save(value){try{if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);apply(value);message.textContent='';}catch{message.textContent='Falha ao salvar o fundo neste navegador.';}}
    apply(localStorage.getItem(key)||'');color.disabled=file.disabled=reset.disabled=false;
    color.onchange=()=>save(color.value);reset.onclick=()=>save('');
    file.onchange=async()=>{if(!file.files[0])return;try{const image=await createImageBitmap(file.files[0]);const canvas=document.createElement('canvas');canvas.width=480;canvas.height=180;
      const scale=Math.max(480/image.width,180/image.height);canvas.getContext('2d').drawImage(image,(480-image.width*scale)/2,(180-image.height*scale)/2,image.width*scale,image.height*scale);image.close();save(canvas.toDataURL('image/jpeg',.85));}catch{message.textContent='Imagem de fundo inválida.';}};
  }).catch(e=>message.textContent=e.message);
  const address=servers.querySelector('input'),button=servers.querySelector('button'),status=servers.querySelector('[role=status]');
  let loaded=false;
  tabs[1].onclick=async()=>{select(1);if(loaded)return;address.disabled=button.disabled=true;
    try{address.value=(await request('servidor')).url;loaded=true;}catch(e){status.textContent=e.message;}finally{address.disabled=button.disabled=false;}};
  button.onclick=async()=>{address.disabled=button.disabled=true;status.textContent='Verificando o YuE2…';
    try{address.value=(await request('servidor',{},'POST',{url:address.value.trim()})).url;status.textContent='Conexão verificada. Endereço salvo.';}
    catch(e){status.textContent=e.message;}finally{address.disabled=button.disabled=false;}};
}
