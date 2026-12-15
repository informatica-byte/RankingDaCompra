(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.RDCVideoFeedAdmin=api;
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const SITE='https://rankingdacompra.com.br';
  const FIELDS=['youtubeShowcaseEnabled','youtubeShowcaseTitle','youtubeShowcaseLinks','youtubeShowcaseItems'];
  function videoId(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';let id='';if(['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname))id=u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:shorts|embed)\/([\w-]{11})\/?$/)?.[1];else if(u.hostname==='youtu.be')id=u.pathname.slice(1);return /^[\w-]{11}$/.test(id||'')?id:'';}catch{return '';}}
  function productPath(value){try{const u=new URL(value,SITE);return u.origin===SITE&&!u.search&&!u.hash&&!u.username&&!u.password&&/^\/produto\/[A-Za-z0-9_-]+\.html$/.test(u.pathname)?u.pathname:'';}catch{return '';}}
  function affiliateStore(value){try{const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.port)return '';if(/(^|\.)(shopee\.com\.br|shope\.ee)$/.test(u.hostname))return 'Shopee';if(/(^|\.)(meli\.la|mercadolivre\.com\.br|mercadolibre\.com)$/.test(u.hostname))return 'Mercado Livre';return '';}catch{return '';}}
  function affiliateLinks(row){
    const links=[];
    for(const [key,store] of [['shopeeAffiliateUrl','Shopee'],['mercadoLivreAffiliateUrl','Mercado Livre'],['affiliateUrl','']]){
      const url=String(row[key]||'').trim();if(!url)continue;
      const actual=affiliateStore(url);if(!actual||(store&&store!==actual))throw Error('Confira o link HTTPS de afiliado no campo da loja correspondente.');
      if(!links.some(x=>x.store===actual))links.push({store:actual,url});
    }
    return links;
  }
  function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(key=>[key,canonical(value[key])]));return value;}
  function signature(config={}){return JSON.stringify(canonical(FIELDS.map(k=>config[k]??null)));}
  function assertUnchanged(current,expected){if(signature(current)!==signature(expected))throw Error('A seleção mudou em outra sessão. Recarregue antes de salvar; nada foi sobrescrito.');}
  function settings(rows,enabled,title,catalogue,original={}){
    if(enabled&&!rows.length)throw Error('Adicione pelo menos um vídeo para ativar o feed.');
    if(new TextEncoder().encode(JSON.stringify(rows)).length>800000)throw Error('A seleção atingiu o limite técnico de armazenamento. Nada foi removido; entre em contato para ampliar o formato.');
    const available=new Set(catalogue.map(p=>productPath(p.url)));
    const preserved=new Set((original.youtubeShowcaseItems||[]).map(x=>JSON.stringify([x.youtubeUrl,x.productUrl])));
    const seen=new Set();
    const items=rows.map(row=>{
      const youtubeUrl=String(row.youtubeUrl||'').trim(),productUrl=String(row.productUrl||'').trim();
      if(!videoId(youtubeUrl)||(productUrl&&!productPath(productUrl)))throw Error('Confira o link do YouTube e a página exata do produto em cada linha.');
      if(seen.has(videoId(youtubeUrl)))throw Error('O mesmo vídeo não pode aparecer duas vezes.');seen.add(videoId(youtubeUrl));
      if(productUrl&&!available.has(productPath(productUrl))&&!preserved.has(JSON.stringify([youtubeUrl,productUrl])))throw Error('Um novo vídeo precisa apontar para um produto do catálogo publicado.');
      const affiliateUrl=String(row.affiliateUrl||'').trim();
      if(!productUrl&&!affiliateLinks(row).length)throw Error('Cole o link de afiliado da Shopee ou do Mercado Livre. Não é necessário cadastrar um produto.');
      if(affiliateUrl&&!affiliateStore(affiliateUrl))throw Error('Use um link HTTPS de afiliado da Shopee ou do Mercado Livre.');
      affiliateLinks(row);
      return {youtubeUrl,productUrl,...(affiliateUrl?{affiliateUrl}:{}),...Object.fromEntries(['shopeeAffiliateUrl','mercadoLivreAffiliateUrl'].filter(k=>String(row[k]||'').trim()).map(k=>[k,String(row[k]).trim()]))};
    });
    return {youtubeShowcaseEnabled:Boolean(enabled),youtubeShowcaseTitle:String(title||'Vídeos do Ranki: produtos em destaque').trim().slice(0,80),youtubeShowcaseLinks:items.map(x=>x.youtubeUrl),youtubeShowcaseItems:items};
  }
  function mount(host,adapter){
    if(!host||host.dataset.videoFeedMounted)return;host.dataset.videoFeedMounted='true';host.classList.add('video-feed-admin');
    const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
    host.innerHTML='<details><summary>🎬 Publicar vídeos</summary><p>Cole o YouTube e o afiliado de uma ou das duas lojas. Não precisa cadastrar produto.</p><button type="button" data-video-load>Carregar seleção de vídeos</button><div data-video-form hidden></div><p role="status" aria-live="polite" data-video-status></p></details>';
    const form=host.querySelector('[data-video-form]'),status=host.querySelector('[data-video-status]'),load=host.querySelector('[data-video-load]');
    let original={},catalogue=[],saveConfig,getPublishToken,pending=false,directPublishEnabled=false;
    const addRow=item=>{
      const row=el('details');row.className='video-feed-row';row.open=!item;const rowTitle=el('summary',item?'Vídeo • '+videoId(item.youtubeUrl):'Novo vídeo — cole os links');const body=el('div');body.className='video-feed-row-body';row.append(rowTitle,body);
      const videoLabel=el('label','Link do vídeo no YouTube'),video=el('input');video.type='url';video.dataset.videoUrl='';video.value=item?.youtubeUrl||'';videoLabel.append(video);
      const productLabel=el('label','Página no Ranking da Compra (opcional, para vínculos existentes)'),product=el('input');product.type='url';product.dataset.videoProduct='';product.value=item?.productUrl||'';productLabel.append(product);
      const affiliateLabel=el('label','Link de afiliado da Shopee ou Mercado Livre'),affiliate=el('input');affiliate.type='url';affiliate.dataset.videoAffiliate='';affiliate.value=item?.affiliateUrl||'';affiliate.placeholder='Link da Shopee ou do Mercado Livre';affiliateLabel.append(affiliate);
      const storeLabels=[];
      for(const [key,label] of [['shopeeAffiliateUrl','Link de afiliado da Shopee'],['mercadoLivreAffiliateUrl','Link de afiliado do Mercado Livre']]){
        const labelEl=el('label',label),input=el('input');input.type='url';input.dataset[key]='';input.value=item?.[key]||'';labelEl.append(input);storeLabels.push(labelEl);
      }
      affiliateLabel.hidden=!item?.affiliateUrl;
      const help=el('p','Preencha uma loja ou as duas. Confira se os links correspondem ao mesmo produto e variante do vídeo. Não é necessário cadastrar produto.');
      const actions=el('div');actions.className='video-feed-row-actions';
      for(const [label,action] of [['↑ Subir',()=>{if(row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling);}],['↓ Descer',()=>{if(row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row);}],['Retirar da seleção',()=>row.remove()]]){const b=el('button',label);b.type='button';b.onclick=()=>{if(!pending)action();};actions.append(b);}
      const legacy=el('details'),summary=el('summary','Vincular a um produto do Ranking (opcional)');legacy.append(summary,productLabel);body.append(videoLabel,...storeLabels,affiliateLabel,legacy,help,actions);
      if(item?.productUrl&&!catalogue.some(p=>productPath(p.url)===productPath(item.productUrl)))body.append(el('p','Fora do catálogo ativo: vínculo preservado, mas o feed não o exibe.'));
      if(item)form.querySelector('[data-video-rows]').append(row);else{form.querySelector('[data-video-rows]').prepend(row);video.focus();}
      video.addEventListener('input',()=>{rowTitle.textContent=videoId(video.value)?'Vídeo • '+videoId(video.value):'Novo vídeo — cole os links';});
    };
    load.onclick=async()=>{
      if(pending)return;pending=true;load.disabled=true;status.textContent='Carregando seleção e catálogo público…';
      try{
        const live=await adapter();
        const json=async file=>{const r=await fetch(file,{cache:'no-store'});if(!r.ok)throw Error('Arquivo público indisponível: '+file);return r.json();};
        const [published,data]=await Promise.all([json('/site-config.json'),json('/informational-catalogue.json').catch(()=>({products:[]}))]);
        if(typeof live.saveConfig!=='function'||!Array.isArray(data.products))throw Error('Seleção indisponível.');
        original=live.config||{};const config={...published,...original};catalogue=data.products;saveConfig=live.saveConfig;getPublishToken=live.getPublishToken;
        form.innerHTML='<div class="video-feed-quick"><button type="button" data-video-add>＋ Adicionar vídeo</button><a href="/videos/" target="_blank" rel="noopener noreferrer">Ver vídeos no site ↗</a></div><details class="video-feed-options"><summary>Opções da seleção</summary><label>Título da seleção<input type="text" maxlength="80" data-video-title></label><label class="video-feed-check"><input type="checkbox" data-video-enabled> Exibir seleção no feed</label><a href="/estudio-videos.html">Abrir estúdio</a></details><div data-video-candidate hidden></div><div data-video-rows></div><div class="video-feed-publish"><div class="video-feed-actions"><button type="button" data-video-save>1. Salvar vídeos</button><a data-video-publish href="https://github.com/informatica-byte/RankingDaCompra/actions/workflows/update-sitemap.yml" target="_blank" rel="noopener noreferrer">2. Publicar no site ↗</a></div><p data-video-help>Salve primeiro. Depois, abra Publicar no site e, no GitHub, escolha main e toque em Run workflow (Executar fluxo). Aguarde a conclusão para os vídeos aparecerem.</p></div>';
        form.querySelector('[data-video-title]').value=config.youtubeShowcaseTitle||'';form.querySelector('[data-video-enabled]').checked=config.youtubeShowcaseEnabled===true;
        (config.youtubeShowcaseItems||[]).forEach(addRow);
        form.querySelector('[data-video-add]').onclick=()=>{if(pending)return;addRow();};
        const query=new URLSearchParams(location.search),candidateId=query.get('feedProduct'),candidateUrl=query.get('feedVideo'),candidate=catalogue.find(p=>p.id===candidateId);
        if(candidate&&videoId(candidateUrl)){
          const box=form.querySelector('[data-video-candidate]');box.hidden=false;box.append(el('p','Vídeo vindo do estúdio: '+candidate.title));
          const button=el('button','Adicionar vídeo do estúdio à seleção');button.type='button';button.onclick=()=>{if(pending)return;addRow({youtubeUrl:candidateUrl,productUrl:new URL(candidate.url,SITE).href});button.disabled=true;status.textContent='Vídeo incluído no rascunho. Revise e salve para confirmar.';};box.append(button);
        }
        form.querySelector('[data-video-save]').onclick=async()=>{
          if(pending)return;
          const button=form.querySelector('[data-video-save]');
          try{
            const rows=[...form.querySelectorAll('.video-feed-row')].map(r=>({youtubeUrl:r.querySelector('[data-video-url]').value,productUrl:r.querySelector('[data-video-product]').value,affiliateUrl:r.querySelector('[data-video-affiliate]').value,shopeeAffiliateUrl:r.querySelector('[data-shopee-affiliate-url]').value,mercadoLivreAffiliateUrl:r.querySelector('[data-mercado-livre-affiliate-url]').value}));
            const next=settings(rows,form.querySelector('[data-video-enabled]').checked,form.querySelector('[data-video-title]').value,catalogue,config);
            pending=true;form.querySelectorAll('button,input').forEach(e=>e.disabled=true);status.textContent='Salvando somente a seleção de vídeos…';
            await saveConfig(next,original);original={...original,...next};Object.assign(config,next);
            if(typeof getPublishToken==='function'&&directPublishEnabled)await window.RDCPublishVideos(getPublishToken,next,status);
            else status.textContent='Vídeos salvos! Falta publicar: toque em 2. Publicar no site e execute o fluxo no GitHub.';
          }catch(error){status.textContent=error.message||'Não foi possível salvar; seleção anterior preservada.';}
          finally{pending=false;form.querySelectorAll('button,input').forEach(e=>e.disabled=false);button.disabled=false;}
        };
        fetch('/video-publish-config.json',{cache:'no-store'}).then(r=>r.json()).then(c=>{if(c.enabled&&typeof getPublishToken==='function'){directPublishEnabled=true;form.querySelector('[data-video-save]').textContent='Salvar e publicar';form.querySelector('[data-video-publish]').hidden=true;form.querySelector('[data-video-help]').textContent='Cole os links e toque em Salvar e publicar. Aguarde a confirmação nesta tela.';}}).catch(()=>{});
        form.hidden=false;load.textContent='Atualizar lista';status.textContent='Pronto. Toque em ＋ Adicionar vídeo ou abra um vídeo abaixo para editar.';
      }catch(error){status.textContent=error.message||'Entre novamente no painel.';}
      finally{pending=false;load.disabled=false;}
    };
    host.querySelector('details').addEventListener('toggle',event=>{if(event.target===host.querySelector('details')&&event.target.open&&!form.childElementCount&&!pending)load.click();});
    if(host.id==='video-feed-dashboard'){
      const hide=()=>{const legacy=document.querySelector('#growth-youtube-title')?.closest('.showcase-admin');if(legacy){legacy.hidden=true;legacy.style.display='none';return true;}return false;};
      if(!hide()){const observer=new MutationObserver(()=>{if(hide())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),120000);}
    }
    if(new URLSearchParams(location.search).has('feedVideo'))host.querySelector('details').open=true;
  }
  return {videoId,productPath,affiliateStore,affiliateLinks,signature,assertUnchanged,settings,mount};
});
