(() => {
  'use strict';
  const layouts = {
    'admin-content': [
      ['videos', '🎬', 'Publicar vídeo', ['#video-feed-dashboard']],
      ['produtos', '📦', 'Produtos', ['#formProduto']],
      ['anuncios', '🔗', 'Anúncios', ['#links-afiliados']],
      ['categorias', '🏷️', 'Categorias', ['#formCategoria']],
      ['divulgacao', '📣', 'Divulgação', ['#central-divulgacao']],
      ['audiencia', '📊', 'Audiência', ['.ga4-audience', '.ga4-legacy']],
      ['rotina', '🗓️', 'Rotina', ['.recentes-atalho', '[aria-labelledby="rotina-titulo"]']],
      ['diagnosticos', '🛠️', 'Diagnósticos', ['#appcheck-diagnostico-dashboard', '#leituras-diagnostico-dashboard', '.painel-consumo']]
    ],
    app: [
      ['videos', '🎬', 'Publicar vídeo', ['#video-feed-mobile']],
      ['produtos', '📦', 'Produtos', ['#link', '#preview']],
      ['anuncios', '🔗', 'Anúncios', ['#links-afiliados', '#precos-mobile']],
      ['escolhas', '🏆', 'Escolhas', ['#best-choices-mobile']],
      ['ranking', '🧭', 'Ranking', ['#ranking-mobile']],
      ['seo', '🔎', 'SEO e foco', ['#focus-mobile', '#seo-opportunities-mobile']],
      ['audiencia', '📊', 'Audiência', ['.ga4-audience', '#metricas-mobile']],
      ['diagnosticos', '🛠️', 'Diagnósticos', ['#appcheck-diagnostico-mobile', '#leituras-diagnostico-mobile', '#revisao-pausa-mobile']],
      ['conta', '👤', 'Conta', ['#sair']]
    ]
  };
  function mount(root) {
    if (!root || root.dataset.panelToolsMounted) return;
    const children = [...root.children].filter(node => node instanceof HTMLElement);
    const groups = layouts[root.id].map(([id, icon, label, selectors]) => ({
      id, icon, label, nodes: children.filter(node => selectors.some(selector => node.matches(selector) || node.querySelector(selector)))
    }));
    const assigned = new Set(groups.flatMap(group => group.nodes));
    const extras = children.filter(node => !assigned.has(node));
    if (extras.length) groups.push({id:'mais',icon:'⚙️',label:'Mais',nodes:extras});
    const nav = document.createElement('nav');nav.className = 'panel-tools';nav.setAttribute('aria-label','Ferramentas do painel');
    const buttons = new Map();let currentId = 'videos';
    for (const group of groups) {
      const button = document.createElement('button');button.type = 'button';button.className = 'panel-tool';
      button.innerHTML = `<span aria-hidden="true">${group.icon}</span><strong>${group.label}</strong>`;
      button.setAttribute('aria-pressed','false');button.setAttribute('aria-controls',group.nodes.map((node,index) => {
        if (!node.id) node.id = `panel-tool-${root.id}-${group.id}-${index}`;
        return node.id;
      }).join(' '));
      button.onclick = () => select(group.id);nav.append(button);buttons.set(group.id,button);
      for (const node of group.nodes) node.dataset.panelTool = group.id;
    }
    const select = id => {
      currentId = id;
      for (const group of groups) {
        const active = group.id === id;
        buttons.get(group.id).setAttribute('aria-pressed',String(active));
        for (const node of group.nodes) node.classList.toggle('panel-tool-active',active);
      }
    };
    const selectHash = () => {
      let id;
      try { id = decodeURIComponent(location.hash.slice(1)); } catch { return false; }
      const target = id && document.getElementById(id);
      if (!target || !root.contains(target)) return false;
      const group = groups.find(item => item.nodes.some(node => node === target || node.contains(target)));
      if (!group) return false;select(group.id);
      requestAnimationFrame(() => { if (target.isConnected) target.scrollIntoView({block:'start'}); });
      return true;
    };
    root.prepend(nav);root.classList.add('panel-tools-mode');root.dataset.panelToolsMounted = 'true';
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement) || node === nav || node.parentElement !== root) continue;
        const group = groups.find(item => item.id !== 'mais' && layouts[root.id].find(layout => layout[0] === item.id)?.[3].some(selector => node.matches(selector) || node.querySelector(selector)));
        if (!group || group.nodes.includes(node)) continue;
        group.nodes.push(node);node.dataset.panelTool = group.id;node.classList.toggle('panel-tool-active',group.id === currentId);
        if (!node.id) node.id = `panel-tool-${root.id}-${group.id}-${group.nodes.length - 1}`;
        buttons.get(group.id).setAttribute('aria-controls',group.nodes.map(item => item.id).join(' '));
      }
    }).observe(root,{childList:true});
    if (!selectHash()) select('videos');
    window.addEventListener('hashchange',selectHash);
  }
  const start = () => { mount(document.getElementById('admin-content'));mount(document.getElementById('app')); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
