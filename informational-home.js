(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./informational-mode.js'));
 else {root.RDCInformationalHome=factory(root.RDCInformational);if(root.document){if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',()=>root.RDCInformationalHome.init(),{once:true});else root.RDCInformationalHome.init();}}
})(typeof window==='object'?window:globalThis,function(info){
 'use strict';
 const SITE='https://rankingdacompra.com.br';
 const esc=info.esc;
 const clean=value=>info.excerpt(info.text(value));
 // Editorial shelves point to existing articles, never to invented offers.
 // ID + model + category guards prevent a reused record from becoming a new recommendation.
 const SHELVES=[
  {id:'casa-rotina',title:'Casa: opções para a rotina',category:'Casa',guide:'melhores-casa.html',question:'Explore propostas diferentes, sem tratar aparelhos de funções distintas como equivalentes. Confira dimensões, tensão e acessórios em cada ficha.',items:[
   ['DNqszoYPu5LLhotuYNKp',/electrolux.*AWD01/i,'Aspirador Electrolux AWD01'],
   ['AhbvEgzfMuC19ltrB2WN',/philco.*PAF11B/i,'Air fryer Philco PAF11B']
  ]},
  {id:'ferramentas-rotina',title:'Ferramentas: escolha pela tarefa',category:'Ferramentas',guide:'melhores-ferramentas.html',question:'Identifique a tarefa e confira alimentação, encaixes e itens do kit. Não presumimos compatibilidade ou desempenho profissional.',items:[
   ['OwXKuXw3ZMFmcvx7jF4v',/calibrador.*B&G/i,'Calibrador portátil B&G'],
   ['3AiculsXxRCfEkCx7Qin',/black.*tools.*TBF750/i,'Furadeira The Black Tools TBF750']
  ]},
  {id:'brinquedos-explorar',title:'Brinquedos: descubra antes de escolher',category:'Brinquedos',guide:'melhores-brinquedos.html',question:'Confira faixa etária, dimensões, peças pequenas e supervisão no anúncio e na embalagem. A seleção não certifica segurança ou adequação à idade.',items:[
   ['NmI6KXBT8ibSc1r5Fwqy',/brastoy.*escavadeira/i,'Escavadeira Brastoy de controle remoto'],
   ['qN6qOlF1Re6ltU5WRdaE',/caminh.o.*dinossauro/i,'Caminhão dinossauro com carrinhos']
  ]},
  {id:'fones-tws',title:'Fones TWS: veja as diferenças antes de escolher',category:'Fones de ouvido',family:'fone-tws',guide:'melhores-fones-de-ouvido.html',question:'Compare encaixe, autonomia anunciada, microfone e cancelamento de ruído. Outra cor do mesmo modelo não é uma alternativa diferente.',items:[
   ['kYzXt8BeErDzXsC6BlwB',/havit.*tw982/i,'HAVIT LIFE 01T (TW982)'],
   ['ZVVdy8TuP0yW0XNIyiEA',/soundcore.*p30i/i,'soundcore P30i da Anker'],
   ['FlqPY3yHJ2xPoNgnhSTE',/galaxy.*buds.*core/i,'Samsung Galaxy Buds Core']
  ]},
  {id:'notebooks',title:'Notebooks: confira a configuração da sua rotina',category:'Notebook',family:'notebook',guide:'melhores-notebook.html',question:'Processador, memória, armazenamento e sistema operacional precisam corresponder à variante do anúncio. Abra a análise para conferir o que está documentado.',items:[
   ['a77W30LAOCEPjWdkcAlU',/asus.*e1504fa-nj732/i,'ASUS Vivobook Go 15 E1504FA-NJ732'],
   ['TEaC0vVXmdvp4s8QMqpn',/acer.*a515-45-r2a3/i,'Acer Aspire 5 A515-45-R2A3'],
   ['7evzZBujin11TlbT8hvm',/dell.*dc15-i51334u-a50/i,'Dell DC15-i51334U-A50']
  ]},
  {id:'roteadores',title:'Roteadores: entenda a conexão antes da compra',category:'Roteador',family:'roteador',guide:'melhores-roteador.html',question:'Compare portas, padrão Wi-Fi, revisão de hardware e compatibilidade da rede. A velocidade anunciada da classe Wi-Fi não é uma garantia de velocidade de internet.',items:[
   ['AweCTxq7vwVQ7VmN4IIg',/mercusys.*mr80x.*v4/i,'MERCUSYS MR80X V4'],
   ['qZUWO8WSrcOKWVrAqTW7',/tp-link.*ex1500/i,'TP-Link EX1500'],
   ['mlMLB4801704305',/tenda.*rx12.*v2/i,'Tenda RX12 Pro V2.0']
  ]},
  {id:'cameras',title:'Câmeras: conheça as opções de monitoramento',category:'Câmeras de segurança',guide:'melhores-cameras-de-seguranca.html',question:'Confira o local de instalação, alimentação, aplicativo e forma de gravação na ficha. Não presuma proteção contra chuva nem serviço em nuvem gratuito.',items:[
   ['YKSSWNPjLAaUeRSLtVWT',/tapo.*c200/i,'TP-Link Tapo C200'],
   ['Gcz9OSyGgHGMKYfG87IS',/intelbras.*ime.*360/i,'Intelbras iME 360'],
   ['hvEYsBQVyORk8vWbQCNU',/intelbras.*im3.*c/i,'Intelbras iM3 C com MicroSD 32 GB']
  ]}
 ];
 function localPath(value,pattern){try{const u=new URL(value,SITE);return u.origin===SITE&&!u.username&&!u.password&&!u.search&&!u.hash&&pattern.test(u.pathname)?u.pathname:'';}catch{return '';}}
 function selection(data){
  const byId=new Map((data.products||[]).map(p=>[p.id,p])),seen=new Set(),out=[];
  let ids=data.selected||[];
  if(data.editorialSelectionVersion===1)ids=ids.filter(id=>{const b=byId.get(id)?.decisionBrief;return b?.reviewed&&b.advantages?.length&&b.limitations?.length&&b.sources?.length;}).map((id,index)=>({id,index,score:(byId.get(id).comparison?.features||[]).filter(f=>f.state!=='unknown'&&f.basis==='fabricante'&&f.sourceUrl).length})).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.id);
  for(const id of ids){const p=byId.get(id);if(!p||info.productUrl(p)==='#')continue;const key=info.text(p.title).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();if(!key||seen.has(key))continue;seen.add(key);out.push(p);if(out.length===6)break;}
  return out;
 }
 function guides(data){const seen=new Set();return (data.guides||[]).flatMap(g=>{const path=localPath(g.url,/^\/melhores-[a-z0-9-]+\.html$/);if(!path||seen.has(path)||!clean(g.title))return [];seen.add(path);return [{path,title:clean(g.title)}];});}
 function collections(data){
  const byId=new Map((data.products||[]).map(p=>[p.id,p])),seen=new Set(selection(data).map(p=>p.id)),publishedGuides=new Set(guides(data).map(g=>g.path));
  return SHELVES.flatMap(s=>{
   const path='/'+s.guide;if(!publishedGuides.has(path))return [];
   const products=s.items.flatMap(([id,model,title])=>{const p=byId.get(id);if(!p||seen.has(id)||p.category!==s.category||(s.family&&p.comparison?.family!==s.family)||!model.test(p.title||'')||info.productUrl(p)==='#'||!clean(p.summary))return [];return [{...p,title}];});
   if(products.length<2)return [];
   products.forEach(p=>seen.add(p.id));return [{id:s.id,title:s.title,question:s.question,path,products}];
  });
 }
 const mobileImageNames=new Set(['mlMLB4952988337-0f7de61dab11','48oRcQNlH00KgNLHkvsG-01fea947e87b','huCYMmOsGPKJ8jOiJ1gR-8d24f1c7c22b']);
 function homeCards(products){
  return info.cards(products).replace(/<img src="([^"]+)"[^>]*>/g,(img,src)=>{
   const name=src.match(/^https:\/\/rankingdacompra\.com\.br\/produto\/imagens\/([\w-]+)\.jpg(?:\?[^"]*)?$/)?.[1];
   return mobileImageNames.has(name)?'<picture><source media="(max-width: 700px)" type="image/webp" srcset="/assets/vitrine-mobile/'+name+'.webp">'+img+'</picture>':img;
  });
 }
 function collectionCards(items){return items.map(s=>'<section class="info-home-section info-shelf" id="explore-'+esc(s.id)+'" data-info-shelf="'+esc(s.id)+'"><div class="info-shelf-heading"><div><span class="eyebrow">Seleção por categoria</span><h2>'+esc(s.title)+'</h2></div><a href="'+esc(s.path)+'">Abrir o guia da categoria →</a></div><p>'+esc(s.question)+'</p><div class="deal-grid">'+homeCards(s.products)+'</div></section>').join('');}
 function structuredData(data){
  const lists=[{id:'top6-editorial',title:'Seleção editorial para conhecer e comparar',products:selection(data)},...collections(data)];
  return {'@context':'https://schema.org','@graph':lists.filter(s=>s.products.length).map(s=>({'@type':'ItemList','@id':SITE+'/#'+(s.id==='top6-editorial'?s.id:'explore-'+s.id),name:s.title,itemListOrder:'https://schema.org/ItemListUnordered',numberOfItems:s.products.length,itemListElement:s.products.map(p=>({'@type':'ListItem',name:clean(p.title),url:SITE+info.productUrl(p)}))}))};
 }
 function videoId(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';const host=u.hostname.toLowerCase();let id='';if(['youtube.com','www.youtube.com','m.youtube.com'].includes(host))id=u.pathname==='/watch'?u.searchParams.get('v'):(u.pathname.match(/^\/(?:shorts|embed)\/([\w-]{11})\/?$/)||[])[1];else if(host==='youtu.be')id=u.pathname.slice(1);return /^[\w-]{11}$/.test(id||'')?id:'';}catch{return '';}}
 function videos(data,config){
  if(config?.youtubeShowcaseEnabled!==true)return [];
  const byPath=new Map((data.products||[]).map(p=>[info.productUrl(p),p])),seen=new Set();
  return (Array.isArray(config.youtubeShowcaseItems)?config.youtubeShowcaseItems:[]).slice(0,20).flatMap(item=>{const id=videoId(item.youtubeUrl),path=localPath(item.productUrl,/^\/produto\/[a-zA-Z0-9_-]+\.html$/),p=byPath.get(path);if(!id||seen.has(id))return [];if(!item.productUrl){const links=[item.shopeeAffiliateUrl,item.mercadoLivreAffiliateUrl,item.affiliateUrl].filter(Boolean);if(!links.length||links.some(link=>{try{const u=new URL(link);return u.protocol!=='https:'||u.username||u.password||u.port||!/(^|\.)(shopee\.com\.br|shope\.ee|meli\.la|mercadolivre\.com\.br|mercadolibre\.com)$/.test(u.hostname);}catch{return true;}}))return [];seen.add(id);return [{id,path:'/videos/assistir/'+id+'.html',direct:true,title:'Vídeo com links de compra',image:'/og-ranking-da-compra.png'}];}if(!p)return [];seen.add(id);return [{id,path,title:clean(p.title),image:info.safe(p.image||p.foto)}];});
 }
 function guideCards(items){return items.map(g=>'<a href="'+esc(g.path)+'"><strong>'+esc(g.title)+'</strong><span>Ver modelos, diferenças e limitações →</span></a>').join('');}
 function videoCards(items){return items.map(v=>'<article class="info-video-card" data-info-video-card="'+esc(v.id)+'"><div class="info-video-media"><img src="'+esc(v.image)+'" alt="'+esc(v.title)+'" loading="lazy" decoding="async" width="320" height="180"></div><h3>'+esc(v.title)+'</h3><button type="button" data-info-video-play="'+esc(v.id)+'" aria-label="Assistir ao vídeo de '+esc(v.title)+'">▶ Assistir ao vídeo</button><a href="'+esc(v.path)+'" data-info-video-product>'+ (v.direct?'Ver vídeo e links de compra →':'Conhecer o produto e suas limitações →')+'</a><a href="https://www.youtube.com/watch?v='+esc(v.id)+'" target="_blank" rel="noopener noreferrer">Abrir no YouTube ↗</a></article>').join('');}
 const needs=[
  {label:'Melhorar o Wi-Fi',guide:'/melhores-roteadores-wifi-6-apartamento.html',pair:'/comparativos/deco-x10-vs-twibi-force-ax.html',pairLabel:'Comparar Deco X10 e Twibi Force AX'},
  {label:'Escolher um fone Bluetooth',guide:'/melhores-fones-bluetooth-ate-100.html',pair:'/comparativos/redmi-buds-6-play-vs-soundcore-p30i.html',pairLabel:'Comparar Redmi Buds 6 Play e soundcore P30i'},
  {label:'Escolher um relógio para caminhada',guide:'/melhores-smartwatches-caminhada.html',pair:'/comparativos/amazfit-bip-6-vs-huawei-watch-fit-5.html',pairLabel:'Comparar Bip 6 e WATCH FIT 5'}
 ];
 function needShortcuts(data){
  const published=new Set(guides(data).map(g=>g.path));
  return needs.filter(n=>published.has(n.guide));
 }
 const renewedHighlights=[
  ['mlMLB5325059337',/redmi.*pad.*2/i,'Recentes no catálogo'],
  ['mlMLB6837388614',/delta.*122.*olympikus/i,'Recentes no catálogo'],
  ['mlMLB7378919598',/mixer.*eos.*emx02/i,'Recentes no catálogo'],
  ['N1cKmru7WcRrMBSj4ut7',/espuma.*2l.*lotus/i,'Interesse na base histórica'],
  ['hokaCwafFsMcmt9QPBdX',/hp.*135a/i,'Interesse na base histórica'],
  ['UkgpEmnU2nSDUmOujW6W',/novante.*MLB6162191874/i,'Interesse na base histórica']
 ];
 function highlights(data){
  const byId=new Map((data.products||[]).map(p=>[p.id,p])),seen=new Set();
  return renewedHighlights.flatMap(([id,guard,basis])=>{const p=byId.get(id);if(!p||!guard.test(p.title)||info.productUrl(p)==='#'||seen.has(p.category))return [];seen.add(p.category);return [{product:p,basis}];});
 }
 function markup(data,config){
  const products=selection(data),allGuides=guides(data),clips=videos(data,config),shelves=collections(data);
  const top=products.length?'<section class="info-home-section" id="melhores-escolhas" data-best-choices="true"><div id="top6-editorial"><span class="eyebrow">Seleção editorial</span><h2 data-best-title>'+(products.length===6?'Top 6 para conhecer e comparar':'Produtos para conhecer e comparar')+'</h2><p>Seis caminhos para explorar características e usos diferentes, não uma classificação do melhor para o pior. Compare apenas modelos do mesmo tipo e consulte as fontes de cada ficha.</p><div class="deal-grid" data-best-products>'+homeCards(products)+'</div><a class="button secondary" href="/melhores-escolhas.html">Explorar mais produtos selecionados</a></div></section>':'';
  const comparison=allGuides.length?'<section class="info-guides info-home-section" id="comparativos-inicio"><h2>Comparativos para cada necessidade</h2><p>Escolha uma categoria para entender formatos, recursos anunciados, vantagens e limitações. Informações não confirmadas permanecem sinalizadas.</p><nav id="guias-inicio" class="info-guide-grid" aria-label="Comparativos prioritários">'+guideCards(allGuides.slice(0,3))+'</nav>'+(allGuides.length>3?'<details class="info-home-more"><summary>Ver as outras '+(allGuides.length-3)+' categorias</summary><nav class="info-guide-grid" aria-label="Outros comparativos">'+guideCards(allGuides.slice(3))+'</nav></details>':'')+'<div class="info-home-actions"><a class="button primary" href="/comparar.html">Montar minha comparação</a><a href="/analises.html">Ver todos os guias e análises →</a></div></section>':'';
  const video=clips.length?'<section class="info-home-section" id="videos-inicio" data-info-videos><h2>Vídeos do Ranki: conheça os produtos</h2><p>Assista e abra a análise correspondente para consultar fontes e dúvidas. Os vídeos podem mostrar condições da época da gravação; confira as informações atuais na loja parceira.</p><p class="fine">O player do YouTube só é carregado quando você toca em assistir. Nenhum vídeo começa sozinho.</p><div class="info-video-grid">'+videoCards(clips.slice(0,6))+'</div>'+(clips.length>6?'<details class="info-home-more"><summary>Ver mais '+(clips.length-6)+' vídeos</summary><div class="info-video-grid">'+videoCards(clips.slice(6))+'</div></details>':'')+'</section>':'';
  const nav='<nav class="info-home-nav" aria-label="Explore a vitrine">'+(products.length?'<a href="#top6-editorial">Top 6 editorial</a>':'')+(allGuides.length?'<a href="#comparativos-inicio">Comparativos por categoria</a>':'')+(clips.length?'<a href="#videos-inicio">Vídeos dos produtos</a>':'')+'</nav>';
  const catalogue='<p class="info-catalogue-summary"><strong>'+esc(String(data.products?.length||0))+' análises no catálogo</strong><span>'+allGuides.length+' guias para explorar</span><a href="/analises.html">Conhecer todas as categorias →</a></p>';
  const shelfNav=shelves.length?'<nav class="info-home-nav info-shelf-nav" aria-label="Produtos por interesse">'+shelves.map(s=>'<a href="#explore-'+esc(s.id)+'">'+esc(s.products[0].category)+'</a>').join('')+'</nav>':'';
  const shortcuts=needShortcuts(data);
  const byNeed=shortcuts.length?'<section class="info-home-section" id="atalhos-necessidade" aria-labelledby="atalhos-necessidade-titulo"><h2 id="atalhos-necessidade-titulo">O que você precisa resolver?</h2><p>Comece por um guia ou compare dois modelos lado a lado.</p><div class="info-guide-grid">'+shortcuts.map(n=>'<article><h3><a href="'+esc(n.guide)+'">'+esc(n.label)+'</a></h3><p><a href="'+esc(n.pair)+'">'+esc(n.pairLabel)+' →</a></p></article>').join('')+'</div></section>':'';
  const renewed=highlights(data);
  const highlightsBlock=renewed.length?'<section class="info-home-section" id="destaques-renovados" aria-labelledby="destaques-renovados-titulo"><span class="eyebrow">Explore outras categorias</span><h2 id="destaques-renovados-titulo">Recentes no catálogo e interesse registrado</h2><p>Seleção renovada em 20/11/2026: combina cadastros recentes já publicados com interesse da base GA4 salva de 28/09 a 25/10/2026. Não é ranking de hoje, confirmação de estoque nem registro de vendas. Confira as fontes e limitações de cada ficha.</p><div class="deal-grid">'+renewed.map(item=>'<div data-home-highlight="'+esc(item.product.id)+'"><p class="fine">'+esc(item.basis)+'</p>'+homeCards([item.product])+'</div>').join('')+'</div></section>':'';
  return nav+info.searchForm(data)+byNeed+catalogue+top+highlightsBlock+comparison+shelfNav+collectionCards(shelves)+video;
 }
 function bind(scope){scope.addEventListener('click',event=>{const button=event.target.closest('[data-info-video-play]');if(!button||!scope.contains(button)||!videoId('https://www.youtube.com/watch?v='+button.dataset.infoVideoPlay))return;const card=button.closest('[data-info-video-card]');if(!card)return;
  for(const other of scope.querySelectorAll('[data-info-video-card]')){other.querySelector('iframe')?.remove();const img=other.querySelector('img'),play=other.querySelector('[data-info-video-play]');if(img)img.hidden=false;if(play)play.hidden=false;}
  const frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+button.dataset.infoVideoPlay+'?autoplay=1&playsinline=1&rel=0';frame.title=button.getAttribute('aria-label');frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';card.querySelector('.info-video-media').append(frame);card.querySelector('img').hidden=true;button.hidden=true;
 });}
 function init(){
  if(!info?.enabled||!/^\/(?:index\.html)?$/.test(location.pathname))return;
  const params=new URLSearchParams(location.search);if(['busca','cat','produto','categoria','finalidade'].some(key=>params.has(key)))return;
  const app=document.getElementById('app');if(!app)return;
  // Static markup remains useful with JavaScript disabled or a failed feed.
  const staticHome=app.querySelector('[data-info-home-static]');if(staticHome)bind(staticHome);
  let configPromise,pending=false;
  const config=()=>configPromise||=(fetch('/site-config.json',{cache:'no-cache',credentials:'omit'}).then(r=>{if(!r.ok)throw Error('Configuração indisponível');return r.json();}).catch(()=>null));
  const enhance=async()=>{
   const main=app.querySelector('.info-hero + main');if(!main||main.dataset.infoHomeRestored||pending)return;
   pending=true;try{const [data,settings]=await Promise.all([info.load(),config()]);if(!main.isConnected)return;
    // If configuration is temporarily unavailable, keep server-rendered videos.
    const staticVideos=staticHome?.querySelector('[data-info-videos]')?.outerHTML||'';
    main.dataset.infoHomeRestored='true';main.querySelector('#melhores-escolhas')?.remove();main.querySelector('.info-guides')?.remove();main.insertAdjacentHTML('afterbegin',markup(data,settings)+(!settings?staticVideos:''));bind(main);
   }catch{ /* Keep the previous content; never replace the page with an error. */ }finally{pending=false;}
  };
  const observer=new MutationObserver(()=>void enhance());observer.observe(app,{childList:true,subtree:true});void enhance();
 }
 return {selection,highlights,guides,needShortcuts,collections,structuredData,videoId,videos,markup,bind,init};
});
