# Planta-mestra do Ranking da Compra

> Documento de arquitetura, continuidade e reconstrução do sistema.
> Fonte oficial: `informatica-byte/RankingDaCompra`, branch `main`.
> Domínio público: <https://rankingdacompra.com.br/>.
> Data da fotografia técnica: 06/10/2026. Consulte também `CORRECOES-AUDITORIA-20261004.md` para o contrato de publicação e proteção gradual.

## 1. Para que serve esta planta

Deduplicação segura (26/10/2026): `scripts/product-deduplication.mjs` separa campanha, catálogo e anúncio. Consolidar páginas exige anúncio explícito, título igual normalizado e catálogos compatíveis, com prova par a par; campos antigos, texto técnico, título isolado e afiliado curto não autorizam união. Aliases históricos verificam o anúncio real. O validador mantém colisões de anúncio/botão bloqueadas e recusa fonte e compra explicitamente contraditórias. Ver `DEDUPLICACAO-SEGURA-20261026.md`. Não há escrita de preços/cadastros ou execução de conferência nesse reparo.

Reparos da auditoria de 25/10/2026: mínimo do robô alinhado à versão publicada 2.4.14. Atualizações não recarregam formulários nem reiniciam filas. Home e painéis técnicos possuem CSP em meta para bloquear objetos, base externa e envio de formulários a outra origem, além de Referrer-Policy em meta. Isso não substitui HSTS, X-Content-Type-Options ou frame-ancestors em cabeçalhos HTTP da hospedagem. Ver `REPAROS-AUDITORIA-20261025.md`.

Investigação App Check de 25/10/2026: o diagnóstico local distingue recusas na troca de token (`initial-throttle`) de tentativas barradas localmente pela espera do SDK (`throttled`), exibe a última falha em UTC e identifica os registros como históricos. HTTP associado a `throttled` vem da recusa anterior, não de uma nova resposta. O painel móvel orienta preservar o formulário aberto e aguardar sem repetir ações; não recomenda recarregar, fechar o navegador ou trocar de painel como solução. Inicialização oficial, renovação automática, configurações de proteção e cobrança permanecem intactas. Ver `APP-CHECK-INVESTIGACAO-20261025.md`; HTTP 401 ainda não tem causa raiz comprovada.

Este documento permite que uma pessoa ou outra IA compreenda, mantenha e reconstrua o Ranking da Compra sem depender do histórico de uma conversa. Ele descreve a estrutura pública, os painéis, os dados, as automações, as integrações e os controles de segurança.

O repositório é a fonte de verdade do código. Antes de qualquer reparo, sempre baixar a versão mais recente da branch `main`. Nunca substituir silenciosamente arquivos locais que tenham alterações não publicadas: primeiro mostrar a diferença e preservar uma cópia.

O repositório sozinho **não é um backup completo**. Firestore, Firebase Authentication, regras e índices do Firebase, App Check/reCAPTCHA, segredos do GitHub, DNS, domínio, Google Analytics e Search Console vivem fora dele. A seção 13 explica como preservar esses componentes.

## 2. Resumo do produto

Correção editorial de 24/10/2026: páginas selecionadas podem ser aliases de um cadastro consolidado. A revisão segue somente um atalho local gerado, exige canonical e refresh iguais e valida o modelo e o Product JSON-LD da página principal. URLs externas, loops, cadeias, outro modelo e páginas ativas sem a seção editorial continuam bloqueados. Stubs explícitos de pausa/retirada permanecem sem oferta. O marcador `[preservar-precos]` no commit ativa a proteção de preços nos dois passos do workflow de sitemap, inclusive em push; não modifica o Firestore nem o robô.

Robô 2.4.14 (24/10/2026): corrige a leitura de “i5-6º” como “i5, 6ª geração”; recuperação de redirecionamento exige o anúncio solicitado visível, título compatível e duas leituras estáveis do preço principal. Diagnósticos locais de falha incluem etapa, título encontrado, caminho público final, IDs e contagem de blocos de preço, sem HTML ou parâmetros de URL. Não altera preços na instalação nem reinicia conferências. Ver `docs/CONFERENCIA-PENDENTES-20261024.md`.

Correção de 24/10/2026: o aviso de duplicidade da publicação expressa oferece “Preparar oferta relâmpago neste cadastro”. O atalho abre somente o documento identificado, sem duplicar, alterar links ou confirmar preços automaticamente; exige conferir preços e prazo antes de salvar. A validação de substituição separa campanhas `deal:MLB...`, catálogo e anúncio, mantendo o bloqueio para IDs de anúncios realmente contraditórios.

O Ranking da Compra é um portal brasileiro de descoberta, análise e comparação de produtos com monetização por links de afiliados. A experiência pública combina:

- vitrine de promoções do dia e ofertas relâmpago;
- Top 6 semanal;
- comparativo editorial semanal de cinco produtos, com aprovação humana;
- páginas individuais de produto com preço, histórico, prós, contras e dados técnicos;
- guias `melhores-*` por categoria;
- busca estática rápida;
- duas opções de compra no mesmo cadastro: Mercado Livre e, quando informado, Shopee;
- compartilhamento, canal de ofertas no WhatsApp, temas sazonais e o mascote Ranki;
- Estúdio do Ranki para vídeos verticais narrados e envio opcional ao YouTube;
- administração pelo painel completo e pelo painel de celular.

O site é estático na hospedagem, mas lê e grava dados operacionais no Firebase. O GitHub Actions transforma os dados do Firestore em páginas HTML, índices e arquivos JSON para reduzir leituras do Firebase, melhorar velocidade, compartilhamento e indexação.

## 3. Arquitetura geral

```text
Administrador
  |-- dashboard.html ----------- Firebase Auth / Firestore / Firebase AI
  |-- painel-celular.html ------ Firebase Auth / Firestore / Firebase AI
  |                                  |
  |                                  +-- produtos, categorias, configurações,
  |                                      visitas e mlbSolicitacoes
  |
  +-- GitHub Actions (ações manuais e agendadas)
       |-- resolve links Mercado Livre
       |-- confere preços/disponibilidade em lote
       |-- gera páginas, comparativos, busca, Top 6 e sitemap
       |-- registra histórico de preços
       +-- avisa IndexNow
                    |
                    v
GitHub branch main -- GitHub Pages -- rankingdacompra.com.br
                    |
                    +-- Google/Bing/Yahoo, Analytics e Search Console
                    +-- visitante -> clique afiliado Mercado Livre/Shopee
```

