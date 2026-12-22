import {parseYoutubeMetadata} from './video-metadata.mjs';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const SITE='https://rankingdacompra.com.br';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const xml=esc;
export async function buildVideoPages(root=process.cwd(),{refresh=false}={}){
 const items=JSON.parse(await readFile(resolve(root,'videos/dados.json'),'utf8'));
 let metadata={};try{metadata=JSON.parse(await readFile(resolve(root,'videos/metadata.json'),'utf8'));}catch{}
 if(refresh){
  const queue=items.filter(item=>!metadata[item.videoId]?.uploadDate||(/^Confira o produto na /.test(item.title)&&!metadata[item.videoId]?.title));
  const run=async()=>{while(queue.length){const item=queue.shift();try{
   const r=await fetch('https://www.youtube.com/watch?v='+item.videoId,{signal:AbortSignal.timeout(12000)});if(!r.ok)continue;
   const found=parseYoutubeMetadata(await r.text(),item.videoId),previous=metadata[item.videoId]||{};
   metadata[item.videoId]={...found,...previous,...(!previous.uploadDate&&found.uploadDate?{uploadDate:found.uploadDate,source:found.source}:{})};
  }catch{}}};
  await Promise.all([run(),run(),run()]);
 }
 await mkdir(resolve(root,'videos/assistir'),{recursive:true});
 const paths=[];
 const videoEntries=[];
 for(const item of items){
  if(!/^[\w-]{11}$/.test(item.videoId))continue;
  if(/^Confira o produto na /.test(item.title)&&metadata[item.videoId]?.title)item.title=metadata[item.videoId].title;
  if(!item.description&&metadata[item.videoId]?.description)item.description=metadata[item.videoId].description;
  const path='/videos/assistir/'+item.videoId+'.html',url=SITE+path;
  const title=item.title+' — vídeo';
  const description=item.description||('Assista ao vídeo: '+item.title+'. Consulte os links de compra e confira modelo, variante e condições diretamente na loja.');
  const thumb='https://i.ytimg.com/vi/'+item.videoId+'/hqdefault.jpg';
  const video={'@type':'VideoObject','@id':url+'#video',name:title,description,thumbnailUrl:[thumb],embedUrl:'https://www.youtube-nocookie.com/embed/'+item.videoId,...(metadata[item.videoId]?.uploadDate?{uploadDate:metadata[item.videoId].uploadDate}:{})};
  const schema={'@context':'https://schema.org','@graph':[{'@type':'WebPage','@id':url,url,name:title,description,inLanguage:'pt-BR',mainEntity:{'@id':url+'#video'}},video]};
  const offers=item.offers?.length?item.offers:[{url:item.affiliate}];
  const buttons=offers.map(o=>'<a class="buy" rel="sponsored noopener noreferrer" target="_blank" href="'+esc(o.url)+'">Comprar na '+(/(^|\.)(shopee\.com\.br|shope\.ee)$/.test(new URL(o.url).hostname)?'Shopee':'loja Mercado Livre')+' ↗</a>').join('');
  const html='<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="rdc-site-mode" content="informational"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Ranking da Compra</title><meta name="description" content="'+esc(description)+'"><meta name="robots" content="index,follow,max-image-preview:large,max-video-preview:-1"><link rel="canonical" href="'+url+'"><meta property="og:type" content="video.other"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+thumb+'"><meta name="twitter:card" content="summary_large_image"><link rel="stylesheet" href="/videos/watch.css"><script defer src="/videos/share.js"></script><script type="application/ld+json">'+JSON.stringify(schema).replace(/</g,'\\u003c')+'</script></head><body><header><a href="/">Ranking da Compra</a><a href="/videos/">Ver feed de vídeos →</a></header><main><p class="eyebrow">RANKING EM VÍDEO</p><h1>'+esc(title)+'</h1><div class="player"><iframe src="https://www.youtube-nocookie.com/embed/'+item.videoId+'?playsinline=1&amp;rel=0" title="'+esc(title)+'" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div><p>'+esc(description)+'</p><button class="share" type="button" data-share-video>Compartilhar este vídeo</button><div class="offers">'+buttons+'</div><p class="notice">Links de afiliado: podemos receber comissão. O vídeo corresponde à época da gravação. Confira variante, preço, estoque e condições na loja. Não realizamos testes físicos dos produtos.</p>'+(item.productPath?'<a href="'+esc(item.productPath)+'">Consultar informações do produto →</a>':'')+'<p><a href="https://www.youtube.com/watch?v='+item.videoId+'" target="_blank" rel="noopener noreferrer">Abrir vídeo no YouTube ↗</a></p></main><footer><a href="/politica-afiliados.html">Política de afiliados</a> · <a href="/privacidade.html">Privacidade</a></footer></body></html>';
  await writeFile(resolve(root,'.'+path),html+'\n');paths.push(path);
  videoEntries.push('<url><loc>'+xml(url)+'</loc><video:video><video:thumbnail_loc>'+xml(thumb)+'</video:thumbnail_loc><video:title>'+xml(title)+'</video:title><video:description>'+xml(description)+'</video:description><video:player_loc>'+xml('https://www.youtube-nocookie.com/embed/'+item.videoId)+'</video:player_loc>'+(metadata[item.videoId]?.uploadDate?'<video:publication_date>'+xml(metadata[item.videoId].uploadDate)+'</video:publication_date>':'')+'</video:video></url>');
 }
 await writeFile(resolve(root,'videos/dados.json'),JSON.stringify(items,null,2)+'\n');
 await writeFile(resolve(root,'videos/metadata.json'),JSON.stringify(metadata,null,2)+'\n');
 const sitemapPath=resolve(root,'sitemap.xml');
 let sitemap=await readFile(sitemapPath,'utf8');
 sitemap=sitemap.replace(/<urlset\b([^>]*)>/,(tag,attributes)=>attributes.includes('xmlns:video=')?tag:'<urlset'+attributes+' xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">');
 sitemap=sitemap.replace(/<url>\s*<loc>https:\/\/rankingdacompra\.com\.br\/videos\/assistir\/[^<]+<\/loc>[^]*?<\/url>\s*/g,'');
 sitemap=sitemap.replace('</urlset>',videoEntries.join('\n')+'\n</urlset>');
 await writeFile(sitemapPath,sitemap);
 return {pages:paths.length,dated:items.filter(i=>metadata[i.videoId]?.uploadDate).length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)console.log(await buildVideoPages(process.cwd(),{refresh:process.argv.includes('--refresh')}));
