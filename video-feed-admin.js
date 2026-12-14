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
  function signature(config={}){return JSON.stringify(FIELDS.map(k=>config[k]??null));}
  function assertUnchanged(current,expected){if(signature(current)!==signature(expected))throw Error('A seleção mudou em outra sessão. Recarregue antes de salvar; nada foi sobrescrito.');}
  function settings(rows,enabled,title,catalogue,original={}){
    if(rows.length>20||enabled&&!rows.length)throw Error('Escolha de 1 a 20 vídeos para ativar o feed.');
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
    host.innerHTML='<details><summary>🎬 Feed de vídeos — seleção e publicação</summary><p>Edite a mesma seleção no computador ou celular. Retirar um vídeo daqui não exclui o produto, o vídeo do YouTube ou seu link de afiliado.</p><button type="button" data-video-load>Carregar seleção de vídeos</button><div data-video-form hidden></div><p role="status" aria-live="polite" data-video-status></p></details>';
    const form=host.querySelector('[data-video-form]'),status=host.querySelector('[data-video-status]'),load=host.querySelector('[data-video-load]');
    let original={},catalogue=[],saveConfig,pending=false;
    const addRow=item=>{
      const row=el('div');row.className='video-feed-row';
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
      const legacy=el('details'),summary=el('summary','Vincular a um produto do Ranking (opcional)');legacy.append(summary,productLabel);if(item?.productUrl)legacy.open=true;row.append(videoLabel,...storeLabels,affiliateLabel,legacy,help,actions);
      if(item?.productUrl&&!catalogue.some(p=>productPath(p.url)===productPath(item.productUrl)))row.append(el('p','Fora do catálogo ativo: vínculo preservado, mas o feed não o exibe.'));
      form.querySelector('[data-video-rows]').append(row);
    };
    load.onclick=async()=>{
      if(pending)return;pending=true;load.disabled=true;status.textContent='Carregando seleção e catálogo público…';
      try{
        const live=await adapter();
        const json=async file=>{const r=await fetch(file,{cache:'no-store'});if(!r.ok)throw Error('Arquivo público indisponível: '+file);return r.json();};
        const [published,data]=await Promise.all([json('/site-config.json'),json('/informational-catalogue.json').catch(()=>({products:[]}))]);
        if(typeof live.saveConfig!=='function'||!Array.isArray(data.products))throw Error('Seleção indisponível.');
        original=live.config||{};const config={...published,...original};catalogue=data.products;saveConfig=live.saveConfig;
        form.innerHTML='<label>Título da seleção<input type="text" maxlength="80" data-video-title></label><label class="video-feed-check"><input type="checkbox" data-video-enabled> Exibir seleção no feed</label><div data-video-rows></div><button type="button" data-video-add>Adicionar linha</button><div data-video-candidate hidden></div><div class="video-feed-actions"><button type="button" data-video-save>Salvar seleção do feed</button><a href="https://github.com/informatica-byte/RankingDaCompra/actions/workflows/update-sitemap.yml" target="_blank" rel="noopener noreferrer">Publicar páginas e feed</a><a href="/videos/" target="_blank" rel="noopener noreferrer">Ver feed publicado</a><a href="/estudio-videos.html">Abrir estúdio</a></div><p>Depois de salvar, abra Publicar páginas e feed e execute o fluxo na main. Este atalho não salva rascunhos nem inicia uma publicação sozinho.</p>';
        form.querySelector('[data-video-title]').value=config.youtubeShowcaseTitle||'';form.querySelector('[data-video-enabled]').checked=config.youtubeShowcaseEnabled===true;
        (config.youtubeShowcaseItems||[]).forEach(addRow);
        form.querySelector('[data-video-add]').onclick=()=>{if(!pending&&form.querySelectorAll('.video-feed-row').length<20)addRow();};
        const query=new URLSearchParams(location.search),candidateId=query.get('feedProduct'),candidateUrl=query.get('feedVideo'),candidate=catalogue.find(p=>p.id===candidateId);
        if(candidate&&videoId(candidateUrl)){
          const box=form.querySelector('[data-video-candidate]');box.hidden=false;box.append(el('p','Vídeo vindo do estúdio: '+candidate.title));
          const button=el('button','Adicionar vídeo do estúdio à seleção');button.type='button';button.onclick=()=>{if(pending)return;if(form.querySelectorAll('.video-feed-row').length>=20){status.textContent='Limite de 20 vídeos; revise a seleção antes de adicionar.';return;}addRow({youtubeUrl:candidateUrl,productUrl:new URL(candidate.url,SITE).href});button.disabled=true;status.textContent='Vídeo incluído no rascunho. Revise e salve para confirmar.';};box.append(button);
        }
        form.querySelector('[data-video-save]').onclick=async()=>{
          if(pending)return;
          const button=form.querySelector('[data-video-save]');
          try{
            const rows=[...form.querySelectorAll('.video-feed-row')].map(r=>({youtubeUrl:r.querySelector('[data-video-url]').value,productUrl:r.querySelector('[data-video-product]').value,affiliateUrl:r.querySelector('[data-video-affiliate]').value,shopeeAffiliateUrl:r.querySelector('[data-shopee-affiliate-url]').value,mercadoLivreAffiliateUrl:r.querySelector('[data-mercado-livre-affiliate-url]').value}));
            const next=settings(rows,form.querySelector('[data-video-enabled]').checked,form.querySelector('[data-video-title]').value,catalogue,config);
            pending=true;form.querySelectorAll('button,input').forEach(e=>e.disabled=true);status.textContent='Salvando somente a seleção de vídeos…';
            await saveConfig(next,original);original={...original,...next};Object.assign(config,next);
            status.textContent='Seleção salva. Agora use Publicar páginas e feed. Produtos e links de afiliado não foram alterados.';
          }catch(error){status.textContent=error.message||'Não foi possível salvar; seleção anterior preservada.';}
          finally{pending=false;form.querySelectorAll('button,input').forEach(e=>e.disabled=false);button.disabled=false;}
        };
        form.hidden=false;load.textContent='Recarregar seleção';status.textContent='Seleção carregada. Vínculos antigos fora do catálogo foram preservados; nenhuma gravação foi feita.';
      }catch(error){status.textContent=error.message||'Entre novamente no painel.';}
      finally{pending=false;load.disabled=false;}
    };
    if(host.id==='video-feed-dashboard'){
      const hide=()=>{const legacy=document.querySelector('#growth-youtube-title')?.closest('.showcase-admin');if(legacy){legacy.hidden=true;legacy.style.display='none';return true;}return false;};
      if(!hide()){const observer=new MutationObserver(()=>{if(hide())observer.disconnect();});observer.observe(document.body,{childList:true,subtree:true});setTimeout(()=>observer.disconnect(),120000);}
    }
    if(new URLSearchParams(location.search).has('feedVideo'))host.querySelector('details').open=true;
  }
  return {videoId,productPath,affiliateStore,affiliateLinks,signature,assertUnchanged,settings,mount};
});