Princípio central: o Firestore mantém o cadastro e os eventos operacionais; arquivos gerados mantêm a leitura pública econômica e indexável.

## 4. Tecnologias e dependências

| Camada | Tecnologia |
|---|---|
| Interface | HTML, CSS e JavaScript sem framework de build |
| Hospedagem | GitHub Pages com domínio próprio |
| Banco e login | Firebase Authentication + Cloud Firestore |
| Proteção | Firebase App Check com reCAPTCHA Enterprise |
| IA | Firebase AI Logic com modelos Gemini definidos nos painéis |
| Automação | GitHub Actions em Ubuntu + Node.js 24 |
| Mercado Livre | API oficial, OAuth e fallback controlado de resolução de links |
| Busca pública | `search-index.json`, sem consulta ao Firestore por pesquisa |
| Métricas | Google Analytics `G-NBKRX8TTR6` e coleção Firestore `visitas` |
| Indexação | sitemap, canônicos, dados estruturados, Search Console e IndexNow |

Não há etapa de compilação. Os arquivos HTML e JavaScript da raiz são servidos diretamente.

## 5. Mapa de rotas e telas

| Rota/arquivo | Público | Responsabilidade |
|---|---:|---|
| `/` (`index.html`) | sim | Vitrine, busca, promoções, Top 6, ranking semanal e navegação por categorias |
| `/analises.html` | sim | Diretório estático de todas as análises publicadas |
| `/produto/{id}-20260810-1.html` | sim | Página social/SEO gerada para um produto |
| `/melhores-*.html` | sim | Comparativos gerados por categoria |
| `/como-avaliamos.html` | sim | Metodologia, pesos e limites editoriais |
| `/sobre.html` | sim | Identidade e proposta do portal |
| `/politica-afiliados.html` | sim | Transparência sobre monetização |
| `/privacidade.html` | sim | Privacidade e tratamento de dados |
| `/contato.html` | sim | Canal de contato |
| `/404.html` | sim | Recuperação de URL inexistente; `noindex,follow` |
| `/dashboard.html` | não | Painel administrativo completo, protegido por login |
| `/painel-celular.html` | não | Publicação e revisão simplificadas para celular |
| `/estudio-videos.html` | não | Geração de vídeo vertical narrado pelo Ranki e envio ao YouTube |
| `/oauth-mercadolivre.html` | não | Retorno OAuth do Mercado Livre |
| `/bot-precos.user.js` | não | Robô Tampermonkey auxiliar de conferência |
| `/radar.html` | legado | Interface do radar sob demanda; não é fluxo prioritário |

`robots.txt` bloqueia dashboard, OAuth e o userscript. Páginas públicas usam endereço canônico HTTPS no domínio oficial.

## 6. Inventário dos arquivos essenciais

### Núcleo público

- `index.html`: aplicação pública principal e integração de todos os módulos.
- Recuperação de carregamento (25/10/2026): a seleção estática publicada permanece visível enquanto os arquivos da vitrine são atualizados, com rótulos de último registro e sem afirmar nova conferência. A interface dinâmica só a substitui quando os dados necessários estão prontos; falha do catálogo preserva a seleção. Consultas públicas JSON e as leituras de status/Top 6 têm prazo de 12 segundos em navegadores com `AbortSignal.timeout`; falhas liberam a tentativa seguinte sem consultar o Firestore. Testes: `scripts/test-public-loading-recovery.mjs`.
- `growth-tools.js`: temas, Ranki, WhatsApp, funil, histórico e ranking comparativo.
- `seo-priorities.js`: categorias e intenções de compra prioritárias.
- `seo-opportunities.js`: leitura e análise local dos CSVs do Search Console.
- `search-index.json`: índice público econômico.
- `top5-semanal.json`: Top 6; o nome é legado e deve ser mantido por compatibilidade.
- `historico-precos.json`: histórico consolidado por identidade do anúncio.
- `mercadolivre-status.json`: último lote de preço e disponibilidade.
- `site-config.json`: base estática segura das configurações públicas. O painel mantém uma cópia econômica e versionada no navegador por 12 horas e, ao salvar Clube, vídeos, título SEO ou tema, atualiza imediatamente essa cópia para que a própria vitrine administrativa reflita a mudança sem uma nova leitura do Firebase. Uma nova versão das ferramentas invalida apenas o cache antigo e faz uma única leitura atualizada.
- `sitemap.xml`, `robots.txt`, `CNAME`: descoberta, rastreamento e domínio.

### Administração

- `dashboard.html`: CRUD, categorias, promoções, preços, SEO, campanhas, temas e ranking.
- `painel-celular.html`: criação assistida, revisão, aprovação e publicação móvel.
- `mobile-categories.js`: recuperação das categorias na mesma aba. Consulta autenticada ao servidor, tentativas concorrentes unificadas e prazo de 12 segundos no leitor; falha ou resposta vazia permite nova tentativa pelo botão, foco ou retorno da conexão/aba (intervalo mínimo de 30 segundos quando a lista está ausente). Uma lista válida não é relida automaticamente. Atualiza somente as opções, preserva a seleção e os demais campos; categoria de cadastro recebida antes da lista é recuperada quando validada. Troca de sessão descarta respostas antigas, categoria removida não é substituída automaticamente e a publicação exige categoria presente na lista. Não recarrega a página, não persiste rascunhos/credenciais nem altera a conferência diária. Testes: `scripts/test-mobile-categories.mjs`.
- `estudio-videos.html`: fluxo protegido de escolha, roteiro, voz, vídeo e aprovação.
- `ranki-video-studio.js`: catálogo estático, TTS, canvas, gravação e upload OAuth do YouTube.
- `oauth-mercadolivre.html`: autorização da API.
- `mlb-localizador.js`: cliente do localizador assíncrono.
- `mlb-resolucoes.json`: respostas do robô para o painel.
- `.mercadolivre-token.enc`: estado OAuth criptografado; nunca documentar seu conteúdo.

### Conteúdo gerado

- `produto/*.html`: uma página por documento público do Firestore.
- `produto/imagens/*`: imagens sociais dos produtos.
- `melhores-*.html`: guias comparativos de categoria.
- `analises.html`: catálogo consolidado.
- `assets/ranki/*.png`: roupas do mascote para campanhas sazonais.

### Geradores e verificadores

