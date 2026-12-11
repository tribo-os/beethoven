# Beethoven

biblioteca musical, playlists e reprodução de áudio.

Aplicativo web da Loja. Para instalar, sincronize o catálogo oficial e selecione o aplicativo. O player usa o serviço media.music do Workspace. O código Python em servidor documenta o provedor usado pelo Estúdio.

## Integração com o Tribo OS

O manifesto `tribo.json` define a identidade permanente, as dependências, as permissões declaradas e a entrada. Preserve o UUID ao atualizar ou renomear o projeto.

Serviços fornecidos — audio.library

Dependências — media.music

## Licença

O código próprio segue a licença BSD-2-Clause. As bibliotecas e fontes de terceiros mantêm suas licenças. A licença do código não se estende às marcas e ilustrações.

## Música por prompt

Em **Criar música**, informe o título, a descrição musical, a letra opcional e a duração máxima. O ComfyUI usa o workflow YuE2 e salva o MP3 na biblioteca Music/Beethoven. Cada criação mantém a letra, a semente e o workflow exato no arquivo criacao.json. O player lê capas embutidas e capas do álbum e usa a forma de onda como miniatura alternativa. Em **Adicionar arquivos**, selecione uma ou mais faixas locais.

O provedor media.music do Saci precisa incluir o módulo de composição. No computador com a GPU, instale o checkpoint yue2_3b_int8_convrot.safetensors no ComfyUI. Em **Criar música → Servidor ComfyUI**, informe a URL local ou remota e clique em **Testar e salvar**. O endereço é salvo por usuário. O serviço usa http://127.0.0.1:8188 por padrão. Para usar uma GPU na rede, configure a URL do ComfyUI em /usr/local/etc/tribo-comfyui.url no servidor Tribo. A geração e a reprodução funcionam sem acesso à internet uma vez instalados o modelo e o runtime.
