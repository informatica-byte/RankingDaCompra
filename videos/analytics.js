(function(root,factory){
  const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.RDCFeedAnalytics=api;api.init(root);}
})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  function offerData(item){
    if(!/^[A-Za-z0-9_-]{1,100}$/.test(item?.id||''))return null;
    let url;try{url=new URL(item.affiliate);}catch{return null;}
    if(url.protocol!=='https:'||url.username||url.password||url.port||!/(^|\.)(meli\.la|mercadolivre\.com\.br|shopee\.com\.br|shope\.ee)$/.test(url.hostname))return null;
    return {id:item.id,title:String(item.title||'').slice(0,180),category:String(item.category||'').slice(0,100),marketplace:/(^|\.)(shopee\.com\.br|shope\.ee)$/.test(url.hostname)?'shopee':'mercado_livre'};
  }
  function record(item,host){
    const data=offerData(item);
    if(!data||!host?.RDCPrivacy?.analyticsAllowed())return false;
    if(typeof host.RankingProductMetrics?.recordOffer!=='function')return false;
    try{Promise.resolve(host.RankingProductMetrics.recordOffer(data)).catch(()=>{});return true;}catch{return false;}
  }
  function recordVideo(item,host,event,seen){
    if(!/^[\w-]{11}$/.test(item?.videoId||'')||!host?.RDCPrivacy?.analyticsAllowed()||typeof host.gtag!=='function')return false;
    if(seen.has(item.videoId))return false;
    seen.add(item.videoId);
    try{host.gtag('event',event,{video_id:item.videoId,video_category:String(item.category||'').slice(0,100)});return true;}
    catch{return false;}
  }
  function init(win){
    let host=win;
    try{if(win.parent!==win&&win.parent.location.origin===win.location.origin)host=win.parent;}catch{}
    win.RDCRecordFeedOffer=item=>record(item,host);
    const viewed=new Set(),played=new Set();
    win.RDCRecordFeedView=item=>recordVideo(item,host,'feed_video_view',viewed);
    win.RDCRecordFeedPlay=item=>recordVideo(item,host,'feed_video_play',played);
    const privacy=()=>host.document.querySelector('.rdc-privacy-settings')?.click();
    const ready=()=>win.document.querySelector('[data-feed-privacy]')?.addEventListener('click',privacy);
    if(win.document.readyState==='loading')win.document.addEventListener('DOMContentLoaded',ready,{once:true});else ready();
    if(host!==win)return;
    // Standalone /videos/ uses the same consent and tracking code, without home widgets.
    win.RDCFeedMetricsOnly=true;
    const script=(src,next)=>{const s=win.document.createElement('script');s.src=src;if(next)s.onload=next;win.document.head.append(s);};
    script('/privacy-controls.js?v=20261210-feed',()=>script('/growth-tools.js?v=20261112-ranki2&feed=20261210-1'));
  }
  return {offerData,record,init};
});