- `scripts/generate-sitemap.mjs`: lê produtos, gera sitemap e páginas sociais.
- `scripts/generate-discovery.mjs`: gera análises, comparativos, busca e Top 6.
- `scripts/product-title-corrections.mjs`: corrige títulos conhecidos sem alterar cadastro.
- `scripts/sync-mercadolivre.mjs`: lote único de preço e disponibilidade.
- `scripts/resolve-affiliate-links.mjs`: resolve pedidos da fila MLB.
- `scripts/localizer-diagnostics.mjs`: diagnóstico seguro e reaproveitamento de consultas repetidas na mesma execução.
- `scripts/update-price-history.mjs`: histórico de 30 dias e páginas relacionadas.
- `scripts/submit-indexnow.mjs`: notificação aos buscadores compatíveis.
- `scripts/validate-site.mjs`: bloqueio preventivo de regressões.
- `scripts/validate-blueprint.mjs`: valida esta planta e seu manifesto.
- `scripts/test-*.mjs`: testes focados nas automações sensíveis.

O manifesto `docs/planta-mestra.json` contém a mesma estrutura em formato legível por máquinas.

## 7. Modelo de dados

### Firestore: `produtos`

Cada documento normal representa um produto. O identificador do documento também forma a URL da página gerada. Campos principais:

```text
categoria, titulo, link, linkAfiliado, marketplace,
mercadoLivreItemId, linkShopee, precoShopee,
preco, precoAnterior, precoPromocional, promocaoAtiva,
promocaoValidaAte, ofertaRelampagoAtiva, ofertaRelampagoTerminaEm,
selo, foto, comentario, nota, ranking,
pros[], contras[], dadosTecnicos[], autor,
atualizadoEm, dataCadastro
```

Campos operacionais podem registrar a origem, a evidência da IA, a conferência manual, disponibilidade e datas das verificações. O documento especial `produtos/.site-theme` armazena o tema visual e deve ser excluído de consultas de mercadoria.

Invariantes:

- nunca trocar o ID de produto sem redirecionamento e migração do histórico;
- preço precisa ser número positivo ou aparecer como “a confirmar”, nunca `NaN`;
- o link Mercado Livre é a fonte primária; Shopee é uma opção adicional no mesmo cadastro;
- o link Shopee não duplica imagem, descrição ou documento;
- conteúdo público deve ter fatos técnicos verificáveis e não prometer venda ou popularidade sem evidência;
- produto indisponível somente é ocultado após confirmações previstas, nunca por uma falha isolada.

### Firestore: `categorias`

Documento com ID igual ao slug. Campos: `nome`, `icone`, `imagem`, `criadoEm`. Uma categoria não deve ser apagada enquanto houver produtos ligados a ela.

### Firestore: `visitas`

Eventos do funil: visualização de seção/produto, clique de oferta e compartilhamento. Os eventos alimentam a Central de Foco e ajudam a sugerir o tema do comparativo semanal. Cliques não podem ser apresentados como vendas. Leitores aceitam tanto os campos estruturados `tipo`, `produtoId` e `canal` quanto o formato histórico `origem=evento:tipo:produto:canal`; cada documento é normalizado e contado uma única vez, sem apagar o histórico.

### Firestore: `mlbSolicitacoes`

Fila econômica entre o painel móvel e o robô localizador. O robô lê primeiro os dez pedidos mais recentes, filtra os pendentes e o celular só reutiliza um pedido recente por até dois minutos.

### Firestore: `configuracoes`

- `configuracoes/site`: Clube de Ofertas/WhatsApp e configurações públicas relacionadas.
- `configuracoes/ranking-semanal`: rascunho, auditoria, aprovação e publicação do comparativo de cinco produtos.

### Arquivos JSON derivados

- `top5-semanal.json`: exige exatamente seis produtos válidos e distintos.
- `historico-precos.json`: `version`, `days`, `updatedAt`, `products`; cada produto tem identidade e pontos `[data, preço]`.
- `mercadolivre-status.json`: estado, disponibilidade, preço e horário do último lote.
- `mlb-resolucoes.json`: resultado da resolução do anúncio e conteúdo preparado.
- `search-index.json`: título, resumo, categoria, imagem, preço, nota, ranking e URL.

Esses arquivos são cache público/resultado de automação; o cadastro mestre continua no Firestore.

## 8. Recursos e regras funcionais

### Vitrine e descoberta

- mostra o conteúdo útil antes de aguardar serviços externos;
- oferece busca por intenção, produto e categoria usando arquivo estático;
- mantém seis itens no Top 6, preenchendo de forma segura quando necessário;
- separa promoção do dia, oferta relâmpago e comparativo editorial;
- redireciona slugs antigos para guias atuais para evitar duplicidade e soft 404.

### Ranking comparativo semanal

- contém exatamente cinco produtos comparáveis da mesma intenção/faixa;
- mostra logo no início: melhor geral, melhor custo-benefício e mais barato;
- pode destacar mais procurado no site, sem confundir clique com venda;
- pontuação base: custo-benefício 35%, avaliação informada 30%, interesse observado 15% e qualidade das evidências 20%;
- uma IA prepara/revisa o texto, mas não altera silenciosamente a ordem calculada;
- exige revisão humana e botão “Publicar após aprovação”;
- explica por que cada item ocupa sua posição, seus pontos positivos e para quem não é indicado;
- textos longos ficam em “Mais informações” para preservar uma leitura simples.

### Conteúdo editorial

- resumo/comentário precisa ter pelo menos 180 caracteres no fluxo completo;
- prós e contras precisam ser específicos e úteis, não frases genéricas;
- dados técnicos precisam conter pelo menos três fatos reais;
- o painel móvel aceita a revisão técnica alinhada ao seu validador, mas o gerador final aplica as regras públicas completas;
- preço, frete e estoque são apresentados como sujeitos a mudança no marketplace.

### Estúdio do Ranki

