# Montagem do vídeo da TRINCÔ

`video-trinco-montagem.mp4`: vídeo pronto (1080×1920, 60 qps, 23,6 s).

Para gerar de novo:

1. Gere o site estático e aponte a variável `OUT` para a pasta `out`.
2. `node grava.mjs abre` (e `tampa`, `projeto`, `novo`, `pc`) grava as cenas do site em `q/`. Para `abre`, use `INI=0.05`.
3. Copie a fonte Segoe Print Bold do Windows para `ed/segoeprb.ttf`.
4. `node monta.mjs parte 0 1` monta os quadros finais em `q/fim`.
5. `python som.py musica.m4a` cria `som.wav`, com a música cortada na virada.
6. Junte os quadros e o som com o ffmpeg.

Precisa de Node com `playwright-core`, Microsoft Edge, Python com numpy e ffmpeg.
A música e a fonte não estão separadas nesta pasta.
