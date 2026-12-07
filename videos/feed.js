'use strict';
const feed = document.querySelector('#feed');
const counter = document.querySelector('#counter');
let all = [], shown = [], observer;
const element = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function stopPlayers() { document.querySelectorAll('.player,.close').forEach(e => e.remove()); }
function play(card, item) {
  stopPlayers();
  const player = element('div', 'player');
  const iframe = element('iframe');
  iframe.title = `Vídeo de ${item.title}`;
  iframe.src = `https://www.youtube-nocookie.com/embed/${item.videoId}?autoplay=1&playsinline=1&rel=0`;
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  iframe.allowFullscreen = true;
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  player.append(iframe);
  const close = element('button', 'close', '✕ Fechar vídeo');
  close.onclick = () => { stopPlayers(); card.querySelector('.start').focus(); };
  card.append(player, close);
}
function render(category = '') {
  stopPlayers(); observer?.disconnect();
  shown = all.filter(p => !category || p.categoryId === category);
  feed.replaceChildren();
  for (const [index, item] of shown.entries()) {
    const card = element('article', 'card'); card.dataset.index = index;
    card.setAttribute('aria-label', `${index + 1} de ${shown.length}: ${item.title}`);
    const image = element('img', 'poster'); image.src = item.image; image.alt = item.title; image.loading = index ? 'lazy' : 'eager';
    const start = element('button', 'start', '▶'); start.setAttribute('aria-label', `Assistir: ${item.title}`);
    start.append(element('span', '', 'Toque para assistir')); start.onclick = () => play(card, item);
    const details = element('div', 'details');
    const offer = element('a', 'offer', 'Ver oferta'); offer.href = item.affiliate; offer.target = '_blank'; offer.rel = 'sponsored noopener noreferrer'; offer.append(element('span', '', '↗'));
    const secondary = element('div', 'secondary');
    const product = element('a', '', 'Detalhes do produto'); product.href = item.productPath; product.target = '_blank'; product.rel = 'noopener noreferrer';
    const youtube = element('a', '', 'Abrir no YouTube ↗'); youtube.href = `https://www.youtube.com/watch?v=${item.videoId}`; youtube.target = '_blank'; youtube.rel = 'noopener noreferrer';
    secondary.append(product, youtube);
    details.append(element('span', 'kicker', 'RANKING EM VÍDEO'), element('h2', '', item.title), offer, secondary, element('p', 'disclosure', 'Link de afiliado: podemos receber comissão. Vídeo da época da gravação; confira variante, preço e condições na loja.'));
    card.append(image, element('div', 'shade'), element('span', 'tag', item.category), start, details); feed.append(card);
  }
  feed.scrollTo({top:0, behavior:'instant'}); counter.textContent = `1 / ${shown.length}`;
  observer = new IntersectionObserver(entries => { for (const entry of entries) if (entry.isIntersecting && entry.intersectionRatio > .6) { stopPlayers(); counter.textContent = `${Number(entry.target.dataset.index) + 1} / ${shown.length}`; } }, {root:feed, threshold:.65});
  feed.querySelectorAll('.card').forEach(card => observer.observe(card));
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stopPlayers(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') stopPlayers(); if (event.target !== feed) return; if (['ArrowDown', 'ArrowUp'].includes(event.key)) {event.preventDefault();feed.scrollBy({top:feed.clientHeight * (event.key === 'ArrowDown' ? 1 : -1)});} });
fetch('./dados.json').then(r => {if (!r.ok) throw Error();return r.json();}).then(data => {
  all = data;
  if (!Array.isArray(data) || !data.length) throw new Error('Sem vídeos disponíveis');
  const categories = new Map([['', 'Para você'], ...all.map(p => [p.categoryId, p.category])]);
  const nav = document.querySelector('#categories');
  for (const [id, label] of categories) {
    const button = element('button', '', label); button.setAttribute('aria-pressed', String(!id));
    button.onclick = () => { nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === button))); render(id); };
    nav.append(button);
  }
  render();
}).catch(() => {
  const message = element('div', 'loading');
  message.append(element('p', '', 'Os vídeos estão indisponíveis neste momento. Você pode continuar pelo catálogo.'));
  const link = element('a', '', 'Explorar catálogo e guias →'); link.href = '/?catalogo=1'; link.target = '_top'; message.append(link);
  feed.replaceChildren(message); counter.textContent = '';
});