- lê `search-index.json` e a página pública escolhida; não varre o Firestore;
- cria roteiro local com preço, um benefício e uma limitação já publicados;
- exige revisão humana antes da narração e antes do envio;
- usa `gemini-3.1-flash-tts-preview` somente quando o administrador toca em “Gerar voz natural”;
- combina áudio PCM, canvas 9:16, imagem local do produto e roupa temática do Ranki;
- prefere MP4 quando o navegador oferece o codec e usa WebM como alternativa aceita pelo YouTube;
- mantém áudio e vídeo somente na memória do navegador até baixar ou enviar;
- o envio direto usa OAuth do Google, nunca Client Secret no navegador;
- grava no produto apenas `youtubeVideoId`, `youtubeVideoUrl`, `youtubeTitulo`, `youtubePrivacidade` e `youtubePublicadoEm`;
- a próxima geração da página incorpora o vídeo pelo domínio `youtube-nocookie.com` e cria dados estruturados `VideoObject`.
- a vitrine pública aceita uma sequência com pelo menos 3 duplas `YouTube | página do produto`, salva somente essas referências em `configuracoes/site` e reproduz a playlist automaticamente em uma janela pequena;
- o painel apresenta cada dupla em dois campos próprios, “Link do YouTube” e “Link do produto”, preserva os registros já existentes e permite adicionar ou remover linhas sem alterar o formato salvo;
- cada vídeo mostra por cima do player um botão compacto, semitransparente e clicável com miniatura, nome resumido e preço vindos de `search-index.json`; em players menores ele reduz automaticamente para no máximo 230 pixels, evitando esconder o produto ou o conteúdo principal. Ao trocar o vídeo, o botão acompanha o produto e abre sua página no Ranking da Compra;
- o painel completo permite ativar ou ocultar a sequência sem apagar os links e rejeita endereços inválidos ou repetidos;
- o título das promoções pode ser alterado no mesmo painel, com sugestões e validação de 20 a 75 caracteres orientada a intenção de compra;
- o botão “Pesquisar e sugerir títulos com IA” usa somente as ofertas ativas que já foram carregadas pelo painel, sem fazer uma nova leitura do catálogo no Firestore;
- a IA pesquisa termos relacionados na web com Google Search, devolve quatro sugestões naturais de 35 a 70 caracteres e mostra as consultas, as fontes e o componente de pesquisa retornado pelo Google;
- se a pesquisa por IA atingir um limite temporário, o painel não trava: cria alternativas seguras a partir do tipo dos produtos ativos e do maior preço real da seleção, informa que usou o modo local e mantém a escolha e a publicação sob controle do administrador;
- a pesquisa não autoriza alegações como “mais buscado” ou “mais vendido” sem evidência. A IA não salva nem publica: o administrador escolhe uma sugestão, revisa e só então toca em salvar;
- o título validado atualiza o cabeçalho visível, o `<title>`, Open Graph, Twitter Card e o nome da lista estruturada de promoções.

### Temas e mascote

Há modo automático e manual. Os temas cobrem Ano-Novo, volta às aulas, Carnaval, Dia do Consumidor, Páscoa, Dia das Mães, Dia dos Namorados, festa junina, Dia dos Pais, Dia das Crianças, Black Friday e Natal. A roupa do Ranki acompanha o tema. Animações respeitam `prefers-reduced-motion`.

### Economia do Firebase

- o painel administrativo privado inclui um medidor de leituras com ponteiro **manual**. A implementação automática foi preparada para ler somente `{reads, at}`, mas está desativada (`AUTOMATIC_ENABLED=false`): o teste real de 23/10/2026 respondeu HTTP 403 relacionado a faturamento. Nenhuma cobrança foi ativada;
- o job `firebase-consumo.yml` está desativado no GitHub e sem cron. Nenhum agregado foi publicado e não há consulta automática de métricas em execução. O registro manual local permanece, sem OAuth, API de métricas ou leituras adicionais do Firestore no navegador. O plano Spark foi preservado;
- complemento opcional separado: `/tanque-firebase-local.user.js`, instalado pelo Tampermonkey através de `/instalar-tanque-firebase.html` (noindex). Não é carregado pelo site nem modifica `bot-precos.user.js`: lê somente os elementos DOM do total de Leituras e do período atual da cota no console, validando o projeto e o banco padrão. Compartilha no mesmo perfil somente o último `{day, reads, at, rounded}` via armazenamento privado do userscript, mais uma preferência de pausa. Atualiza visualmente o tanque do dashboard e acrescenta um quadro no painel móvel sem submeter formulários ou escrever no site/banco. Não usa HTTP, SDK, credenciais ou permissões de rede. Totais arredondados recebem “≈”; o horário é de observação da tela, nunca atribuído às métricas. Aba de ontem, tela ambígua e ausência de dados não viram zero; leitura inalterada não renova o horário e fica sinalizada após 45 minutos. A instalação e operação real devem ser verificadas no Chrome; disponibilidade do arquivo não prova instalação. Ver `docs/TANQUE-FIREBASE-LOCAL.md` e `scripts/test-tanque-firebase-local.mjs`;
- a cota de referência é de 50 mil leituras/dia e segue `America/Los_Angeles`, inclusive horário de verão. O saldo é estimativa do monitoramento, não faturamento exato nem consumo instantâneo. Medições de outro dia são recusadas; atrasos acima de 45 minutos são sinalizados;
- o dashboard separa “Tanque via Tampermonkey ativo” de “Modo em nuvem desligado”. O indicador local observa somente o quadro DOM já exibido pelo userscript 1.0.1, distingue ausência/espera/pausa/atraso, exige o dia da cota atual e não lê dados privados da extensão ou chama serviços. O botão legado de nuvem fica oculto e desativado; o registro manual é opcional e recolhido, sem apagar valores. Ver `scripts/test-firebase-gauge-status.mjs`;
- a busca e a maior parte da leitura pública usam arquivos JSON estáticos;
- a Central de Foco só faz leitura ampla após ação manual;
- preço e disponibilidade são conferidos em um único lote diário/manual, nunca produto a produto ao abrir o painel;
- o lote usa o endpoint oficial `/items/bulk`, em grupos de até 20 anúncios; o filtro `attributes` envia somente campos `body.*`, pois `id` e `status_code` pertencem ao envelope da resposta e são devolvidos automaticamente; há no máximo duas tarefas simultâneas, intervalo mínimo entre chamadas e backoff exponencial com jitter para HTTP 429/5xx;
- a mesma sessão OAuth pode ser renovada apenas uma vez por execução; recusas 401/403 preservam o último preço confirmado e nunca disparam uma tempestade de tentativas;
- códigos já confirmados são reutilizados de `mercadolivre-status.json` e `mlb-resolucoes.json`; a localização profunda fica no robô localizador e não é repetida pelo lote de preços;
- o preço atual e o preço anterior vêm prioritariamente da resposta bulk; respostas individuais HTTP 429/5xx são repetidas apenas para os anúncios afetados, primeiro em grupos de cinco e, se a instabilidade continuar, pelo endpoint oficial individual com no máximo uma repetição; essa contingência não relê o Firebase e não consulta novamente os itens que já deram certo;
- o lote grava resultado consolidado e evita repetir o mesmo dia, salvo `force` explícito;
- eventos de visita têm limite local para evitar gravações repetidas;
- vídeos continuam hospedados no YouTube; o Firebase recebe apenas uma lista curta de links do vídeo e da página pública do produto dentro do documento de configuração já consultado pela vitrine;
- qualquer nova função pública deve preferir arquivos gerados antes de criar uma consulta Firestore.

