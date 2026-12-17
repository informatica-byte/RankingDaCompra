import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import home from '../informational-home.js';
import admin from '../video-feed-admin.js';

export const videoHomeAsset = '<script defer src="/video-home.js?v=20261217-orange"></script>';
export function withVideoHome(html) {
  return html.replace(/<script defer src="\/video-home\.js[^>]*><\/script>/g, '').replace('</head>', videoHomeAsset + '</head>');
}
const decode = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
export function safeOffer(value) {
  try {const u = new URL(value); return u.protocol === 'https:' && !u.username && !u.password && !u.port && /(^|\.)(meli\.la|mercadolivre\.com\.br|mercadolibre\.com|shopee\.com\.br|shope\.ee)$/.test(u.hostname);} catch {return false;}
}
export async function buildVideoFeed(root = process.cwd()) {
  const [data, config] = await Promise.all(['informational-catalogue.json', 'site-config.json'].map(async file => JSON.parse(await readFile(resolve(root,file),'utf8'))));
  let metadata={};try{metadata=JSON.parse(await readFile(resolve(root,'videos/metadata.json'),'utf8'));}catch{}
  const products = new Map(data.products.map(p => [new URL(p.url, 'https://rankingdacompra.com.br').pathname, p]));
  const items = [];
  const linked=new Map(home.videos(data,config).map(clip=>[clip.id,clip]));
  const seen=new Set();
  for (const selected of (config.youtubeShowcaseEnabled===true?config.youtubeShowcaseItems||[]:[])) {
    const videoId=home.videoId(selected.youtubeUrl);
    if(!videoId||seen.has(videoId))continue;
    seen.add(videoId);
    let offers;try{offers=admin.affiliateLinks(selected);}catch{continue;}
    if(!selected.productUrl){
      if(!offers.length)continue;
      const store=/(^|\.)(shopee\.com\.br|shope\.ee)$/.test(new URL(offers[0].url).hostname)?'Shopee':'Mercado Livre';
      items.push({id:'video_'+videoId,videoId,title:String(selected.videoTitle||metadata[videoId]?.title||('Confira o produto na '+store)).trim().slice(0,140),...(selected.videoDescription||metadata[videoId]?.description?{description:String(selected.videoDescription||metadata[videoId].description).trim().slice(0,500)}:{}),category:store,categoryId:store==='Shopee'?'shopee':'mercado_livre',image:'/og-ranking-da-compra.png',affiliate:offers[0].url,offers});
      continue;
    }
    const clip=linked.get(videoId);
    if(!clip)continue;
    const product = products.get(clip.path);
    if (!product) continue;
    const html = await readFile(resolve(root, '.' + clip.path), 'utf8');
    if (/rdc-paused-product|rdc-retired-product|http-equiv=["']refresh/i.test(html)) continue;
    const anchor = [...html.matchAll(/<a\b[^>]*>/g)].map(m => m[0]).find(a => /\bid="affiliate-offer"/.test(a));
    const affiliate = offers[0]?.url || decode(anchor?.match(/\bhref="([^"]+)"/)?.[1] || '');
    if (!safeOffer(affiliate)) continue;
    const image = new URL(product.image, 'https://rankingdacompra.com.br');
    if (image.origin !== 'https://rankingdacompra.com.br' || !image.pathname.startsWith('/produto/imagens/')) continue;
    items.push({id:product.id, videoId:clip.id, title:selected.videoTitle||product.title,...(selected.videoDescription?{description:String(selected.videoDescription).slice(0,500)}:{}), category:product.category, categoryId:product.categoryId, image:image.pathname + image.search, productPath:clip.path, affiliate,...(offers.length?{offers}:{})});
  }
  await mkdir(resolve(root, 'videos'), {recursive:true});
  await writeFile(resolve(root,'videos/dados.json'), JSON.stringify(items,null,2) + '\n');
  return {videos:items.length};
}
if(process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(await buildVideoFeed());
