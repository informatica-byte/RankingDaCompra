# Reprodução automática do feed — 07/12/2026

A pedido do usuário, o cartão que ocupa pelo menos 65% da área do feed inicia automaticamente sem som. Ao sair da área visível, o player anterior é removido antes de criar o próximo. A troca de categoria segue a mesma regra, com apenas um player. Ocultar a página interrompe a reprodução. Fechar o vídeo respeita a pausa enquanto o mesmo cartão permanece selecionado. O controle “Automático” permite desligar e voltar ao modo manual; o play nativo do YouTube continua disponível caso o navegador bloqueie a tentativa automática.

Cada nova reprodução automática é silenciada também por `YT.Player.mute()` ao ficar pronta. O áudio pode ser ativado nos controles do YouTube; não se presume autorização para som automático no próximo vídeo. A API do player é pública, sem chave ou API paga, e seus callbacks verificam se o iframe ainda está conectado para não reiniciar vídeos descartados durante uma troca rápida.

Os embeds e a API do YouTube passam a carregar na abertura do feed, sem o toque prévio da primeira versão. O botão Automático desliga as próximas reproduções. Não há alteração em cadastros, vídeos cadastrados, afiliados, catálogo, preços, regras externas ou eventos de medição.

Evidência local em navegador, 390 × 844: primeiro e segundo vídeos com `paused=false` e `muted=true`, sem toque no play; um único iframe ativo. Automático desligado: terceiro cartão sem player. Filtro Casa: contador 1/3 e um player, sem excesso horizontal. Não é evidência de execução em aparelho físico nem garantia de autoplay em todos os navegadores.

Referências: https://developers.google.com/youtube/player_parameters e https://developer.chrome.com/blog/autoplay/ .