## 9. Fluxos operacionais

### Publicar um novo produto

1. Administrador cola o link completo do Mercado Livre e o link afiliado.
2. Painel tenta obter dados pela IA com contexto de URL.
3. Se o marketplace bloquear, cria pedido econômico em `mlbSolicitacoes`.
4. `localizar-mlb.yml` resolve o pedido e grava `mlb-resolucoes.json`.
5. O localizador testa a URL da imagem no CDN oficial, descarta a imagem temporária de processamento e tenta as demais fotos. O painel celular confirma novamente o carregamento real; se a foto trazida pela IA falhar, encaminha o pedido ao robô oficial e bloqueia a publicação até receber uma imagem válida.
6. Administrador revisa categoria, preço, fatos, prós, contras, imagem e links.
7. Painel grava o documento no Firestore.
8. `update-sitemap.yml`, manualmente ou pelo gatilho, gera HTML, busca, sitemap, análises, comparativos e Top 6.
9. O validador precisa passar antes do commit automático.
10. GitHub Pages publica a branch `main`.

### Conferir preços e disponibilidade

1. Após terminar as novas publicações, executar manualmente o workflow “Atualizar preços e disponibilidade”.
2. O script faz um único lote, uma única leitura paginada do Firebase e reaproveita um retrato dos produtos.
3. Os anúncios são consultados no endpoint oficial `/items/bulk`, até 20 por requisição. O robô limita a concorrência, espaça chamadas e aplica backoff com jitter. Se uma resposta individual do lote vier com HTTP 429/5xx, somente os anúncios afetados são repetidos em grupos de cinco; os remanescentes usam `GET /items/{item_id}` com ritmo controlado.
4. Os códigos MLB vêm primeiro do cadastro, do resultado anterior e de `mlb-resolucoes.json`; produtos ainda sem código ficam como não gerenciados até o localizador resolvê-los.
5. O lote do mesmo dia é ignorado, salvo uso consciente de `force`.
6. Gera `mercadolivre-status.json`, páginas e índices atualizados.
7. Falha temporária não apaga preços nem produtos existentes.

O horário de 09:30 é uma preferência operacional da interface/robô. A automação de sincronização no GitHub está deliberadamente manual no estado atual; não confundir com o cron de histórico às 09:35 UTC.

### Substituir anúncio pausado, encerrado ou sem estoque

No painel móvel, a Conferência assistida oferece “Substituir links”, também acessível na lista de pendências do robô. No dashboard, o cartão de indisponível leva à mesma tela; tocar em Carregar fila abre o produto solicitado sem iniciar leituras automáticas.

O administrador informa o novo link completo do Mercado Livre e seu link de afiliado correspondente, confirmando o mesmo produto, modelo e versão. Produto diferente exige novo cadastro. `product-offer-replacement.js` valida HTTPS/domínios, rejeita códigos MLB divergentes quando visíveis e não resolve links curtos nem verifica a titularidade da comissão: a confirmação humana é necessária.

Uma transação lê somente o documento escolhido, recusa mudança concorrente dos links e grava apenas os campos da troca. A identidade, URL da análise, conteúdo, preços e histórico de preços permanecem; `historicoAnuncios` acrescenta os links e a prova anterior. A confirmação do preço anterior é invalidada e promoções antigas são desativadas, não apagadas. O produto volta à fila para conferência, depois deve-se usar Publicar vitrine. `anuncioSubstituidoEm` impede que resultados anteriores da API forneçam preço/disponibilidade ao novo anúncio nas vitrines e geradores. Não há exclusão nem consulta periódica adicional.

### Gerar e indexar

1. `generate-sitemap.mjs` gera páginas e sitemap.
2. `generate-discovery.mjs` gera diretório, busca e comparativos.
3. `product-title-corrections.mjs` aplica correções controladas.
4. `validate-site.mjs` impede regressões.
5. `submit-indexnow.mjs` avisa Bing, Yahoo e compatíveis.
6. Google descobre pelo sitemap/Search Console; indexação não é instantânea nem garantida.

### Criar e publicar um vídeo do Ranki

1. Entrar em `/estudio-videos.html` com o mesmo login administrativo.
2. Escolher um produto no índice publicado e selecionar o modelo e a roupa do Ranki.
3. Preparar e revisar roteiro, título, descrição e hashtags.
4. Ouvir a prévia simples; depois gerar a voz natural sob demanda.
5. Criar o vídeo 9:16 e baixá-lo para conferência/TikTok/Reels.
6. Para envio direto, informar um Client ID OAuth público com origem JavaScript autorizada no domínio oficial.
7. Autorizar a conta Google, enviar primeiro como privado e revisar no YouTube Studio.
8. O estúdio grava apenas a referência do YouTube no produto.
9. Executar o workflow de páginas para incorporar o vídeo à análise.

## 10. Automações do GitHub

| Workflow | Disparo | Resultado |
|---|---|---|
| `update-sitemap.yml` | push seletivo, execução manual após as publicações e segurança diária às 19:17 Brasília | páginas, análises, busca, Top 6, sitemap e IndexNow |
| `localizar-mlb.yml` | manual e minutos 07/37 | resolve fila MLB e publica respostas; primeiro os dez pedidos recentes |
| `sync-mercadolivre.yml` | manual | lote único de preço/disponibilidade |
| `historico-precos.yml` | manual e 09:35 UTC | registra histórico e atualiza páginas |

Todos usam o grupo de concorrência `rankingdacompra-publicacao` para evitar publicações simultâneas. Os commits automáticos sempre fazem rebase antes do push.

## 11. Integrações e segredos

Os jobs de publicação e localização usam identidade federada de somente leitura, sem chave permanente. Preservar também a configuração externa documentada em [IDENTIDADE-FIRESTORE-JOBS.md](IDENTIDADE-FIRESTORE-JOBS.md); o repositório sozinho não recria as permissões IAM. Essa configuração não muda o plano gratuito nem comprova prontidão para enforcement do App Check.

### Segredos obrigatórios no GitHub

```text
MERCADO_LIVRE_ACCESS_TOKEN
MERCADO_LIVRE_CLIENT_ID
MERCADO_LIVRE_CLIENT_SECRET
MERCADO_LIVRE_TOKEN_KEY
MERCADO_LIVRE_AUTHORIZATION_CODE   # só na autorização inicial/renovação necessária
```

