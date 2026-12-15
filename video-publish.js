(function(root){
 'use strict';
 root.RDCPublishVideos=async function(getToken,expected,status){
  const config=await fetch('/video-publish-config.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Integração de publicação indisponível.');return r.json();});
  if(!config.enabled)throw Error('Vídeos salvos. A publicação direta ainda não foi ativada.');
  const url=new URL(config.endpoint);
  if(url.protocol!=='https:'||!url.hostname.endsWith('.workers.dev')||url.username||url.password||url.port||url.pathname!=='/publish'||url.search||url.hash)throw Error('Endereço de publicação inválido.');
  const token=await getToken();
  const response=await fetch(url.href,{method:'POST',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(25000)});
  const result=await response.json();if(response.status!==202)throw Error(result.message||'Vídeos salvos. Não foi possível publicar.');
  status.textContent='Vídeos salvos. Publicando no site… mantenha esta aba aberta.';
  for(let attempt=0;attempt<30;attempt++){
   await new Promise(resolve=>setTimeout(resolve,20000));
   try{
    const published=await fetch('/site-config.json',{cache:'no-store'}).then(r=>r.ok?r.json():null);
    if(published&&root.RDCVideoFeedAdmin.signature(published)===root.RDCVideoFeedAdmin.signature(expected)){status.textContent='Publicado! Seus vídeos já estão disponíveis na página principal.';return;}
   }catch{}
  }
  status.textContent='Vídeos salvos e publicação solicitada. Ainda não confirmamos a atualização do site. Aguarde e consulte Ver vídeos no site; não cadastre novamente.';
 };
})(window);
