const decode=s=>String(s).replace(/&(?:amp|quot|apos|lt|gt|#39|#\d+|#x[0-9a-f]+);/gi,entity=>{const simple={'&amp;':'&','&quot;':'"','&apos;':"'",'&lt;':'<','&gt;':'>','&#39;':"'"};if(simple[entity.toLowerCase()])return simple[entity.toLowerCase()];const hex=entity.startsWith('&#x');const n=parseInt(entity.slice(hex?3:2,-1),hex?16:10);return n>0&&n<=0x10ffff?String.fromCodePoint(n):'';});
export function parseYoutubeMetadata(html,id,now=Date.now()){
 if(!/^[\w-]{11}$/.test(id))throw Error('ID de vídeo inválido.');
 const metas=[...html.matchAll(/<meta\b[^>]*>/gi)].map(m=>Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(a=>[a[1].toLowerCase(),decode(a[2])])));
 const date=metas.find(m=>['datePublished','uploadDate'].includes(m.itemprop))?.content;
 const rawTitle=metas.find(m=>m.name==='title'||m.property==='og:title')?.content||'';
 const title=rawTitle.replace(/\s+/g,' ').trim().slice(0,140);
 const result={};
 if(date&&/^\d{4}-\d\d-\d\dT/.test(date)&&Number.isFinite(Date.parse(date))&&Date.parse(date)<=now)Object.assign(result,{uploadDate:date,source:'https://www.youtube.com/watch?v='+id});
 if(title&&!/^(?:\d{1,2} de .+ de \d{4}|sem t[ií]tulo|untitled|youtube)$/i.test(title))Object.assign(result,{title,titleSource:'https://www.youtube.com/watch?v='+id});
 return result;
}