Nunca colocar os valores na planta, em issues, logs, HTML ou commit. `MERCADO_LIVRE_TOKEN_KEY` precisa ser guardada também em cofre externo; sem ela o estado OAuth criptografado não pode ser recuperado.

### Serviços externos a registrar separadamente

- projeto Firebase `rankingdacompra` e seus proprietários;
- provedor de login, usuários administradores, regras e índices do Firestore;
- App Check/reCAPTCHA Enterprise e domínios permitidos;
- aplicação Mercado Livre e URI `https://rankingdacompra.com.br/oauth-mercadolivre.html`;
- repositório GitHub, GitHub Pages e segredos;
- registrador do domínio e configuração DNS;
- Google Analytics, Search Console e verificação;
- projeto Google Cloud com YouTube Data API, Client ID OAuth e canal autorizado;
- canal do WhatsApp e contas de afiliado Mercado Livre/Shopee.

## 12. Segurança e privacidade

- exigir Firebase Authentication nos painéis e regras restritivas para escrita;
- manter App Check ativo para reduzir abuso do Firebase e da IA;
- considerar toda entrada de produto, CSV, URL e resposta de robô como não confiável;
- escapar conteúdo antes de inserir em HTML e validar protocolos de links;
- links afiliados devem usar `rel="sponsored noopener noreferrer"` quando aplicável;
- não publicar tokens, senhas, cookies, contas administrativas ou chaves privadas;
- o Client ID OAuth pode ser público, mas Client Secret e token do YouTube nunca entram no site ou no Git;
- iniciar vídeos como privados até a revisão; clientes de API não auditados podem ter publicação pública restringida;
- a configuração pública do Firebase não substitui regras seguras do Firestore;
- preservar páginas institucionais, transparência de afiliados e limites editoriais;
- nunca remover dados por falha temporária de rede ou bloqueio do marketplace.

## 13. Plano de backup que permite reconstrução real

Guardar em local seguro, com pelo menos duas cópias independentes:

1. Espelho Git atualizado de `main`, incluindo todo o histórico.
2. Exportação periódica das coleções Firestore: `produtos`, `categorias`, `visitas`, `mlbSolicitacoes` e `configuracoes`.
3. Cópia das regras e índices do Firestore. A baseline está versionada em `firestore.rules` e `firestore.indexes.json`; a configuração efetivamente implantada deve ser conferida e exportada do Console, sem presumir que coincide com os arquivos.
4. Lista dos administradores e método de recuperação do Firebase Authentication. Não exportar senhas.
5. Cópia segura dos nomes e valores dos segredos do GitHub em gerenciador de senhas.
6. Dados da aplicação Mercado Livre, URI OAuth e chave usada para criptografia do token.
7. Acesso ao domínio, DNS e configuração do GitHub Pages.
8. Acesso às propriedades do Search Console e Analytics.
9. Logotipo, mascote, imagens sazonais e permissões/licenças das mídias.
10. Exportação dos relatórios importantes da Sara IA, separada do código do site.

Periodicidade sugerida: Git diário, Firestore semanal, conferência de credenciais mensal e teste de restauração trimestral.

## 14. Reconstrução do zero

1. Criar ou recuperar o repositório e restaurar a branch `main`.
2. Conferir que `CNAME` contém `rankingdacompra.com.br` e ativar GitHub Pages pela branch.
3. Criar/recuperar o projeto Firebase e atualizar as configurações públicas somente se o projeto mudar.
4. Restaurar Firestore, regras, índices, Authentication e App Check.
5. Recriar a aplicação Mercado Livre e cadastrar a URI OAuth exata.
6. Cadastrar todos os segredos no GitHub Actions.
7. Restaurar DNS, Search Console e Analytics.
8. Executar os comandos de validação da seção 15.
9. Executar manualmente “Atualizar mapa do site automaticamente”.
10. Testar como visitante, administrador e celular.
11. Executar um lote de preços sem `force` e conferir o relatório antes de liberar.

Se outro domínio for usado, localizar e atualizar todas as ocorrências de `https://rankingdacompra.com.br/`, os canônicos, sitemap, robots, CNAME, OAuth, Search Console, Analytics, App Check e DNS. Não fazer troca parcial.

## 15. Validação e critérios de aceite

Executar na raiz do repositório:

```powershell
node scripts/test-seo-opportunities.mjs
node --test scripts/test-sync-mercadolivre.mjs
node --test scripts/test-daily-price-batch.mjs
node scripts/validate-blueprint.mjs
node scripts/validate-site.mjs
```

Para regenerar antes da validação:

```powershell
node scripts/generate-sitemap.mjs
$env:DISCOVERY_USE_GENERATED='true'; node scripts/generate-discovery.mjs
node scripts/product-title-corrections.mjs
```

Aceite mínimo:

- nenhum validador falha;
- Top 6 possui seis IDs distintos, imagem, preço e link seguro;
- ranking comparativo possui cinco itens aprovados e justificativas reais;
- nenhuma página mostra `NaN`, texto corrompido ou dados genéricos;
- sitemap, páginas no disco, catálogo de análises e busca concordam;
- dashboard e painel móvel exigem login e não carregam todos os produtos sem ação;
- lote de preços é único, manual e preserva dados em falhas;
- página inicial, busca, compra, Shopee, compartilhamento e WhatsApp funcionam no celular;
- o Estúdio do Ranki permanece `noindex`, exige login, não armazena vídeo no Firebase e não usa IA sem toque;
- canônicos, dados estruturados, OG/Twitter, 404 e robots continuam corretos.

## 16. Procedimento obrigatório para qualquer IA

Entregar a uma IA este documento e `docs/planta-mestra.json` junto do repositório. Usar a seguinte instrução:

> Trabalhe no Ranking da Compra usando a branch `main` mais recente do repositório oficial como fonte de verdade. Leia integralmente `docs/PLANTA-MESTRA.md` e `docs/planta-mestra.json` antes de alterar. Preserve dados e configurações existentes, não exponha segredos e não confunda arquivos gerados com a origem no Firestore. Faça backup/diff antes de resolver conflitos. Atualize a planta quando mudar arquitetura, páginas, campos, integrações, workflows, segredos ou critérios. Execute todos os validadores antes de publicar e mostre exatamente os arquivos alterados, testes e resultado da publicação.

Regra para a Sara IA: toda alteração futura deve ser aprendida a partir do commit publicado no GitHub, nunca de uma cópia local antiga. A Sara deve comparar a planta com o código, incluir divergências no relatório e jamais publicar correção não validada.

## 17. Limites desta fotografia

