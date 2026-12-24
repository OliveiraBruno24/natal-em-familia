# Como criar um jogo

Um arquivo `jogos/<id>.js`, script comum (sem import), tudo dentro de `{ }`, que chama:

```js
Natal.registrar({
  id: 'pescaria', nome: 'Pescaria no gelo', resumo: 'até 5 palavras',
  regras: ['3 frases curtas', 'de no máximo 10 palavras', 'cada'],
  duracao: 90,                 // segundos
  movimento: true,             // opcional: pede permissão do giroscópio
  camera: true,                // opcional: ctx.stream traz a câmera (ou null)
  montar(ctx) {},              // desenha a cena (a contagem 3-2-1 aparece por cima)
  largar(ctx) {}               // opcional: chamado quando a contagem acaba
})
```

A base já desenha: pontos, relógio, líder, contagem, resultado. O jogo só usa `ctx.palco`.

ctx:
- `palco` elemento (position:relative, touch-action:none); `tela()` devolve `{c,g,l,a}`: canvas, contexto 2D, largura e altura em px CSS (mudam; `aoMudar` é opcional)
- `quadro((dt,t)=>)` laço de animação; `cada(ms,f)`, `depois(ms,f)`, `evento(alvo,tipo,f,opts)`, `aoLimpar(f)`: tudo é limpo sozinho no fim
- `rolando()` só é true depois da contagem: ignore toques antes; `restante()` segundos; `duracao`
- `somar(n)`, `definirPontos(n)`, `pontos()`; mire 100 a 1000 pontos numa boa partida
- `terminar()` avisa que este jogador acabou (a rodada acaba quando todos acabam)
- `eu` {uid,n,nome,time}; `jogadores()` com {uid,n,nome,time,on,pontos}; time 0 = Noel (vermelho), 1 = Duendes (verde)
- `enviar(chave,dados,uidOpcional)` vai para os OUTROS celulares; `ouvir(chave,(dados,jogador)=>)`. No máximo 5 envios por segundo
- `aleatorio()` 0..1 com a mesma semente em todos os celulares (a mesma sequência para todos)
- `solo` treino sem rede: o jogo tem de ser jogável; `dono` true só em um celular
- `som(nome)`: ponto erro toque bipe vai arremesso neve madeira agua motor sino vitoria; `vibrar(ms)`; `aviso(texto)`; `esc(texto)` para nomes em HTML
- `stream` câmera traseira

Opcionais no registro: `cooperativo: true` (sem placar de times) e `resultado()` → `{titulo, texto}` para a tela final.

Regras: não edite nada fora do seu arquivo. CSS próprio: um <style> dentro do palco, com classes de prefixo próprio. Quem entra atrasado ou reconecta chama `montar` de novo: não quebre.

## Telão (TV ou navegador)
Uma tela pode entrar na sala como telão (não é jogador). Sem fazer nada, ela mostra o placar ao vivo. Para ter tela própria, acrescente `montarTV(ctx)` e, se quiser, `largarTV(ctx)`: mesmo ctx, com `ctx.tv === true`, `eu.n === 0`, tela deitada (ex.: 1280x720 ou 1920x1080). O telão envia e ouve mensagens como os outros (quem recebe vê o jogador como undefined). Nos celulares, `ctx.temTV()` diz se há telão agora.

## Folhas numeradas
`Marcadores.ler(video, regiao)` devolve quem aparece na câmera: ver js/marcadores.js.

## Medição
`js/medir.js` manda eventos anônimos ao PostHog (jogo, duração, quantidade de pessoas, conexão, quadros por segundo, erros). Nunca mande nomes, código da sala ou texto digitado. Um jogo novo não precisa fazer nada: a base mede sozinha.
