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
      const seo=typeof window==='object'?window.RDCVideoSeo?.fields(row):null;
      const videoTitle=String(seo?.videoTitle??row.videoTitle??'').replace(/[<>\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,140),videoDescription=String(seo?.videoDescription??row.videoDescription??'').replace(/[<>\u0000-\u001f]/g,' ').replace(/\s+/g,' ').trim().slice(0,500);
      return {youtubeUrl,productUrl,...(videoTitle?{videoTitle}:{}),...(videoDescription?{videoDescription}:{}),...(affiliateUrl?{affiliateUrl}:{}),...Object.fromEntries(['shopeeAffiliateUrl','mercadoLivreAffiliateUrl'].filter(k=>String(row[k]||'').trim()).map(k=>[k,String(row[k]).trim()]))};
    });
    return {youtubeShowcaseEnabled:Boolean(enabled),youtubeShowcaseTitle:String(title||'Vídeos do Ranki: produtos em destaque').trim().slice(0,80),youtubeShowcaseLinks:items.map(x=>x.youtubeUrl),youtubeShowcaseItems:items};
  }
  function mount(host,adapter){
    if(!host||host.dataset.videoFeedMounted)return;host.dataset.videoFeedMounted='true';host.classList.add('video-feed-admin');
    const el=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
    host.innerHTML='<details open><summary>🎬 Publicar vídeo</summary><p>Cole o vídeo do YouTube e o link de afiliado da Shopee ou do Mercado Livre.</p><button type="button" data-video-load>Começar a publicar vídeo</button><div data-video-form hidden></div><p role="status" aria-live="polite" data-video-status></p></details>';
    const form=host.querySelector('[data-video-form]'),status=host.querySelector('[data-video-status]'),load=host.querySelector('[data-video-load]');
    const panel=host.parentElement;
    if(panel?.id==='admin-content'||panel?.id==='app'){
      panel.classList.add('video-focus');
      const toggle=el('button','Mostrar outras ferramentas');toggle.type='button';toggle.className='video-tools-toggle';toggle.setAttribute('aria-expanded','false');
      toggle.onclick=()=>{const expanded=panel.classList.toggle('video-tools-open');toggle.setAttribute('aria-expanded',String(expanded));toggle.textContent=expanded?'Recolher outras ferramentas':'Mostrar outras ferramentas';};
      host.after(toggle);
    }
    let original={},catalogue=[],metadata={},saveConfig,getPublishToken,suggestVideo,pending=false,directPublishEnabled=false,aiBusy=false;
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
      const known=metadata[videoId(item?.youtubeUrl)]||{};
      const titleLabel=el('label','Nome do produto / título do vídeo'),seoTitle=el('input');seoTitle.type='text';seoTitle.maxLength=140;seoTitle.dataset.videoSeoTitle='';seoTitle.value=item?.videoTitle||known.title||'';titleLabel.append(seoTitle);
      const descriptionLabel=el('label','Descrição do vídeo'),seoDescription=el('textarea');seoDescription.maxLength=500;seoDescription.rows=3;seoDescription.dataset.videoSeoDescription='';seoDescription.value=item?.videoDescription||known.description||'';descriptionLabel.append(seoDescription);
      const fill=el('button','✨ Preencher nome e descrição'),fillStatus=el('p');fill.type='button';fill.dataset.videoAutofill='';fillStatus.setAttribute('role','status');fillStatus.setAttribute('aria-live','polite');
      let sequence=0,lastAttempt='',timer;
      const refreshSummary=()=>{rowTitle.textContent=seoTitle.value.trim()||('Vídeo • '+videoId(video.value));};
      const populate=async()=>{
        if(pending||aiBusy||!row.isConnected||!videoId(video.value)||seoTitle.value.trim()&&seoDescription.value.trim())return;
        const links=affiliateLinks({shopeeAffiliateUrl:body.querySelector('[data-shopee-affiliate-url]').value,mercadoLivreAffiliateUrl:body.querySelector('[data-mercado-livre-affiliate-url]').value,affiliateUrl:affiliate.value});
        if(!links.length&&!product.value)return;
        const current=++sequence,key=JSON.stringify([video.value,product.value,links]);if(lastAttempt===key)return;lastAttempt=key;
        const oldTitle=seoTitle.value,oldDescription=seoDescription.value,known=metadata[videoId(video.value)],matched=catalogue.find(p=>productPath(p.url)===productPath(product.value));
        aiBusy=true;row.dataset.videoFilling='true';fill.disabled=true;fillStatus.textContent='Preparando nome e descrição…';
        try{
          let result;
          const title=known?.title||matched?.title;
          if(title)result={videoTitle:title,videoDescription:known?.description||('Assista ao vídeo de '+title+'. Confira modelo, variante e condições na loja.')};
          else{if(typeof suggestVideo!=='function')throw Error('IA indisponível.');result=await suggestVideo({youtubeUrl:'https://www.youtube.com/watch?v='+videoId(video.value),affiliateUrls:links.map(o=>o.url)});}
          if(current!==sequence||!row.isConnected)return;
          if(!oldTitle&&seoTitle.value===oldTitle)seoTitle.value=result.videoTitle||'';
          if(!oldDescription&&seoDescription.value===oldDescription)seoDescription.value=result.videoDescription||'';
          refreshSummary();fillStatus.textContent=title?'Dados públicos preenchidos. Confira antes de salvar.':'Sugestão da IA preenchida. Confira o produto e o texto antes de salvar.';
        }catch{if(current===sequence&&row.isConnected)fillStatus.textContent='Não foi possível preencher automaticamente agora. Digite o nome e a descrição; seus links foram preservados.';}
        finally{aiBusy=false;delete row.dataset.videoFilling;fill.disabled=false;}
      };
      fill.onclick=()=>{lastAttempt='';void populate().catch(()=>{fillStatus.textContent='Confira os links das lojas antes de preencher.';});};
      const schedule=()=>{sequence++;clearTimeout(timer);timer=setTimeout(()=>void populate().catch(()=>{}),700);};
      for(const input of [video,product,affiliate,...storeLabels.map(label=>label.querySelector('input'))]){input.addEventListener('change',schedule);input.addEventListener('input',schedule);}
      seoTitle.addEventListener('input',refreshSummary);refreshSummary();
      const actions=el('div');actions.className='video-feed-row-actions';
      for(const [label,action] of [['↑ Subir',()=>{if(row.previousElementSibling)row.parentNode.insertBefore(row,row.previousElementSibling);}],['↓ Descer',()=>{if(row.nextElementSibling)row.parentNode.insertBefore(row.nextElementSibling,row);}],['Retirar da seleção',()=>row.remove()]]){const b=el('button',label);b.type='button';b.onclick=()=>{if(!pending)action();};actions.append(b);}
      const legacy=el('details'),summary=el('summary','Vincular a um produto do Ranking (opcional)');legacy.append(summary,productLabel);body.append(videoLabel,...storeLabels,affiliateLabel,fill,titleLabel,descriptionLabel,fillStatus,legacy,help,actions);
      if(item?.productUrl&&!catalogue.some(p=>productPath(p.url)===productPath(item.productUrl)))body.append(el('p','Fora do catálogo ativo: vínculo preservado, mas o feed não o exibe.'));
      if(item)form.querySelector('[data-video-rows]').append(row);else{form.querySelector('[data-video-new]').prepend(row);video.focus();}
      video.addEventListener('input',()=>{rowTitle.textContent=videoId(video.value)?'Vídeo • '+videoId(video.value):'Novo vídeo — cole os links';});
    };
    load.onclick=async()=>{
      if(pending)return;pending=true;load.disabled=true;status.textContent='Carregando seleção e catálogo público…';
      try{
        const live=await adapter();
        const json=async file=>{const r=await fetch(file,{cache:'no-store'});if(!r.ok)throw Error('Arquivo público indisponível: '+file);return r.json();};
        const [published,data,videoMetadata]=await Promise.all([json('/site-config.json'),json('/informational-catalogue.json').catch(()=>({products:[]})),json('/videos/metadata.json').catch(()=>({}))]);metadata=videoMetadata;
        if(typeof live.saveConfig!=='function'||!Array.isArray(data.products))throw Error('Seleção indisponível.');
        original=live.config||{};const config={...published,...original};catalogue=data.products;saveConfig=live.saveConfig;getPublishToken=live.getPublishToken;suggestVideo=live.suggestVideo;
        form.innerHTML='<div class="video-feed-quick"><button type="button" data-video-add>＋ Adicionar novo vídeo</button><div class="video-feed-actions"><button type="button" data-video-save>1. Salvar vídeos</button><a data-video-publish href="https://github.com/informatica-byte/RankingDaCompra/actions/workflows/update-sitemap.yml" target="_blank" rel="noopener noreferrer">2. Publicar no site ↗</a></div></div><p class="video-feed-help" data-video-help>Salve primeiro. Depois publique no site.</p><div data-video-candidate hidden></div><div data-video-new></div><details class="video-feed-saved"><summary data-video-saved-summary>Vídeos já cadastrados</summary><div data-video-rows></div></details><details class="video-feed-options"><summary>Outras opções</summary><label>Título da seleção<input type="text" maxlength="80" data-video-title></label><label class="video-feed-check"><input type="checkbox" data-video-enabled> Exibir seleção no feed</label><a href="/estudio-videos.html">Abrir estúdio</a><br><a href="/videos/" target="_blank" rel="noopener noreferrer">Ver vídeos no site ↗</a></details>';
        form.querySelector('[data-video-title]').value=config.youtubeShowcaseTitle||'';form.querySelector('[data-video-enabled]').checked=config.youtubeShowcaseEnabled===true;
        (config.youtubeShowcaseItems||[]).forEach(addRow);
        const savedSummary=form.querySelector('[data-video-saved-summary]');
        const updateSavedCount=()=>{const count=form.querySelector('[data-video-rows]').children.length;savedSummary.textContent=`Vídeos já cadastrados (${count}) — toque para editar`;};
        updateSavedCount();form.querySelector('[data-video-rows]').addEventListener('click',()=>setTimeout(updateSavedCount,0));
        form.querySelector('[data-video-add]').onclick=()=>{if(pending)return;addRow();};
        const query=new URLSearchParams(location.search),candidateId=query.get('feedProduct'),candidateUrl=query.get('feedVideo'),candidate=catalogue.find(p=>p.id===candidateId);
        if(candidate&&videoId(candidateUrl)){
          const box=form.querySelector('[data-video-candidate]');box.hidden=false;box.append(el('p','Vídeo vindo do estúdio: '+candidate.title));
          const button=el('button','Adicionar vídeo do estúdio à seleção');button.type='button';button.onclick=()=>{if(pending)return;addRow({youtubeUrl:candidateUrl,productUrl:new URL(candidate.url,SITE).href});button.disabled=true;status.textContent='Vídeo incluído no rascunho. Revise e salve para confirmar.';};box.append(button);
        }
        form.querySelector('[data-video-save]').onclick=async()=>{
          if(pending)return;
          if(aiBusy){status.textContent='Aguarde o preenchimento terminar e confira os textos antes de salvar.';return;}
          const button=form.querySelector('[data-video-save]');
          try{
            const rows=[...form.querySelectorAll('.video-feed-row')].map(r=>({youtubeUrl:r.querySelector('[data-video-url]').value,productUrl:r.querySelector('[data-video-product]').value,affiliateUrl:r.querySelector('[data-video-affiliate]').value,shopeeAffiliateUrl:r.querySelector('[data-shopee-affiliate-url]').value,mercadoLivreAffiliateUrl:r.querySelector('[data-mercado-livre-affiliate-url]').value,videoTitle:r.querySelector('[data-video-seo-title]').value,videoDescription:r.querySelector('[data-video-seo-description]').value}));
            const next=settings(rows,form.querySelector('[data-video-enabled]').checked,form.querySelector('[data-video-title]').value,catalogue,config);
            pending=true;form.querySelectorAll('button,input,textarea').forEach(e=>e.disabled=true);status.textContent='Salvando somente a seleção de vídeos…';
            await saveConfig(next,original);original={...original,...next};Object.assign(config,next);
            if(typeof getPublishToken==='function'&&directPublishEnabled)await window.RDCPublishVideos(getPublishToken,next,status);
            else status.textContent='Vídeos salvos! Falta publicar: toque em 2. Publicar no site e execute o fluxo no GitHub.';
          }catch(error){status.textContent=error.message||'Não foi possível salvar; seleção anterior preservada.';}
          finally{pending=false;form.querySelectorAll('button,input,textarea').forEach(e=>e.disabled=false);button.disabled=false;}
        };
        fetch('/video-publish-config.json',{cache:'no-store'}).then(r=>r.json()).then(c=>{if(c.enabled&&typeof getPublishToken==='function'){directPublishEnabled=true;form.querySelector('[data-video-save]').textContent='Salvar e publicar';form.querySelector('[data-video-publish]').hidden=true;form.querySelector('[data-video-help]').textContent='Cole os links e toque em Salvar e publicar. Aguarde a confirmação nesta tela.';}}).catch(()=>{});
        form.hidden=false;load.textContent='Atualizar vídeos';status.textContent='Pronto para adicionar um vídeo. Os vídeos já cadastrados estão recolhidos abaixo.';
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