Na data desta planta, o repositório continha 403 páginas de produto, 403 imagens sociais e 23 guias comparativos. Esses números mudam com o catálogo e não são invariantes. O validador deve calcular os totais atuais.

As regras e índices do Firestore, a lista de usuários, os valores dos segredos, o DNS e as configurações de consoles externos não podem ser inferidos com segurança pelo código. Eles precisam ser exportados/documentados pelo proprietário sem colocar credenciais no Git.

## 18. Atualização de integridade — 02/10/2026

Consultar `docs/CORRECOES-AUDITORIA-20261002.md`. Histórico conserva pontos e origem/data real; a janela de 30 dias é filtrada na exibição. Cache público usa baseline publicada e overrides administrativos, sem TTL deslizante. Fila MLB paginada (até 20 documentos lidos e 10 processados por ciclo) mantém resultados e tentativas. Todos os workflows publicadores de páginas validam antes do push; há CI local em push/PR, sem leituras Firestore. `scripts/product-seo-titles.mjs` rege títulos completos e variantes comprovadas; `scripts/repair-product-metadata.mjs` permite reparo offline. Sara permite auditoria online integral com `max_pages=0`, indicando cobertura.

## 19. Vitrine permanente — 05/10/2026

A antiga área “Ofertas do dia” passa a “Melhores escolhas e rankings de produtos”. O endereço canônico permanente é `/melhores-escolhas.html`, também destacado no início. Produtos e guias não vencem com a promoção; a conferência de preço continua diária e o selo recente continua limitado a 24 horas. Ofertas relâmpago mantêm até três produtos. Top 6 semanal, presentes, vídeos, análises, links e dados existentes permanecem.

No documento existente `configuracoes/site`, os campos de apresentação são `bestChoicesTitle`, `bestChoicesProductIds` (até 12 IDs em ordem) e `bestChoicesGuideUrls` (até 6 guias publicados). Os dois painéis permitem escolher, ordenar, retirar e salvar por merge; retirar não exclui produtos. A publicação expressa usa a opção Melhores escolhas sem descartar cadastros quando a seleção está cheia. A configuração anterior de promoção continua preservada como legado.

`best-choices.js` centraliza seleção, preço e HTML; `best-choices-admin.js` serve ambos os painéis; `best-choices-page.js` atualiza o hub usando apenas snapshots públicos. `scripts/generate-best-choices.mjs` gera o hub, o manifesto `best-choices-guides.json`, o HTML inicial e o sitemap sem ler Firestore. Os publicadores de sitemap e de lote de preços o executam após gerar páginas, histórico e home. A migração inicial fixa seis IDs da seleção legada mais recente na configuração publicada; alterações posteriores de vencimento não substituem essa seleção.

O hub tem HTML rastreável, CollectionPage/ItemLists, títulos permanentes e navegação para categorias. Ele não inventa testes, vencedor entre categorias ou popularidade medida. Títulos com categoria, Bluetooth e limite de preço são validados; teto de preço exige conferência recente. Não há garantia de posição ou indexação. Procedimento: painel > Melhores escolhas > Abrir seleção > escolher e salvar > Publicar vitrine. Ver `docs/MELHORES-ESCOLHAS.md`.

## 20. Revisão com olhos do comprador — 05/10/2026

Consultar `docs/AUDITORIA-USUARIO-20261005.md`. Histórico em artigo de produto usa o ID da página antes de qualquer link relacionado; detalhes do histórico ficam fora de links de navegação. A seleção administrativa combina o snapshot publicado com produtos já carregados no painel, incluindo novos cadastros sem reler a coleção.

O início prioriza orçamento, categorias e leitura das análises, sem tratar patinetes como categoria universal. Tema sazonal e convite ao WhatsApp ficam depois do conteúdo principal; o atalho do WhatsApp pode ser ocultado somente durante a visita. A busca fechada não recebe foco; Escape fecha a busca. Há atalho de teclado para o conteúdo e foco visível. Ranki, vídeos, afiliados e conferência diária permanecem.

As rotas legadas `?produto=ID` e `?cat=ID` são resolvidas por `search-index.json`: produto vai para sua página estática e categoria para a seção correspondente em `analises.html`. Elas não consultam Firestore. Se o ID não existe no catálogo publicado, exibem mensagem `noindex` com navegação de retorno. Não usar as antigas funções de renderização conectadas ao banco como rota pública.

`scripts/product-title-corrections.mjs` mantém correções técnicas explícitas e identificadas por produto, com fontes oficiais. A correção também é aplicada ao catálogo público, texto visível, resumo social e dados estruturados, sem mudar preços, links, identidade ou data de conferência. JBL Tune 520BT não tem ANC; MatePad SE 11 não recebe especificações da versão de 11,5 polegadas. O workflow reconstrói quando esse módulo do gerador muda, mantendo somente a janela diária já existente. Metodologia pública distingue ranking semanal, comparativos de categoria e seleção editorial. Revisões manuais posteriores não devem ressuscitar alegações técnicas já refutadas pelo fabricante.

## 21. Segurança da conferência assistida — 06/10/2026

Consultar `docs/ROBO-PRECOS-20261006.md`. O userscript mínimo é 2.4.14; atualizar no Tampermonkey e preservar ou salvar os campos antes de recarregar os painéis para ativar a atualização. `assisted-price-safety.js` bloqueia a escrita automática de versões antigas. Por solicitação do administrador, a conferência é simplificada: mesma URL de produto/pedido, título compatível e preço principal visível em duas leituras estáveis. Nunca usa parcelas, cashback, preços riscados, recomendações, outros vendedores, preços dos chips de variantes ou `AggregateOffer.lowPrice` como cotação. JSON-LD é diagnóstico: preço padrão diferente de Pix/promoção não veta a cotação visível.

A prova versão 3 mantém título solicitado/encontrado, valor e evidência. Não exige rodapé, ficha técnica inteira nem URL duplicada no controle selecionado. Campo ausente ou “Escolha” não impede conferir o preço principal anunciado para o produto; isso não confirma estoque/preço para todos os tamanhos. A política atual `name_price` prioriza produto/modelo e preço total; cor, tamanho e voltagem não bloqueiam a conferência por si só. Modelos são comparados no título, não com todas as linhas genéricas da ficha. O dashboard mantém o link original e os parâmetros. IDs/URLs conflitantes ou outro modelo no título ficam para revisão manual.

