# Entrada por vídeos — 07/12/2026

O acesso sem parâmetros à página inicial passa a abrir o feed vertical. Os vídeos são os já cadastrados em `youtubeShowcaseItems`, validados pelo mesmo seletor da vitrine. O player só carrega após toque; os controles do YouTube gerenciam som e pausa. Passar a outro cartão, trocar a categoria ou ocultar a página remove o player anterior.

`/?catalogo=1` mantém catálogo, Top 6, busca, guias e comparativos. URLs com parâmetros ou fragmentos continuam abrindo a experiência anterior. Sem JavaScript o conteúdo estático anterior permanece disponível. A interface em `/videos/` inclui acesso ao catálogo e à privacidade, divulgação de afiliados e aviso sobre condições da época da gravação.

`scripts/build-video-feed.mjs` usa somente catálogo, configuração pública e fichas locais; não consulta Firestore ou marketplaces. Copia os links exatos de afiliado das fichas correspondentes e exclui destinos sem vínculo válido. A geração normal de `build-informational-home.mjs` atualiza também `videos/dados.json`; a lista de arquivos gerados do workflow foi ampliada somente com esse caminho. Agenda, autenticação e parâmetros do workflow permanecem intactos. Esta implantação não precisa executar o gerador principal.

Base oficial: `7b8914912c22e7dd932dd2bad2b5a11ec0c9c933`, obtida por clone separado; nenhum histórico sanitizado foi enviado. Inventário inicial: 14 vídeos, 571 produtos e 627 URLs. Validação geral e 1.608 testes locais aprovados. Navegador a 390 × 844 confirmou o feed na entrada, filtro Casa com três itens e retorno ao catálogo com Top 6 e guias. A reprodução individual de todos os vídeos e teste em aparelho físico não fazem parte dessa evidência.

Cadastros, IDs, variantes, preços internos, histórico, links de afiliado, configuração pública e sitemap preservados. Não foram acrescentadas métricas personalizadas, serviços pagos ou chamadas ao Firebase. A página inicial conserva seus metadados e conteúdo estático; a transição visual usa uma interface isolada em iframe da mesma origem.

Reversão: remover a referência a `video-home.js` do HTML e de `withVideoHome` retorna a entrada anterior; não é necessário restaurar catálogo ou serviços externos.
