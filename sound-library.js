import {request} from './audio-api.js';
import {audioFile,iconButton} from './studio-actions.js';
import {artwork} from './capas.js';

export function showSoundLibrary(trigger, useFile) {
  const dialog = document.createElement('dialog');
  dialog.className = 'sound-library';
  dialog.setAttribute('aria-labelledby','sound-library-title');
  dialog.innerHTML = '<header><h2 id="sound-library-title">Sons da biblioteca</h2><button type="button" aria-label="Fechar">×</button></header><p role="status">Carregando sons…</p><section></section>';
  const status = dialog.querySelector('[role=status]');
  const grid = dialog.querySelector('section');
  let revision = 0, sound, url, playing;
  function stop() {
    revision++;
    sound?.unload();
    sound = undefined;
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    if (playing) playing.setAttribute('aria-pressed','false');
    playing = undefined;
  }
  dialog.querySelector('header button').onclick = () => dialog.close();
  dialog.onclose = () => { stop(); dialog.remove(); trigger.focus(); };
  document.body.append(dialog);
  dialog.showModal();
  async function load() {
    const tracks = await request('faixas');
    status.textContent = tracks.length ? '' : 'A biblioteca ainda está vazia.';
    for (const track of tracks) {
      if (!dialog.open) return;
      const meta = await request('detalhes',{path:track.path}).catch(() => ({}));
      if (!dialog.open) return;
      const title = meta.title || track.title || track.path.split('/').pop();
      const item = {path:track.path,titulo:title};
      const card = document.createElement('article');
      const preview = iconButton('play','Ouvir prévia de '+title, async () => {
        const toggleOff = playing === preview;
        stop();
        status.textContent = '';
        if (toggleOff) return;
        const id = revision;
        playing = preview;
        preview.setAttribute('aria-pressed','true');
        status.textContent = 'Carregando '+title+'…';
        try {
          const file = await audioFile(item);
          if (id !== revision || !dialog.open) return;
          url = URL.createObjectURL(file);
          sound = new Howl({src:[url],format:[file.name.split('.').pop()],html5:true,
            sprite:{preview:[0,10000]},onplay:()=>{status.textContent='Ouvindo '+title;},
            onend:()=>{stop();status.textContent='';},onplayerror:()=>{stop();status.textContent='Falha ao reproduzir '+title;}});
          sound.play('preview');
        } catch (e) { if (id === revision) { stop(); status.textContent=e.message; } }
      });
      preview.prepend(artwork({...meta,title}));
      const name = document.createElement('strong');
      name.textContent = title;
      const choose = document.createElement('button');
      choose.type = 'button';
      choose.textContent = 'Usar som';
      choose.setAttribute('aria-label','Usar '+title);
      choose.onclick = async () => {
        stop();
        const id = revision;
        status.textContent = 'Abrindo '+title+'…';
        try {
          const file = await audioFile(item);
          if (id !== revision || !dialog.open) return;
          await useFile(file);
          if (dialog.open) dialog.close();
        } catch (e) { if (id === revision) status.textContent=e.message; }
      };
      card.append(preview,name,choose);
      grid.append(card);
    }
  }
  load().catch(e => {status.textContent=e.message;});
  return dialog;
}