A resposta inclui pedido, produto, URL solicitada/consultada, anúncio quando disponível, versão, hora, moeda e evidência. Abas antigas não respondem a pedidos de outro anúncio e pedidos substituídos não publicam respostas tardias. Ambos os painéis validam o resultado antes de escrever; o móvel revalida também o produto atual da fila. O limite percentual de 35% foi removido para permitir corrigir preços antigos errados quando o valor principal está comprovado. Dois blocos de preço/Pix no produto não devem levar à escolha do menor: usar a primeira cotação principal elegível na ordem da página.

O painel móvel oferece “Revisar também os preços já conferidos hoje”. A opção reabre a fila sem falsificar datas nem escrever no banco; alternar depois de carregar reutiliza o catálogo em memória. Cada confirmação real mantém o fluxo manual existente e gera uma nova revisão. Preços errados já gravados e observações históricas não são apagados ou revertidos em massa: reconferir individualmente na fonte e depois publicar os dados atualizados. Não há CAPTCHA automático, nova chamada à API bloqueada, alteração de faturamento ou leituras periódicas adicionais do Firestore.

## 22. Proteção e recuperação verificável — 06/10/2026

Os clientes clássicos da home, dashboard e `growth-tools.js` usam Firebase 12.19.0 compat (app, auth quando necessário, app-check e firestore). O SDK 8.10.1 não disponibiliza o provider reCAPTCHA Enterprise utilizado e não deve ser reinserido. Painel móvel, Estúdio e AI Logic mantêm o SDK modular 12.19.0. App Check deve ser inicializado antes das chamadas protegidas; monitoramento e aplicação obrigatória são configurações do console, não do HTML. Confirmar cada serviço separadamente: AI Logic já teve aplicação básica verificada no console; isso não significa enforcement do Firestore ou Authentication.

O botão de backup reutiliza os snapshots de produtos e categorias confirmados pelo servidor. Ao clicar, lê uma vez a coleção pequena `configuracoes` do servidor, incluindo `site` e ranking semanal quando existente. O formato `rankingdacompra-backup-v1` aceita o novo campo opcional `configurations` sem invalidar cópias antigas. `siteConfig` mantém a compatibilidade, mas nas novas cópias vem do documento privado atual, não do JSON público gerado. Se a configuração falhar, o download não é declarado completo. Não há leitura periódica extra.

`scripts/restore-backup.mjs` valida todos os dados antes de gravar e usa criação atômica somente de documentos ausentes. Recupera produtos, categorias e configurações; nunca substitui registros atuais ou criados por outro processo. Cópias legadas recuperam apenas `siteConfig`, não o ranking semanal ausente. `scripts/verify-restoration-offline.mjs copia.json` simula a recuperação em memória, compara todos os campos e repete para provar ausência de sobrescrita, sem consultar ou gravar Firestore.

O ZIP privado para pendrive deve conter código, dados, relatório da simulação e instruções, com SHA-256 e teste CRC. Não publicar esse ZIP no repositório. Ele não recupera senhas, Authentication, domínio, DNS, segredos, contas de afiliados, métricas de visitas nem fila MLB. Guardar uma segunda cópia externa é uma ação do proprietário; não declarar concluída enquanto o pendrive não for copiado.

Revisões editoriais por produto e modelo removem garantias de desempenho, laudos sem prova, cotação fixa no resumo e compatibilidade universal não testada. WAP Power Speed Max e iPhone 17 Pro Max usam fontes oficiais; marcas sem fonte confirmada recebem limitações explícitas, não selo de fabricante. Preços, links, IDs e datas são preservados. Auditoria automatizada de todo o catálogo não equivale a ensaio físico ou validação técnica individual de todos os produtos. Registros históricos sem prova continuam preservados e fora das alegações comerciais de mínimo; não podem ser comprovados retroativamente apenas por reconferência atual.


### Auditoria e fila diária — 09/10/2026

`conference-pause.js` preserva os anúncios pausados e suas datas. Ambos os painéis excluem `conferenciaPausada: true` dos pendentes diários. A reativação posterior à confirmação exige reconferência. Após 30 dias a revisão/exclusão é manual; nada é apagado automaticamente. A semana é exibida como data civil de São Paulo, sem deslocamento UTC para o dia anterior.

`scripts/audit-site-integrity.mjs` valida todos os HTML, scripts, JSON-LD e recursos locais. O workflow manual `.github/workflows/auditar-site.yml` verifica os endereços publicados com concorrência limitada e guarda o relatório por 14 dias; não consulta Firebase nem usa segredos. As contagens de métricas continuam estimativas com consentimento, não número exato de pessoas. A auditoria automatizada não substitui revisão técnica/editorial, verificação de estoque dos vendedores ou inspeção dos consoles externos.

### Evidências e resultados reais — 10/10/2026

Consultar `CORRECOES-AUDITORIA-20261010.md`. A descoberta recupera prós/contras da análise visível por `scripts/published-editorial.mjs`, independentemente de Review/nota no JSON-LD. Avisos de desempenho não negam recursos anunciados. Correções de título/medida inconsistente conservam preços, links, fotos, identidade e datas. Ambos os painéis avisam e bloqueiam novo salvamento de referências ausentes na seleção até revisão, sem apagar cadastros. O localizador publica resultados preservados e depois sinaliza falhas reais no workflow, mantendo o limite de três tentativas. App Check permanece no estado existente por serviço; métricas agregadas sem token requerem identificação da origem, não enforcement automático.

### Diagnóstico e consultas duplicadas do localizador — 11/10/2026

`scripts/localizer-diagnostics.mjs` registra somente etapa, HTTP, tipo seguro de falha, indício de verificação humana e campos obrigatórios ausentes. Não publica corpos de API, headers, mensagens arbitrárias de erro, tokens ou credenciais. O motivo mostrado pelos painéis e a tabela do Actions distinguem anúncio não identificado, falta de título/preço/imagem válida, status HTTP, timeout e formato inválido. Não atribuem falha ao App Check sem evidência.

Cada link equivalente é consultado uma vez por execução; apenas parâmetros de rastreamento conhecidos são removidos da chave. Variante, vendedor, cupom, parâmetros desconhecidos e links curtos diferentes permanecem distintos. Tanto sucesso quanto falha são reaproveitados entre pedidos da mesma execução, mantendo ID, link original e tentativas de cada pedido; `reaproveitadoDe` identifica a origem, sem apagar solicitações. Não há cache de falhas entre execuções nem reinício das tentativas esgotadas. A fila conserva no máximo duas consultas limitadas ao Firestore por ciclo, histórico e sinalização de falhas depois de preservar os resultados. Preços do cadastro mestre, fotos, configurações e App Check não são alterados. Testes offline: `scripts/test-localizer-diagnostics.mjs`.
