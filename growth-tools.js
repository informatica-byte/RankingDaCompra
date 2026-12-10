(() => {
  "use strict";

  const SITE = "https://rankingdacompra.com.br";
  const HISTORY_DAYS = 30;
  const STYLE_ID = "ranking-growth-tools-style";
  const CONFIG_DOC = "site";
  const CONFIG_COLLECTION = "configuracoes";
  const CONFIG_CACHE_KEY = "ranking-da-compra-config-publica-v2";
  const CONFIG_CACHE_TTL = 12 * 60 * 60 * 1000;

  const state = {
    history: { products: {} },
    historyRequested: new Set(),
    config: null,
    configPromise: null,
    configCache: { savedAt: 0, published: null, overrides: {} },
    decorated: new WeakSet(),
    videoCatalog: null,
    videoAliasPromises: new Map(),
    youtubeApiPromise: null
  };

  const SEASONAL_THEMES = {
    "ano-novo": { name: "Ano-Novo", icon: "✨", title: "Um novo ano de boas escolhas", message: "Comece o ano economizando em produtos selecionados para renovar sua rotina.", colors: ["#071a2e", "#164e63", "#f6c85f"], particles: ["✨", "✦", "NOVO", "✧", "✨", "✦"] },
    "volta-aulas": { name: "Volta às aulas", icon: "🎒", title: "Volta às aulas com economia", message: "Materiais, tecnologia e itens úteis para estudar melhor sem pesar no orçamento.", colors: ["#123c69", "#1f8a70", "#ffd166"], particles: ["✏️", "📚", "📐", "⭐", "📝", "🎒"] },
    carnaval: { name: "Carnaval", icon: "🎭", title: "Carnaval de ofertas", message: "Uma seleção alegre e colorida para aproveitar preços que entram no ritmo da economia.", colors: ["#6a0572", "#e91e63", "#ffd600"], particles: ["🎊", "✨", "🎭", "🎉", "💜", "💛"] },
    consumidor: { name: "Dia do Consumidor", icon: "🛍️", title: "Semana do Consumidor", message: "Ofertas selecionadas com histórico de preço e transparência para você decidir melhor.", colors: ["#063970", "#0b7fab", "#7de2d1"], particles: ["%", "✓", "🛍️", "★", "%", "✓"] },
    pascoa: { name: "Páscoa", icon: "🐰", title: "Páscoa cheia de boas escolhas", message: "Ofertas especiais para presentear, celebrar e economizar nesta época tão doce.", colors: ["#5b2c6f", "#b565a7", "#f8d7e8"], particles: ["🐰", "🥚", "🌷", "✨", "🍫", "🐣"] },
    maes: { name: "Dia das Mães", icon: "💐", title: "Presentes para quem merece tudo", message: "Uma seleção carinhosa de oportunidades para surpreender sua mãe gastando melhor.", colors: ["#7d2948", "#c94c78", "#ffd6e3"], particles: ["🌷", "💗", "💐", "✨", "🌸", "♥"] },
    namorados: { name: "Dia dos Namorados", icon: "💝", title: "Ofertas para celebrar o amor", message: "Presentes especiais para todos os estilos, escolhidos para encantar sem complicação.", colors: ["#6e1235", "#d6295d", "#ffcad8"], particles: ["♥", "💝", "✨", "💕", "🌹", "♥"] },
    "festa-junina": { name: "Festa Junina", icon: "🌽", title: "Arraiá de ofertas boas demais", message: "Prepare a festa e aproveite uma seleção arretada de preços e oportunidades.", colors: ["#7a3218", "#d2691e", "#ffd166"], particles: ["🌽", "🔥", "🎏", "⭐", "🤠", "🌻"] },
    pais: { name: "Dia dos Pais", icon: "💙", title: "Boas escolhas para um pai incrível", message: "Tecnologia, ferramentas e presentes selecionados para acertar na homenagem.", colors: ["#0c2d48", "#145da0", "#b1d4e0"], particles: ["💙", "⭐", "🎁", "✨", "🏆", "💙"] },
    criancas: { name: "Dia das Crianças", icon: "🧸", title: "Diversão para todas as idades", message: "Brinquedos, jogos e presentes escolhidos para tornar o Dia das Crianças inesquecível.", colors: ["#5b2a86", "#f05d5e", "#ffd166"], particles: ["🎈", "🧸", "⭐", "🎮", "🎨", "🚀"] },
    "black-friday": { name: "Black Friday", icon: "⚡", title: "Black Friday sem preço maquiado", message: "Compare o histórico e encontre as oportunidades que realmente merecem sua atenção.", colors: ["#050505", "#262626", "#f7c948"], particles: ["⚡", "%", "BLACK", "★", "%", "⚡"] },
    natal: { name: "Natal", icon: "🎄", title: "Natal de presentes e boas escolhas", message: "Encontre oportunidades para presentear toda a família com carinho e economia.", colors: ["#064e3b", "#a4161a", "#f6c85f"], particles: ["❄", "🎄", "✦", "🎁", "❄", "⭐"] }
  };

  const RANKI_THEME_IMAGES = Object.fromEntries(
    Object.keys(SEASONAL_THEMES).map(id => [id, `/assets/ranki/${id}.png`])
  );
  const GIFT_GUIDES = {
    criancas: ["dia-das-criancas", "Presentes para o Dia das Crianças: ideias para brincar e aprender"],
    natal: ["natal", "Presentes de Natal: ideias para diferentes pessoas e bolsos"],
    maes: ["dia-das-maes", "Presentes para o Dia das Mães: opções úteis e especiais"],
    pais: ["dia-dos-pais", "Presentes para o Dia dos Pais: escolhas para cada estilo"],
    namorados: ["dia-dos-namorados", "Presentes para o Dia dos Namorados: ideias para surpreender"],
    pascoa: ["pascoa", "Ideias para a Páscoa: presentes e itens para celebrar"],
    "volta-aulas": ["volta-as-aulas", "Volta às aulas: tecnologia e itens úteis para estudar"],
    consumidor: ["dia-do-consumidor", "Dia do Consumidor: produtos para comparar antes de comprar"],
    "festa-junina": ["festa-junina", "Festa Junina: itens para preparar e aproveitar a comemoração"],
    carnaval: ["carnaval", "Carnaval: itens úteis para curtir com conforto"],
    "black-friday": ["black-friday", "Black Friday: como escolher produtos sem cair em preço ilusório"],
    "ano-novo": ["ano-novo", "Ano-Novo: produtos úteis para começar novos planos"]
  };
  let rankiPreviousFocus = null;

  const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
  const dateBr = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });

  function todayKey() {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(new Date());
  }

  const METRICS_FIREBASE_CONFIG = {
    apiKey: "AIzaSyChRBmFfokCPPec7oTdC1u9obQg6M83Epk",
    authDomain: "rankingdacompra.firebaseapp.com",
    projectId: "rankingdacompra",
    storageBucket: "rankingdacompra.firebasestorage.app",
    messagingSenderId: "300637600463",
    appId: "1:300637600463:web:671c78dc47d5f8b39f15ba"
  };
  const APP_CHECK_SITE_KEY = "6LeNOlUtAAAAAOHg_j1l5d7AkzLGnxNF6LszSoOp";
  const METRICS_VIEW_INTERVAL_MS = 30 * 60 * 1000;
  let metricsDbPromise = null;

  function loadMetricsScript(src, ready) {
    if (ready()) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const absolute = new URL(src, location.href).href;
      const existing = [...document.scripts].find(script => script.src === absolute);
      const script = existing || document.createElement("script");
      const done = () => ready() ? resolve() : reject(new Error("Biblioteca de métricas indisponível."));
      script.addEventListener("load", done, { once: true });
      script.addEventListener("error", () => reject(new Error("Falha ao carregar métricas.")), { once: true });
      if (!existing) {
        script.src = src;
        script.async = true;
        document.head.appendChild(script);
      } else if (ready()) {
        resolve();
      }
    });
  }

  async function metricsDb() {
    if (metricsDbPromise) return metricsDbPromise;
    metricsDbPromise = (async () => {
      await loadMetricsScript(
        "https://www.gstatic.com/firebasejs/12.19.0/firebase-app-compat.js",
        () => Boolean(window.firebase)
      );
      try {
        await loadMetricsScript(
          "https://www.gstatic.com/firebasejs/12.19.0/firebase-app-check-compat.js",
          () => Boolean(window.firebase?.appCheck)
        );
      } catch (error) {
        console.warn("App Check em monitoramento indisponível; métricas serão mantidas.", error);
      }
      await loadMetricsScript(
        "https://www.gstatic.com/firebasejs/12.19.0/firebase-firestore-compat.js",
        () => Boolean(window.firebase?.firestore)
      );
      if (!window.firebase.apps.length) window.firebase.initializeApp(METRICS_FIREBASE_CONFIG);
      if (!window.rankingAppCheckReady && firebase.appCheck?.ReCaptchaEnterpriseProvider) {
        try {
          firebase.appCheck().activate(new firebase.appCheck.ReCaptchaEnterpriseProvider(APP_CHECK_SITE_KEY), true);
          window.rankingAppCheckReady = true;
        } catch (error) {
          console.warn("App Check em monitoramento indisponível; métricas serão mantidas.", error);
        }
      }
      return window.firebase.firestore();
    })().catch(error => {
      metricsDbPromise = null;
      throw error;
    });
    return metricsDbPromise;
  }

  function funnelProduct(link) {
    const categoryFact = [...document.querySelectorAll(".fact")].find(item =>
      /^categoria$/i.test(item.querySelector("span")?.textContent?.trim() || "")
    );
    const title = document.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim() || "Produto";
    const category = categoryFact?.textContent?.replace(/categoria/i, "").replace(/\s+/g, " ").trim() || "";
    return {
      id: String(link?.dataset?.productId || productIdFromUrl(location.href)).slice(0, 100),
      title: String(link?.dataset?.productTitle || title).slice(0, 180),
      category: String(link?.dataset?.productCategory || category).slice(0, 100)
    };
  }

  function funnelSource() {
    const params = new URLSearchParams(location.search);
    const tagged = params.get("utm_source");
    if (tagged) return String(tagged).slice(0, 40);
    try {
      if (!document.referrer) return "direto";
      const host = new URL(document.referrer).hostname.replace(/^www\./, "");
      return host === location.hostname.replace(/^www\./, "") ? "site" : host.slice(0, 40);
    } catch {
      return "direto";
    }
  }

  async function recordFunnelMetric(type, link, channel = "") {
    // Métricas opcionais: não inicializar o banco nem enviar eventos sem escolha positiva.
    if (!window.RDCPrivacy?.analyticsAllowed()) return false;
    const product = funnelProduct(link);
    if (!product.id) return;
    const params = new URLSearchParams(location.search);
    const database = await metricsDb();
    await database.collection("visitas").add({
      tipo: String(type).slice(0, 40),
      produtoId: product.id,
      titulo: product.title,
      categoria: product.category,
      canal: String(channel || funnelSource()).slice(0, 40),
      campanha: String((link.id === "affiliate-offer-shopee" ? "shopee:" : "") + (params.get("utm_campaign") || "site")).slice(0, 80),
      dia: todayKey(),
      origem: location.pathname.slice(0, 80),
      criadoEm: window.firebase.firestore.FieldValue.serverTimestamp()
    });
    return true;
  }

  function recordAffiliateAnalytics(offer) {
    if (!offer || !window.RDCPrivacy?.analyticsAllowed() || typeof window.gtag !== 'function') return;
    // An outbound click is not a purchase. Never send the affiliate URL or query string.
    const product = funnelProduct(offer);
    if (!product.id) return;
    try { window.gtag('event', 'affiliate_click', {
      product_id:product.id,
      product_name:String(product.title || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0,100),
      marketplace:offer.id === 'affiliate-offer-shopee' ? 'shopee' : 'mercado_livre',
      placement:offer.dataset?.productPlacement === 'feed' ? 'feed' : offer.id === 'mobile-affiliate-offer' ? 'mobile' : 'detail'
    }); } catch {} // Navigation and the existing counter must survive a blocked analytics script.
  }

  function recordAnalysisAnalytics(product) {
    if (!product || !/^[A-Za-z0-9_-]{1,100}$/.test(product.id || '') || !window.RDCPrivacy?.analyticsAllowed() || typeof window.gtag !== 'function') return false;
    try { window.gtag('event', 'analysis_view', {product_id:product.id, product_name:String(product.title || '').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim().slice(0,100)});return true; } catch { return false; }
  }

  function setupFunnelTracking() {
    if (document.documentElement.dataset.funnelTrackingReady) return;
    document.documentElement.dataset.funnelTrackingReady = "true";
    window.RankingProductMetrics = {
      async recordOffer(product) {
        if (!window.RDCPrivacy?.analyticsAllowed() || !/^[A-Za-z0-9_-]{1,100}$/.test(product?.id || '')) return false;
        const offer = {id:product.marketplace === 'shopee' ? 'affiliate-offer-shopee' : 'affiliate-offer', dataset:{productId:product.id, productTitle:String(product.title || '').slice(0,180), productCategory:String(product.category || '').slice(0,100), productPlacement:'feed'}};
        recordAffiliateAnalytics(offer);
        return recordFunnelMetric('clique_oferta',offer,'video_feed');
      },
      recordShare(channel) {
        const offer = document.getElementById("affiliate-offer");
        if (!offer) return Promise.resolve();
        return recordFunnelMetric("compartilhamento", offer, channel).catch(error =>
          console.warn("Não foi possível registrar o compartilhamento.", error));
      }
    };
    document.addEventListener("click", event => {
      const offer = event.target.closest?.("#affiliate-offer, #mobile-affiliate-offer, #affiliate-offer-shopee");
      recordAffiliateAnalytics(offer || event.target.closest?.('#offer-link'));
      if (!offer) return;
      void recordFunnelMetric("clique_oferta", offer).catch(error =>
        console.warn("Não foi possível registrar o clique comercial.", error)
      );
    });
    const offer = document.getElementById("affiliate-offer");
    if (!offer) return;
    const product = funnelProduct(offer);
    let analysisSent=false;
    if(/^\/produto\/[A-Za-z0-9_-]+\.html$/.test(window.location?.pathname||''))window.RDCPrivacy?.whenAnalyticsAllowed(()=>{if(!analysisSent)analysisSent=recordAnalysisAnalytics(product);});
    const storageKey = "ranking-funnel-view:" + product.id;
    let lastView = 0;
    try { lastView = Number(localStorage.getItem(storageKey) || 0); } catch {}
    if (Date.now() - lastView < METRICS_VIEW_INTERVAL_MS) return;
    const register = () => void recordFunnelMetric("clique_secao", offer, "view:" + funnelSource())
      .then(recorded => { if (recorded) try { localStorage.setItem(storageKey, String(Date.now())); } catch {} })
      .catch(error => console.warn("Não foi possível registrar a visualização comercial.", error));
    window.RDCPrivacy?.whenAnalyticsAllowed(() => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(register, { timeout: 2500 });
      else setTimeout(register, 1200);
    });
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>'"]/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;"
    })[char]);
  }

  function numberPrice(value) {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    const raw = String(value ?? "").trim().replace(/[^\d,.-]/g, "");
    if (!raw) return 0;
    const normalized = raw.includes(",")
      ? raw.replace(/\./g, "").replace(",", ".")
      : raw;
    const parsed = Number(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  function productIdFromUrl(value) {
    try {
      const filename = decodeURIComponent(new URL(value, location.href).pathname.split("/").pop() || "");
      return filename.replace(/-\d{8}-\d+\.html$/i, "").replace(/\.html$/i, "");
    } catch {
      return "";
    }
  }

  async function protectAffiliateProductPrice() {
    if(window.RDCInformational?.enabled)return;
    if (!/^\/produto\/[^/]+\.html$/i.test(location.pathname)) return;
    const offer = document.getElementById("affiliate-offer");
    const price = document.querySelector(".offer > strong");
    if (!offer || !price) return;
    const id = productIdFromUrl(location.href);
    let status = null;
    try {
      const response = await fetch("/mercadolivre-status.json", { cache: "no-store" });
      if (response.ok) status = (await response.json())?.products?.[id] || null;
    } catch (error) {
      console.warn("Conferência de preço indisponível; link de indicação preservado.", error);
    }
    const apiCheckedAt = Date.parse(status?.checkedAt || "");
    const apiRecent = Number.isFinite(apiCheckedAt) && Date.now() - apiCheckedAt >= 0
      && Date.now() - apiCheckedAt <= 24 * 60 * 60 * 1000;
    const apiConfirmed = apiRecent && status?.managed === true && status?.status === "active"
      && status?.visible !== false && !status?.lastError
      && status?.available === true && Number(status?.price) > 0;
    const manualPrice = Number(document.querySelector('meta[name="rdc-manual-price"]')?.content);
    const manualCheckedAt = Date.parse(document.querySelector('meta[name="rdc-manual-checked-at"]')?.content || "");
    const manualRecent = Number.isFinite(manualCheckedAt) && Date.now() - manualCheckedAt >= 0
      && Date.now() - manualCheckedAt <= 24 * 60 * 60 * 1000;
    const manualConfirmed = manualRecent && manualPrice > 0;
    const useManual = manualConfirmed && (!apiConfirmed || manualCheckedAt >= apiCheckedAt);
    const confirmed = apiConfirmed || manualConfirmed;
    const confirmedPrice = useManual ? manualPrice : Number(status?.price);
    const confirmedAt = useManual ? manualCheckedAt : apiCheckedAt;
    const previous = document.querySelector(".offer .previous");
    if (previous && !confirmed) previous.hidden = true;
    if (confirmed) {
      price.textContent = `Preço conferido em ${dateBr.format(confirmedAt)}: ${brl.format(confirmedPrice)}`;
    } else if (Number.isFinite(manualCheckedAt) && manualPrice > 0
      && (!Number.isFinite(apiCheckedAt) || manualCheckedAt >= apiCheckedAt)) {
      price.textContent = `Último preço registrado em ${dateBr.format(manualCheckedAt)}: ${brl.format(manualPrice)}`;
    } else if (Number.isFinite(apiCheckedAt) && Number(status?.price) > 0) {
      price.textContent = `Último preço registrado em ${dateBr.format(apiCheckedAt)}: ${brl.format(Number(status.price))}`;
    } else {
      price.textContent = "Preço a confirmar no vendedor";
    }
    offer.textContent = "Conferir preço atual no Mercado Livre";
    const mobileOffer = document.getElementById("mobile-affiliate-offer");
    if (mobileOffer) mobileOffer.textContent = "Conferir preço no Mercado Livre";
    const shopeeOffer = document.getElementById("affiliate-offer-shopee");
    if (shopeeOffer) shopeeOffer.textContent = "Conferir preço atual na Shopee";
    if (confirmed) return;
    const title = document.querySelector("article h1")?.textContent?.trim();
    const summary = document.querySelector("article .summary")?.textContent?.trim();
    if (title) {
      document.title = `${title} | Ranking da Compra`;
      for (const selector of ['meta[property="og:title"]', 'meta[name="twitter:title"]']) {
        const meta = document.querySelector(selector);
        if (meta) meta.content = document.title;
      }
    }
    if (summary) {
      for (const selector of ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]']) {
        const meta = document.querySelector(selector);
        if (meta) meta.content = summary.slice(0, 155);
      }
    }
    for (const script of document.querySelectorAll('script[type="application/ld+json"]')) {
      try {
        const data = JSON.parse(script.textContent);
        const products = Array.isArray(data?.["@graph"]) ? data["@graph"] : [data];
        for (const product of products) if (product?.["@type"] === "Product") delete product.offers;
        script.textContent = JSON.stringify(data).replace(/</g, "\\u003c");
      } catch {}
    }
  }

  function repairPortugueseText(value) {
    return String(value || "")
      .replace(/Informa\uFFFD+es/gi, "Informações")
      .replace(/Caracter\uFFFDsticas/gi, "Características")
      .replace(/Condi\uFFFD+o/gi, "Condição")
      .replace(/extra\uFFFDdas/gi, "extraídas")
      .replace(/p\uFFFDblicos/gi, "públicos")
      .replace(/an\uFFFDncio/gi, "anúncio")
      .replace(/pre\uFFFDo/gi, "preço")
      .replace(/varia\uFFFD+es/gi, "variações")
      .replace(/n\uFFFDo/gi, "não")
      .replace(/\uFFFD+/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function normalizedWords(value) {
    return repairPortugueseText(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(word => word.length > 2);
  }

  function repairVisibleEditorial() {
    document.querySelectorAll(".summary,.panel li").forEach(element => {
      const repaired = repairPortugueseText(element.textContent);
      if (repaired && repaired !== element.textContent.trim()) element.textContent = repaired;
    });
    const titleWords = new Set(normalizedWords(document.querySelector(".top h1,.detail h1")?.textContent));
    document.querySelectorAll(".panels .panel,.detail-sections .panel").forEach(panel => {
      const items = [...panel.querySelectorAll("li")];
      items.forEach(item => {
        const text = repairPortugueseText(item.textContent);
        const words = normalizedWords(text);
        const overlap = words.length ? words.filter(word => titleWords.has(word)).length / words.length : 1;
        const generic = /informa[cç][oõ]es? (?:extra[ií]das?|obtidas?)|dados p[uú]blicos|recursos descritos|produto identificado/i.test(text);
        if (text.length < 18 || words.length < 3 || generic || overlap >= 0.8) item.remove();
      });
      const list = panel.querySelector("ul");
      if (list && !list.querySelector("li")) {
        const fallback = document.createElement("li");
        fallback.textContent = panel.classList.contains("positive")
          ? "A ficha cadastrada ainda não traz pontos positivos específicos suficientes."
          : "Confirme compatibilidade, garantia, frete e vendedor antes da compra.";
        list.appendChild(fallback);
      }
    });
    const rating = document.querySelector(".rating");
    if (rating && /Nota editorial:/i.test(rating.textContent) && !rating.querySelector("a")) {
      rating.firstChild.textContent = rating.firstChild.textContent.replace(/Nota editorial:/i, "Custo-benefício editorial:");
      rating.append(" · ");
      const method = document.createElement("a");
      method.href = `${SITE}/como-avaliamos.html`;
      method.textContent = "entenda a avaliação";
      rating.appendChild(method);
    }
  }

  function dateAtNoon(year, month, day) {
    return new Date(year, month, day, 12, 0, 0, 0);
  }

  function easterDate(year) {
    const a = year % 19, b = Math.floor(year / 100), c = year % 100;
    const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
    const day = (h + l - 7 * m + 114) % 31 + 1;
    return dateAtNoon(year, month, day);
  }

  function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  }

  function nthWeekday(year, month, weekday, occurrence) {
    const first = dateAtNoon(year, month, 1);
    const offset = (weekday - first.getDay() + 7) % 7;
    return dateAtNoon(year, month, 1 + offset + (occurrence - 1) * 7);
  }

  function betweenDates(date, start, end) {
    const time = date.getTime();
    return time >= start.getTime() && time <= end.getTime();
  }

  function automaticThemeId(now = new Date()) {
    const year = now.getFullYear(), month = now.getMonth(), day = now.getDate();
    if ((month === 11 && day >= 27) || (month === 0 && day <= 6)) return "ano-novo";
    if ((month === 0 && day >= 15) || (month === 1 && day <= 15)) return "volta-aulas";
    const easter = easterDate(year);
    if (betweenDates(now, addDays(easter, -55), addDays(easter, -46))) return "carnaval";
    if (month === 2 && day >= 8 && day <= 15) return "consumidor";
    if (betweenDates(now, addDays(easter, -14), easter)) return "pascoa";
    const mothersDay = nthWeekday(year, 4, 0, 2);
    if (betweenDates(now, addDays(mothersDay, -14), mothersDay)) return "maes";
    if (month === 5 && day <= 12) return "namorados";
    if (month === 5 && day >= 13) return "festa-junina";
    const fathersDay = nthWeekday(year, 7, 0, 2);
    if (betweenDates(now, addDays(fathersDay, -14), fathersDay)) return "pais";
    if (month === 9 && day <= 12) return "criancas";
    const blackFriday = nthWeekday(year, 10, 5, 4);
    if (betweenDates(now, dateAtNoon(year, 10, 15), addDays(blackFriday, 3))) return "black-friday";
    if (month === 11 && day <= 26) return "natal";
    return "";
  }

  function configuredThemeId(config, now = new Date()) {
    const preview = new URLSearchParams(location.search).get("tema-preview");
    if (SEASONAL_THEMES[preview]) return preview;
    const mode = String(config?.seasonalThemeMode || "off");
    if (mode === "auto") return automaticThemeId(now);
    if (mode !== "manual") return "";
    const id = String(config?.seasonalThemeId || "");
    if (!SEASONAL_THEMES[id]) return "";
    const today = todayKey();
    const start = String(config?.seasonalThemeStart || "");
    const end = String(config?.seasonalThemeEnd || "");
    if ((start && today < start) || (end && today > end)) return "";
    return id;
  }

  function renderSeasonalTheme(config) {
    // A visual theme is compatible with informational mode. Keep price/ranking
    // features disabled elsewhere; use only the already published site config.
    document.querySelector("[data-seasonal-banner]")?.remove();
    document.body.removeAttribute("data-seasonal-theme");
    for (const property of ["--seasonal-a", "--seasonal-b", "--seasonal-accent"]) document.body.style.removeProperty(property);
    const id = configuredThemeId(config);
    const theme = SEASONAL_THEMES[id];
    updateMascotTheme(theme ? id : "");
    if (!theme || /dashboard\.html|painel-celular\.html/i.test(location.pathname)) return;
    document.body.dataset.seasonalTheme = id;
    document.body.style.setProperty("--seasonal-a", theme.colors[0]);
    document.body.style.setProperty("--seasonal-b", theme.colors[1]);
    document.body.style.setProperty("--seasonal-accent", theme.colors[2]);
    const banner = document.createElement("section");
    banner.className = "seasonal-banner";
    banner.dataset.seasonalBanner = id;
    banner.style.setProperty("--season-a", theme.colors[0]);
    banner.style.setProperty("--season-b", theme.colors[1]);
    banner.style.setProperty("--season-accent", theme.colors[2]);
    const informative = Boolean(window.RDCInformational?.enabled);
    const title = informative ? `${theme.name}: escolhas bem informadas` : theme.title;
    const message = informative ? 'Compare características, vantagens e limitações. Consulte as condições atuais na loja parceira.' : theme.message;
    banner.innerHTML = `<div class="seasonal-banner-inner"><div class="seasonal-icon" aria-hidden="true">${escapeHtml(theme.icon)}</div><div class="seasonal-copy"><small>${escapeHtml(theme.name)} no Ranking da Compra</small><h2>${escapeHtml(title)}</h2><p>${escapeHtml(message)}</p></div><a class="seasonal-cta" href="/presentes/">Ver guia da temporada</a></div>${theme.particles.map((particle) => `<span class="seasonal-particle" aria-hidden="true">${escapeHtml(particle)}</span>`).join("")}`;
    // Keep the buyer's content and H1 ahead of seasonal promotion.
    const footer = document.querySelector("footer");
    if (footer) footer.insertAdjacentElement("beforebegin", banner);
    else document.body.appendChild(banner);
  }

  function updateMascotTheme(id = "") {
    const image = document.querySelector("[data-ranki-image]");
    if (!image) return;
    const theme = SEASONAL_THEMES[id];
    const mobileBlackFriday = id === "black-friday" && /^\/(?:index\.html)?$/.test(location.pathname)
      && window.matchMedia?.("(max-width: 700px)").matches;
    const source = mobileBlackFriday ? "/assets/ranki/black-friday-mobile.webp" : (RANKI_THEME_IMAGES[id] || "/ranki.png");
    if (image.getAttribute("src") !== source) image.src = source;
    image.width = theme ? 362 : 512;
    image.height = theme ? 362 : 768;
    image.alt = theme
      ? `Ranki com roupa de ${theme.name}, assistente de ofertas do Ranking da Compra`
      : "Ranki, a raposa assistente de ofertas do Ranking da Compra";
    image.closest("[data-ranki-mascot]")?.toggleAttribute("data-ranki-themed", Boolean(theme));
  }

  function renderMascot() {
    const hero = document.querySelector(".hero");
    const wrap = hero?.querySelector(".wrap");
    if (!wrap || wrap.querySelector("[data-ranki-mascot]") || /dashboard\.html|painel-celular\.html/i.test(location.pathname)) return;
    const mascot = document.createElement("div");
    mascot.className = "ranki-hero";
    mascot.dataset.rankiMascot = "hero";
    mascot.innerHTML = `<button class="ranki-trigger" type="button" aria-expanded="false" aria-controls="ranki-help" aria-label="Abrir o Ranki Ajuda"><img width="512" height="768" decoding="async" alt="Ranki, a raposa assistente de ofertas do Ranking da Compra" data-ranki-image><span class="ranki-caption"><strong>Ranki</strong><span>posso ajudar?</span></span></button>`;
    wrap.appendChild(mascot);
    updateMascotTheme(document.body.dataset.seasonalTheme || "");
    ensureRankiHelp();
  }

  function trackRanki(action) {
    try { window.gtag?.("event", "ranki_help", { action }); } catch {}
    try {
      window.registrarMetricaComercial?.("ranki_ajuda", { id: action, titulo: "Ranki Ajuda" }, "site");
    } catch {}
  }

  function rankiNormalize(value) {
    return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
  }

  function rankiAnswer(message, links = []) {
    const target = document.querySelector("[data-ranki-answer]");
    if (!target) return;
    target.replaceChildren();
    const paragraph = document.createElement("p");
    paragraph.textContent = message;
    target.appendChild(paragraph);
    if (links.length) {
      const list = document.createElement("div");
      list.className = "ranki-results";
      links.forEach(item => {
        const link = document.createElement("a");
        link.href = item.href;
        link.textContent = item.label;
        link.addEventListener("click", () => trackRanki("resultado_produto"));
        list.appendChild(link);
      });
      target.appendChild(list);
    }
  }

  function visibleProductMatches(term) {
    const normalized = rankiNormalize(term);
    if (!normalized) return [];
    const terms = normalized.split(/\s+/).filter(word => word.length > 1);
    const matches = new Map();
    document.querySelectorAll("article,.deal-card,.product-card-wrap").forEach(card => {
      const title = card.querySelector("h3,h2")?.textContent?.trim();
      const link = card.querySelector('a[href*="/produto/"],a[href*="produto/"]');
      const normalizedTitle = rankiNormalize(title);
      if (!title || !link || !terms.every(word => normalizedTitle.includes(word))) return;
      const href = new URL(link.getAttribute("href"), location.href).href;
      if (!matches.has(href)) matches.set(href, { href, label: title });
    });
    return [...matches.values()].slice(0, 3);
  }

  function focusSiteSearch(query = "") {
    const input = document.getElementById("search-input");
    if (!input) {
      location.href = `/?busca=${encodeURIComponent(query)}`;
      return;
    }
    document.getElementById("search-toggle")?.click();
    if (query) input.value = query;
    input.scrollIntoView({ behavior: "smooth", block: "center" });
    input.focus({ preventScroll: true });
  }

  function handleRankiQuestion(rawQuestion) {
    const question = String(rawQuestion || "").trim();
    const normalized = rankiNormalize(question);
    if (!normalized) {
      rankiAnswer("Escreva o produto ou a dúvida que você quer consultar.");
      return;
    }
    trackRanki("pergunta");
    if (/oferta|promocao|desconto/.test(normalized)) {
      rankiAnswer("As ofertas exibidas são selecionadas e o preço final deve ser confirmado no Mercado Livre. Vou levar você às promoções de hoje.");
      document.getElementById("promocoes")?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    if (/historico|menor preco|preco antigo|comprovad/.test(normalized)) {
      rankiAnswer("O histórico usa registros recentes do próprio site para comparar o valor atual. Ele ajuda a identificar uma boa oportunidade, mas o preço final, o frete e o estoque devem ser confirmados no Mercado Livre.");
      document.querySelector("[data-offer-proof]")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (/como aval|nota|criterio|avaliacao/.test(normalized)) {
      rankiAnswer("Nossas análises consideram ficha técnica, utilidade, pontos positivos, limitações e custo-benefício. Você pode consultar a metodologia completa.", [{ href: "/como-avaliamos.html", label: "Ver como avaliamos" }]);
      return;
    }
    if (/afiliad|comissao|custo extra/.test(normalized)) {
      rankiAnswer("Alguns links são de afiliados. O Ranking da Compra pode receber uma comissão, sem custo adicional para você. Isso não altera o preço nem compra nossa opinião.", [{ href: "/politica-afiliados.html", label: "Ler política de afiliados" }]);
      return;
    }
    if (/segur|golpe|confiavel|comprar/.test(normalized)) {
      rankiAnswer("A compra e o pagamento são concluídos no Mercado Livre. Antes de pagar, confirme vendedor, reputação, frete, prazo, garantia e se o endereço continua no domínio oficial mercadolivre.com.br.");
      return;
    }
    if (/whatsapp|canal|clube/.test(normalized)) {
      const club = document.querySelector('[data-whatsapp-club="section"] a,[data-whatsapp-club="floating"]');
      rankiAnswer(club ? "O Clube de Ofertas envia as promoções mais fortes e ofertas relâmpago verificadas." : "O convite do Clube de Ofertas está temporariamente indisponível.", club ? [{ href: club.href, label: "Entrar no Clube de Ofertas" }] : []);
      return;
    }
    const matches = visibleProductMatches(question);
    if (matches.length) {
      rankiAnswer(`Encontrei ${matches.length} resultado${matches.length > 1 ? "s" : ""} visível${matches.length > 1 ? "is" : ""} para “${question}”.`, matches);
      return;
    }
    focusSiteSearch(question);
    rankiAnswer(`Coloquei “${question}” na busca do site. Confira os resultados e tente também a marca ou o modelo do produto.`);
  }

  function closeRankiHelp(restoreFocus = true) {
    const help = document.getElementById("ranki-help");
    if (!help || help.hidden) return;
    help.hidden = true;
    document.body.classList.remove("ranki-help-open");
    document.querySelector(".ranki-trigger")?.setAttribute("aria-expanded", "false");
    if (restoreFocus === true) rankiPreviousFocus?.focus?.();
  }

  function openRankiHelp() {
    const help = ensureRankiHelp();
    if (!help) return;
    rankiPreviousFocus = document.activeElement;
    help.hidden = false;
    document.body.classList.add("ranki-help-open");
    document.querySelector(".ranki-trigger")?.setAttribute("aria-expanded", "true");
    help.querySelector("[data-ranki-close]")?.focus();
    trackRanki("abrir");
  }

  function handleRankiAction(action) {
    trackRanki(action);
    if (action === "ofertas") {
      const target = document.getElementById("promocoes");
      closeRankiHelp(false);
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      else location.href = "/#promocoes";
      rankiAnswer("Aqui estão as promoções selecionadas para hoje. Confirme preço, frete e estoque antes de comprar.");
    } else if (action === "procurar") {
      rankiAnswer("Digite a marca, o modelo ou o tipo de produto na busca do site.");
      closeRankiHelp(false);
      focusSiteSearch();
    } else if (action === "avaliamos") {
      location.href = "/como-avaliamos.html";
    } else if (action === "historico") {
      const proof = document.querySelector("[data-offer-proof]");
      if (proof) proof.scrollIntoView({ behavior: "smooth", block: "center" });
      rankiAnswer("O histórico compara registros recentes e destaca quando o valor está perto do menor preço observado. O valor final deve ser confirmado no Mercado Livre.");
    } else if (action === "whatsapp") {
      const club = document.querySelector('[data-whatsapp-club="section"] a,[data-whatsapp-club="floating"]');
      if (club?.href) window.open(club.href, "_blank", "noopener,noreferrer");
      else rankiAnswer("O convite do Clube de Ofertas está temporariamente indisponível.");
    }
  }

  function ensureRankiHelp() {
    let help = document.getElementById("ranki-help");
    const trigger = document.querySelector(".ranki-trigger");
    if (trigger && !trigger.dataset.rankiReady) {
      trigger.dataset.rankiReady = "true";
      trigger.addEventListener("click", () => help?.hidden ? openRankiHelp() : closeRankiHelp());
    }
    if (help || /dashboard\.html|painel-celular\.html/i.test(location.pathname)) return help;
    help = document.createElement("aside");
    help.id = "ranki-help";
    help.className = "ranki-help";
    help.hidden = true;
    help.setAttribute("role", "dialog");
    help.setAttribute("aria-modal", "false");
    help.setAttribute("aria-labelledby", "ranki-help-title");
    help.innerHTML = `<div class="ranki-help-head"><div><span>🦊 RANKI AJUDA</span><h2 id="ranki-help-title">Como posso ajudar?</h2></div><button type="button" data-ranki-close aria-label="Fechar o Ranki Ajuda">×</button></div><div class="ranki-answer" data-ranki-answer aria-live="polite"><p>Olá! Eu sou o Ranki. Posso ajudar você a encontrar ofertas e entender como verificamos os preços.</p></div><div class="ranki-actions"><button type="button" data-ranki-action="ofertas">🔥 Ofertas de hoje</button><button type="button" data-ranki-action="procurar">🔎 Procurar produto</button><button type="button" data-ranki-action="avaliamos">✓ Como avaliamos?</button><button type="button" data-ranki-action="historico">📉 Histórico de preço</button><button type="button" data-ranki-action="whatsapp">💚 WhatsApp</button></div><form class="ranki-question"><label for="ranki-question-input">Pergunte ao Ranki</label><div><input id="ranki-question-input" type="search" maxlength="90" autocomplete="off" placeholder="Ex.: notebook, preço ou segurança"><button type="submit">Enviar</button></div></form><p class="ranki-disclaimer">Respostas baseadas nas informações públicas e verificadas do Ranking da Compra. Preço, frete e estoque podem mudar.</p>`;
    document.body.appendChild(help);
    help.querySelector("[data-ranki-close]").addEventListener("click", closeRankiHelp);
    help.querySelectorAll("[data-ranki-action]").forEach(button => button.addEventListener("click", () => handleRankiAction(button.dataset.rankiAction)));
    help.querySelector("form").addEventListener("submit", event => {
      event.preventDefault();
      handleRankiQuestion(help.querySelector("#ranki-question-input").value);
    });
    help.querySelector("#ranki-question-input").addEventListener("keydown", event => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      handleRankiQuestion(event.currentTarget.value);
    });
    document.addEventListener("keydown", event => { if (event.key === "Escape") closeRankiHelp(); });
    if (trigger && !trigger.dataset.rankiReady) {
      trigger.dataset.rankiReady = "true";
      trigger.addEventListener("click", () => help.hidden ? openRankiHelp() : closeRankiHelp());
    }
    return help;
  }

  function themeOptions() {
    return Object.entries(SEASONAL_THEMES).map(([id, theme]) => `<option value="${escapeHtml(id)}">${escapeHtml(theme.icon)} ${escapeHtml(theme.name)}</option>`).join("");
  }

  function renderThemePreview(container, id) {
    const preview = container.querySelector("#seasonal-preview");
    const theme = SEASONAL_THEMES[id] || SEASONAL_THEMES.natal;
    preview.style.setProperty("--season-a", theme.colors[0]);
    preview.style.setProperty("--season-b", theme.colors[1]);
    preview.style.setProperty("--season-accent", theme.colors[2]);
    preview.innerHTML = `<img src="${escapeHtml(RANKI_THEME_IMAGES[id])}" width="362" height="362" alt="Prévia da roupa do Ranki para ${escapeHtml(theme.name)}"><div><strong>${escapeHtml(theme.icon)} ${escapeHtml(theme.name)} — escolhas bem informadas</strong><span>Compare características, vantagens e limitações antes de escolher.</span></div>`;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      .offer-proof{margin:10px 0 3px;padding:10px 11px;border:1px solid #8fd0a9;background:#eefaf3;color:#164e35;border-radius:10px;font-size:.76rem;line-height:1.38}
      .offer-proof strong{display:block;color:#087a3d;font-size:.82rem;margin-bottom:2px}
      .offer-proof small{display:block;color:#557065;font-size:.69rem;margin-top:3px}
      .deal-card .offer-proof{grid-column:1/-1;min-width:0}
      .offer-proof summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;min-height:36px}
      .offer-proof summary::-webkit-details-marker{display:none}
      .offer-proof summary strong{margin:0;font-size:.76rem}
      .offer-proof summary span{font-size:.69rem;white-space:nowrap;text-decoration:underline}
      .offer-proof summary:focus-visible{outline:2px solid #116149;outline-offset:4px;border-radius:3px}
      .offer-proof[open] summary{margin-bottom:7px}
      .offer-proof.is-learning{border-color:#dfcb7b;background:#fff9df;color:#6f5a0a}
      .offer-proof.is-learning strong{color:#725900}
      .offer-proof.is-near{border-color:#9dbdd8;background:#f2f8fd;color:#294f70}
      .offer-proof.is-near strong{color:#185d91}
      .offer-proof.is-warning{border-color:#e2ad90;background:#fff5ef;color:#7a3c20}
      .offer-proof.is-warning strong{color:#a33e16}
      .club-whatsapp{width:min(1180px,calc(100% - 32px));margin:24px auto;padding:22px;border:1px solid #98d7af;border-radius:18px;background:linear-gradient(135deg,#eaf9ef,#fff);display:grid;grid-template-columns:1fr auto;gap:18px;align-items:center;box-shadow:0 12px 34px rgba(17,97,73,.09)}
      .club-whatsapp h2{margin:0 0 6px;color:#0f5132;font-size:clamp(1.25rem,3vw,1.8rem)}
      .club-whatsapp p{margin:0;color:#4f665c;max-width:720px}
      .club-whatsapp a{display:inline-flex;align-items:center;justify-content:center;min-height:50px;padding:12px 20px;border-radius:12px;background:#168a48;color:#fff;text-decoration:none;font-weight:900;box-shadow:0 8px 20px rgba(22,138,72,.2)}
      .club-whatsapp a:hover{background:#10733b}
      .club-floating{position:fixed;right:18px;bottom:18px;z-index:850;display:inline-flex;align-items:center;gap:7px;padding:12px 15px;border-radius:999px;background:#168a48;color:#fff;text-decoration:none;font-weight:900;box-shadow:0 12px 32px rgba(0,0,0,.22)}.product-detail-page .club-floating{display:none}
      .youtube-showcase{width:min(1180px,calc(100% - 32px));margin:24px auto;padding:18px;border:1px solid #cbbce9;border-radius:20px;background:linear-gradient(135deg,#f8f4ff,#fff);display:grid;grid-template-columns:minmax(220px,.72fr) minmax(300px,1.28fr);gap:20px;align-items:center;box-sizing:border-box;box-shadow:0 12px 32px rgba(75,45,132,.08)}.youtube-showcase-copy>span{color:#6f42c1;font-size:.7rem;font-weight:950;letter-spacing:.1em}.youtube-showcase h2{margin:5px 0 7px;color:#2e1d53;font-size:clamp(1.25rem,2.8vw,1.9rem);line-height:1.15}.youtube-showcase p{margin:0 0 13px;color:#5b526b;line-height:1.45}.youtube-showcase-copy>a{display:inline-flex;padding:10px 13px;border-radius:9px;background:#6f42c1;color:#fff;text-decoration:none;font-weight:900}.youtube-showcase-player{position:relative;overflow:hidden;border-radius:15px;background:#130e1f;box-shadow:0 10px 28px rgba(35,18,68,.2);aspect-ratio:16/9}.youtube-showcase-player iframe{display:block;width:100%;height:100%;border:0}.youtube-product-overlay{position:absolute;z-index:3;left:12px;right:12px;bottom:48px;display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:10px;align-items:center;max-width:560px;padding:9px;border-radius:13px;background:rgba(255,255,255,.96);color:#17231f!important;text-decoration:none!important;box-shadow:0 8px 28px rgba(0,0,0,.28);backdrop-filter:blur(5px);box-sizing:border-box}.youtube-product-overlay[hidden]{display:none}.youtube-product-overlay img{width:58px;height:58px;object-fit:contain;border-radius:9px;background:#fff}.youtube-product-overlay span{min-width:0}.youtube-product-overlay small{display:block;color:#08784f;font-size:.66rem;font-weight:950;text-transform:uppercase}.youtube-product-overlay strong{display:block;margin:2px 0;color:#18251f;font-size:.82rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.youtube-product-overlay em{display:block;color:#08784f;font-size:.83rem;font-style:normal;font-weight:900}.youtube-product-overlay b{padding:8px 9px;border-radius:8px;background:#08784f;color:#fff;font-size:.72rem;white-space:nowrap}.showcase-admin-help{margin:-5px 0 9px!important;padding:9px 11px;border-radius:9px;background:#f4efff;color:#4a3a69!important;font-size:.78rem!important;line-height:1.45}.video-pair-list{display:grid;gap:10px}.video-pair-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) 38px;gap:9px;align-items:end;padding:11px;border:1px solid #bfd8c9;border-radius:11px;background:#fff}.video-pair-row label{margin:0 0 5px;font-size:.75rem}.video-pair-remove{display:grid!important;place-items:center;width:38px;height:42px;padding:0!important;background:#fff0f0!important;color:#b3261e!important;border:1px solid #efb0ad!important;font-size:1.35rem!important}.video-pair-remove[hidden]{display:none!important}#growth-youtube-add{margin-top:10px;background:#fff!important;color:#0b6647!important;border:1px solid #9dc6ae!important}
      .hero .wrap{position:relative;padding-right:210px}.hero .wrap>:not(.ranki-hero){position:relative;z-index:1}.ranki-hero{position:absolute;z-index:2;right:3px;bottom:-31px;width:clamp(138px,17vw,194px);margin:0;filter:drop-shadow(0 17px 18px rgba(17,34,29,.18))}.ranki-trigger{position:relative;display:block;width:100%;margin:0;padding:0;border:0;background:transparent;color:inherit;cursor:pointer;transition:transform .18s ease}.ranki-trigger:hover{transform:translateY(-4px) scale(1.015)}.ranki-trigger:focus-visible{outline:3px solid #f6c85f;outline-offset:5px;border-radius:22px}.ranki-hero img{display:block;width:100%;height:auto}.ranki-hero[data-ranki-themed] img{width:145%;max-width:none;margin-left:-22.5%}.ranki-caption{position:absolute;right:50%;bottom:24px;transform:translateX(50%);min-width:132px;padding:7px 10px;border:1px solid rgba(17,97,73,.18);border-radius:999px;background:rgba(255,255,255,.94);color:#116149;text-align:center;box-shadow:0 8px 20px rgba(17,34,29,.12);backdrop-filter:blur(7px);pointer-events:none}.ranki-caption strong,.ranki-caption span{display:block;line-height:1.1}.ranki-caption strong{font-size:.82rem}.ranki-caption span{margin-top:2px;color:#52645b;font-size:.58rem;font-weight:800;letter-spacing:.035em;text-transform:uppercase}
      .ranki-help[hidden]{display:none!important}.ranki-help{position:fixed;z-index:1100;right:18px;bottom:78px;width:min(390px,calc(100vw - 28px));max-height:calc(100vh - 105px);overflow:auto;padding:18px;border:1px solid #a8cab8;border-radius:20px;background:#fff;color:#17251f;box-shadow:0 24px 70px rgba(12,45,34,.28)}.ranki-help-head{display:flex;align-items:flex-start;justify-content:space-between;gap:15px}.ranki-help-head span{display:block;color:#0b7550;font-size:.66rem;font-weight:950;letter-spacing:.12em}.ranki-help-head h2{margin:3px 0 0;color:#123a2d;font-size:1.35rem}.ranki-help-head button{display:grid;place-items:center;flex:0 0 36px;width:36px;height:36px;padding:0;border:1px solid #c8d9d0;border-radius:50%;background:#f5faf7;color:#24483b;font-size:1.45rem;cursor:pointer}.ranki-answer{margin:14px 0;padding:13px 14px;border-left:4px solid #129462;border-radius:11px;background:#eef9f3;color:#355b4c;line-height:1.48}.ranki-answer p{margin:0}.ranki-results{display:grid;gap:7px;margin-top:10px}.ranki-results a{display:block;padding:9px 10px;border:1px solid #b6d8c6;border-radius:9px;background:#fff;color:#0b6647;font-weight:800;text-decoration:none}.ranki-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ranki-actions button{min-height:44px;padding:9px;border:1px solid #b7d1c4;border-radius:10px;background:#fff;color:#24483b;font:inherit;font-size:.8rem;font-weight:850;cursor:pointer}.ranki-actions button:hover,.ranki-actions button:focus-visible{border-color:#0d8a5a;background:#effaf4}.ranki-actions button:last-child{grid-column:1/-1;background:#168a48;color:#fff;border-color:#168a48}.ranki-question{margin-top:14px}.ranki-question label{display:block;margin-bottom:6px;color:#274d3f;font-size:.76rem;font-weight:900}.ranki-question>div{display:grid;grid-template-columns:1fr auto}.ranki-question input{min-width:0;padding:11px;border:1px solid #afc9b9;border-radius:10px 0 0 10px;font:inherit}.ranki-question button{padding:10px 13px;border:0;border-radius:0 10px 10px 0;background:#0d7650;color:#fff;font:inherit;font-weight:900;cursor:pointer}.ranki-disclaimer{margin:11px 0 0;color:#66776f;font-size:.67rem;line-height:1.4}.ranki-help-open .club-floating{opacity:0;pointer-events:none}
      .seasonal-banner{--season-a:#123c69;--season-b:#1f8a70;--season-accent:#ffd166;position:relative;isolation:isolate;overflow:hidden;width:min(1180px,calc(100% - 32px));margin:22px auto 6px;border:1px solid color-mix(in srgb,var(--season-accent) 62%,transparent);border-radius:22px;background:linear-gradient(120deg,var(--season-a),var(--season-b));color:#fff;box-shadow:0 18px 45px color-mix(in srgb,var(--season-a) 28%,transparent)}
      .seasonal-banner::before{content:"";position:absolute;inset:-80%;z-index:-2;background:conic-gradient(from 90deg at 50% 50%,transparent,var(--season-accent),transparent 18%);opacity:.14;animation:seasonGlow 18s linear infinite}.seasonal-banner::after{content:"";position:absolute;inset:0;z-index:-1;background:radial-gradient(circle at 82% 12%,color-mix(in srgb,var(--season-accent) 42%,transparent),transparent 34%),linear-gradient(100deg,rgba(255,255,255,.1),transparent 45%)}
      .seasonal-banner-inner{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:18px;padding:22px 26px}.seasonal-icon{display:grid;place-items:center;width:66px;height:66px;border:1px solid rgba(255,255,255,.32);border-radius:19px;background:rgba(255,255,255,.15);font-size:2.15rem;box-shadow:inset 0 1px 0 rgba(255,255,255,.25);backdrop-filter:blur(8px)}
      .seasonal-copy small{display:block;margin-bottom:3px;color:var(--season-accent);font-size:.7rem;font-weight:950;letter-spacing:.12em;text-transform:uppercase}.seasonal-copy h2{margin:0;font-size:clamp(1.35rem,3vw,2rem);line-height:1.12;letter-spacing:-.025em;color:#fff}.seasonal-copy p{max-width:720px;margin:6px 0 0;color:rgba(255,255,255,.88);font-size:.92rem}.seasonal-cta{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:10px 15px;border-radius:11px;background:var(--season-accent);color:var(--season-a);font-weight:950;text-decoration:none;white-space:nowrap;box-shadow:0 8px 22px rgba(0,0,0,.16)}
      .seasonal-particle{position:absolute;z-index:-1;color:var(--season-accent);font-weight:950;opacity:.24;pointer-events:none;animation:seasonFloat 7s ease-in-out infinite}.seasonal-particle:nth-child(1){left:3%;top:9%;font-size:1.1rem}.seasonal-particle:nth-child(2){left:19%;bottom:4%;animation-delay:-2s}.seasonal-particle:nth-child(3){right:31%;top:8%;font-size:.72rem;animation-delay:-4s}.seasonal-particle:nth-child(4){right:15%;bottom:5%;font-size:1.2rem;animation-delay:-1s}.seasonal-particle:nth-child(5){right:3%;top:8%;animation-delay:-3s}.seasonal-particle:nth-child(6){left:47%;bottom:1%;animation-delay:-5s}
      body[data-seasonal-theme] .hero{background:radial-gradient(circle at 86% 8%,color-mix(in srgb,var(--seasonal-accent,#ffd166) 36%,transparent),transparent 34%),linear-gradient(145deg,color-mix(in srgb,var(--seasonal-a,#123c69) 8%,#f4f8f2),#f4f8f2)}body[data-seasonal-theme] .hero .primary{background:var(--seasonal-a,#116149)}body[data-seasonal-theme] .daily-deals,body[data-seasonal-theme] .weekly-top{border-color:color-mix(in srgb,var(--seasonal-accent,#ffd166) 45%,#dfe7e2)}
      body[data-seasonal-theme="black-friday"] .hero{background:radial-gradient(circle at 86% 8%,#594817 0,transparent 38%),linear-gradient(145deg,#050505,#262626);color:#fff}body[data-seasonal-theme="black-friday"] .hero h1{color:#fff}body[data-seasonal-theme="black-friday"] .hero p{color:#eee}body[data-seasonal-theme="black-friday"] .hero .eyebrow{color:#f7c948}body[data-seasonal-theme="black-friday"] .hero .primary{background:#f7c948;color:#111}body[data-seasonal-theme="black-friday"] .hero-proof span{background:#262626;color:#f7c948;border-color:#796428}
      @keyframes seasonGlow{to{transform:rotate(360deg)}}@keyframes seasonFloat{0%,100%{transform:translateY(0) rotate(-5deg)}50%{transform:translateY(-10px) rotate(6deg)}}
      .growth-admin{margin:24px 0;padding:20px;border:1px solid #96c9aa;border-radius:14px;background:#f1fbf5}
      .growth-admin h2{margin:0 0 5px;color:#0b5b39}.growth-admin p{color:#54675e;margin:0 0 13px}
      .growth-admin label{display:block;font-weight:850;margin:10px 0 5px}.growth-admin input[type=url],.growth-admin input[type=text],.growth-admin textarea{width:100%;box-sizing:border-box;padding:11px;border:1px solid #afc9b9;border-radius:8px;background:#fff;font:inherit}.growth-admin textarea{resize:vertical;line-height:1.45}
      .growth-admin .growth-row{display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin-top:12px}
      .growth-admin button,.growth-admin a{border:0;border-radius:8px;padding:10px 14px;font:inherit;font-weight:850;cursor:pointer;text-decoration:none}
      .growth-admin button{background:#087a3d;color:#fff}.growth-admin a{background:#fff;color:#0b5b39;border:1px solid #9dc6ae}
      .growth-admin-status{min-height:1.3em;margin-top:10px!important;font-weight:800!important;color:#0b6b3a!important}
      .showcase-admin{margin-top:22px;padding-top:20px;border-top:1px solid #b9d8c5}.promotion-suggestions{display:flex;flex-wrap:wrap;gap:7px;margin:8px 0 14px}.promotion-suggestions button{padding:7px 9px!important;border:1px solid #b8cfe9!important;background:#f5f9ff!important;color:#174f83!important;font-size:.75rem!important;text-align:left}.promotion-ai-box{margin:10px 0 16px;padding:13px;border:1px solid #cbbce9;border-radius:12px;background:#faf7ff}.promotion-ai-box>p{margin:0 0 9px!important;font-size:.8rem!important}.promotion-ai-box>button{background:#6f42c1!important}.promotion-ai-results{display:grid;gap:8px;margin-top:10px}.promotion-ai-results button{display:grid!important;gap:3px;width:100%;border:1px solid #c9b8e8!important;background:#fff!important;color:#34234f!important;text-align:left!important}.promotion-ai-results button strong{font-size:.84rem}.promotion-ai-results button small{color:#64577a;font-size:.7rem;font-weight:600}.promotion-ai-sources{margin-top:10px;color:#615774;font-size:.7rem;line-height:1.45}.promotion-ai-sources a{display:inline!important;padding:0!important;border:0!important;background:transparent!important;color:#5f37a4!important;font-weight:800!important}.promotion-ai-google{margin-top:8px;overflow:auto}.promotion-ai-google:empty{display:none}
      .seasonal-admin{margin-top:22px;padding-top:20px;border-top:1px solid #b9d8c5}.seasonal-admin h2{display:flex;align-items:center;gap:8px}.seasonal-admin-grid{display:grid;grid-template-columns:1fr 1.3fr;gap:12px}.seasonal-admin select,.seasonal-admin input[type=date]{width:100%;padding:11px;border:1px solid #afc9b9;border-radius:8px;background:#fff;font:inherit}.seasonal-preview{--season-a:#123c69;--season-b:#1f8a70;--season-accent:#ffd166;position:relative;overflow:hidden;display:grid;grid-template-columns:96px 1fr;align-items:center;gap:14px;margin-top:14px;padding:10px 17px;border-radius:14px;background:linear-gradient(120deg,var(--season-a),var(--season-b));color:#fff}.seasonal-preview img{display:block;width:96px;height:96px;object-fit:contain;filter:drop-shadow(0 7px 8px rgba(0,0,0,.2))}.seasonal-preview strong{display:block;font-size:1.08rem}.seasonal-preview span{display:block;margin-top:4px;color:rgba(255,255,255,.86);font-size:.82rem}.seasonal-admin-help{font-size:.78rem;color:#607068}.seasonal-admin-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.seasonal-admin-actions button{margin:0}.seasonal-status{min-height:1.3em;margin:9px 0 0!important;font-weight:850!important;color:#0b6b3a!important}
      @media(max-width:900px){.hero .wrap{padding-right:145px}.ranki-hero{right:2px;width:130px}}
      .gift-admin{margin-top:24px;padding-top:18px;border-top:1px solid #b9d8c5}.gift-admin h3{margin:0 0 5px}.gift-admin input[type=text]{display:block;width:100%;padding:11px;border:1px solid #afc9b9;border-radius:8px;background:#fff;font:inherit}.gift-admin label{display:block;margin:12px 0 5px;font-weight:800}.gift-admin .promotion-ai-results{max-width:650px}
      @media(max-width:700px){.hero .wrap{padding-right:0}.ranki-hero{right:-5px;bottom:-8px;width:88px;opacity:.94;filter:drop-shadow(0 8px 9px rgba(17,34,29,.16))}.ranki-hero[data-ranki-themed] img{width:100%;max-width:100%;margin-left:0}.ranki-caption{display:none}.ranki-help{left:10px;right:10px;bottom:10px;width:auto;max-height:calc(100vh - 20px);border-radius:17px}.ranki-actions{grid-template-columns:1fr 1fr}.club-whatsapp{grid-template-columns:1fr}.club-whatsapp a{width:100%}.club-floating{right:12px;bottom:12px;font-size:.82rem}.youtube-showcase{grid-template-columns:1fr;padding:14px}.youtube-showcase-player{grid-row:1}.youtube-product-overlay{left:7px;right:7px;bottom:42px;grid-template-columns:44px minmax(0,1fr);gap:7px;padding:7px}.youtube-product-overlay img{width:44px;height:44px}.youtube-product-overlay strong{font-size:.7rem}.youtube-product-overlay em{font-size:.72rem}.youtube-product-overlay b{display:none}.video-pair-row{grid-template-columns:1fr}.video-pair-remove{width:100%;height:38px}.seasonal-banner-inner{grid-template-columns:auto 1fr;padding:17px;gap:12px}.seasonal-icon{width:52px;height:52px;border-radius:15px;font-size:1.65rem}.seasonal-cta{grid-column:1/-1;width:100%}.seasonal-copy p{font-size:.82rem}.seasonal-admin-grid{grid-template-columns:1fr}.seasonal-preview{grid-template-columns:76px 1fr}.seasonal-preview img{width:76px;height:76px}}
      .youtube-showcase-player{container-type:inline-size}.youtube-product-overlay{left:10px;right:auto;bottom:46px;width:min(320px,calc(100% - 82px));max-width:none;grid-template-columns:38px minmax(0,1fr);gap:7px;padding:6px 8px;border:1px solid rgba(255,255,255,.6);border-radius:11px;background:rgba(255,255,255,.8);box-shadow:0 4px 16px rgba(0,0,0,.2);backdrop-filter:blur(9px);opacity:.88;transition:opacity .18s ease,transform .18s ease}.youtube-product-overlay:hover,.youtube-product-overlay:focus-visible{background:rgba(255,255,255,.96);opacity:1;transform:translateY(-2px)}.youtube-product-overlay img{width:38px;height:38px;border-radius:7px}.youtube-product-overlay small{font-size:.55rem}.youtube-product-overlay strong{margin:1px 0;font-size:.69rem}.youtube-product-overlay em{font-size:.72rem}.youtube-product-overlay b{display:none}@container (max-width:700px){.youtube-product-overlay{left:7px;bottom:43px;width:min(230px,calc(100% - 72px));grid-template-columns:30px minmax(0,1fr);gap:5px;padding:5px 7px;border-radius:9px}.youtube-product-overlay img{width:30px;height:30px}.youtube-product-overlay small{display:none}.youtube-product-overlay strong{font-size:.62rem}.youtube-product-overlay em{font-size:.66rem}}
      @media(prefers-reduced-motion:reduce){.seasonal-banner::before,.seasonal-particle{animation:none!important}}
    `;
    // Contenha a ilustração sazonal sem alterar player, produto ou mascote.
    style.textContent += '\n.ranki-trigger{overflow:clip}.ranki-hero{max-width:calc(100vw - 32px)}';
    document.head.appendChild(style);
  }

  function historyIdsFromPage() {
    return [...new Set([...document.querySelectorAll("article,.deal-card,.product-card-wrap")].map(card => {
      const link = card.matches?.('a[href*="/produto/"]') ? card : card.querySelector('a[href*="/produto/"]');
      const isProductArticle = /^\/produto\/.+\.html$/.test(location.pathname) && !!card.querySelector("h1");
      return productIdFromUrl(isProductArticle ? location.href : link?.href || "");
    }).filter(Boolean))];
  }

  async function loadHistory(ids = historyIdsFromPage()) {
    if(window.RDCInformational?.enabled&&!window.RDCInformational.privatePath(location.pathname))return state.history;
    const missing = ids.filter(id => !state.historyRequested.has(id));
    if (!missing.length || !window.RDCPriceHistoryData) return state.history;
    // Mark before awaiting: observers and late-rendered modules never repeat a request.
    missing.forEach(id => state.historyRequested.add(id));
    try {
      const result = await window.RDCPriceHistoryData.load(missing);
      Object.assign(state.history.products, result.products);
    } catch (_) { /* History is optional; never block the catalogue or query Firestore. */ }
    return state.history;
  }

  function historySummary(id, currentPrice = 0) {
    const item = state.history?.products?.[id];
    const points = Array.isArray(item?.points) ? item.points
      .map(point => ({ date: String(point?.[0] || ""), price: numberPrice(point?.[1]), ...(point?.length > 2 ? { verified: point[2] === true } : {}) }))
      .filter(point => point.date && point.price > 0 && Date.parse(`${point.date}T12:00:00-03:00`) >= Date.now() - HISTORY_DAYS * 86400000 && Date.parse(`${point.date}T00:00:00-03:00`) <= Date.now())
      .sort((a, b) => a.date.localeCompare(b.date)) : [];
    // Legado fica visível no histórico, mas não comprova um menor preço comercial.
    const verifiedPoints = points.filter(point => point.verified === true || item.observations?.[point.date]?.verified === true);
    const prices = verifiedPoints.map(point => point.price);
    const minimum = prices.length ? Math.min(...prices) : 0;
    const latest = points.at(-1) || null;
    return { item, points, minimum, latest, verifiedPoints, pendingReview: points.length - verifiedPoints.length, currentPrice: currentPrice || latest?.price || 0 };
  }

  function currentPriceFromCard(card) {
    const preferred = card.querySelector(".deal-price,.weekly-price,.offer strong");
    const priceInText = text => {
      const amounts = String(text || "").match(/R\$\s*[\d.,]+/g);
      return amounts?.length ? numberPrice(amounts.at(-1)) : 0;
    };
    if (preferred) return priceInText(preferred.textContent);
    const candidates = [...card.querySelectorAll("strong,.price")].map(el => priceInText(el.textContent)).filter(Boolean);
    return candidates.at(-1) || 0;
  }

  function proofMarkup(summary, priceCheckedAbove = false) {
    if (!summary.points.length && !summary.currentPrice) return "";
    const lastDate = summary.latest?.date;
    const dateText = lastDate ? dateBr.format(new Date(`${lastDate}T12:00:00-03:00`)) : "data não disponível";
    const title = priceCheckedAbove
      ? "Histórico para comparar com o preço conferido acima"
      : "Histórico de preços registrados — não é cotação atual";
    const stateClass = "is-learning";
    const detail = summary.minimum > 0
      ? `Menor preço em até ${HISTORY_DAYS} dias: ${brl.format(summary.minimum)}`
      : summary.pendingReview ? "Histórico antigo preservado — mínimo aguardando revisão" : "Estamos formando o histórico deste produto.";
    return `<details class="offer-proof ${stateClass}" data-offer-proof data-price-history-state="${stateClass}"><summary><strong>${escapeHtml(detail)}</strong><span>Histórico ▾</span></summary><strong>${escapeHtml(title)}</strong><small>Último registro no histórico: ${escapeHtml(dateText)} · confirme o valor final no vendedor.</small></details>`;
  }

  function cardHasConfirmedPrice(card) {
    return [...card.querySelectorAll(".deal-validity,.deal-check,.offer > strong")]
      .some(label => /Preço conferido (?:em \d{2}\/\d{2}\/\d{4}|recentemente)/i.test(label.textContent || ""));
  }

  function decorateProductCard(card) {
    if (!card || state.decorated.has(card) || card.querySelector("[data-offer-proof]")) return;
    const link = card.matches?.('a[href*="/produto/"]') ? card : card.querySelector('a[href*="/produto/"]');
    // The article's first link can belong to a related product, not this page.
    const isProductArticle = /^\/produto\/.+\.html$/.test(location.pathname) && !!card.querySelector("h1");
    const id = productIdFromUrl(isProductArticle ? location.href : link?.href || location.href);
    if (!id || !state.history?.products?.[id]) return;
    const summary = historySummary(id, currentPriceFromCard(card));
    const markup = proofMarkup(summary, cardHasConfirmedPrice(card)).replace("data-offer-proof", `data-offer-proof data-price-history-product="${escapeHtml(id)}"`);
    if (!markup) return;
    let target = card.querySelector(".deal-prices,.flash-timer,.offer") || card.querySelector("h3,h1");
    if (!target) return;
    // A details control must not be nested in the card's navigation link.
    const anchor = target.closest?.("a");
    if (anchor && card.contains(anchor)) target = anchor;
    if (target.classList.contains("offer")) target.insertAdjacentHTML("beforeend", markup);
    else target.insertAdjacentHTML("afterend", markup);
    state.decorated.add(card);
  }

  function decorateVisibleProducts() {
    if(window.RDCInformational?.enabled&&!window.RDCInformational.privatePath(location.pathname))return;
    document.querySelectorAll("article,.deal-card,.product-card-wrap").forEach(decorateProductCard);
    const missing = historyIdsFromPage().filter(id => !state.historyRequested.has(id));
    if (missing.length && window.RDCPriceHistoryData) void loadHistory(missing).then(() => {
      document.querySelectorAll("article,.deal-card,.product-card-wrap").forEach(decorateProductCard);
    });
  }

  function persistConfigCache(value) {
    try {
      localStorage.setItem(CONFIG_CACHE_KEY, JSON.stringify({ ...state.configCache, value: value || {} }));
    } catch {}
  }

  function updateCachedConfig(partial) {
    state.config = { ...(state.config || {}), ...(partial || {}) };
    state.configCache.savedAt = Date.now();
    state.configCache.overrides = { ...state.configCache.overrides, ...(partial || {}) };
    persistConfigCache(state.config);
    return state.config;
  }

  async function loadConfig() {
    if (state.config) return state.config;
    if (state.configPromise) return state.configPromise;
    state.configPromise = readConfig().finally(() => { state.configPromise = null; });
    return state.configPromise;
  }

  async function readConfig() {
    // Versão completa publicada: nenhuma leitura do Firestore por visitante.
    // O painel mantém a prévia administrativa e o fluxo de salvamento existentes.
    if (!/dashboard\.html$/i.test(location.pathname)) {
      try {
        const response = await fetch('/site-config.json', {cache:'no-store'});
        const published = response.ok ? await response.json() : {};
        if (published.schemaVersion >= 2) {
          state.config = published;
          return published;
        }
      } catch {}
      // Compatibilidade enquanto a primeira versão completa ainda não foi publicada.
    }
    let cached = {};
    let fallback = {};
    try {
      const parsed = JSON.parse(localStorage.getItem(CONFIG_CACHE_KEY) || "{}");
      fallback = parsed.value || {};
      state.configCache = { savedAt: Number(parsed.savedAt || 0), published: parsed.published || null, overrides: parsed.overrides || {} };
      if (state.configCache.savedAt <= Date.now() && state.configCache.savedAt > Date.now() - CONFIG_CACHE_TTL) cached = parsed.value || {};
    } catch {}
    let freshRemote = false;
    const [published, remoteBundle] = await Promise.all([
      (async () => {
        try {
          const response = await fetch("/site-config.json", { cache: "no-store" });
          return response.ok ? await response.json() : {};
        } catch { return {}; }
      })(),
      Object.keys(cached).length && state.configCache.published ? Promise.resolve(cached) : (async () => {
        try {
          if (typeof db === "undefined") return state.configCache.published ? fallback : {};
          const [configDoc, themeDoc] = await Promise.all([
            db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC).get(),
            db.collection("produtos").doc(".site-theme").get(),
          ]);
          const value = {
            ...(configDoc.exists ? configDoc.data() : {}),
            ...(themeDoc.exists ? themeDoc.data() : {}),
          };
          freshRemote = true;
          return value;
        } catch (error) {
          console.warn("Não foi possível ler a configuração pública; usando a versão publicada.", error);
          return fallback;
        }
      })()
    ]);
    const config = { ...published, ...remoteBundle };
    // A publicação só invalida campos que mudaram desde a última versão vista.
    // Valores remotos (ex.: os vídeos do painel) não são trocados por padrões.
    if (!freshRemote && state.configCache.published) {
      for (const [key, value] of Object.entries(published)) {
        if (JSON.stringify(value) !== JSON.stringify(state.configCache.published[key])) config[key] = value;
      }
    }
    if (!freshRemote) Object.assign(config, state.configCache.overrides);
    else state.configCache.overrides = {};
    if (freshRemote) state.configCache.savedAt = Date.now();
    state.configCache.published = published;
    state.config = config;
    persistConfigCache(config);
    return state.config;
  }

  function validWhatsAppUrl(value) {
    try {
      const url = new URL(String(value || "").trim());
      if (url.protocol !== "https:") return false;
      return url.protocol === "https:" && /(^|\.)((chat\.)?whatsapp\.com|wa\.me)$/i.test(url.hostname);
    } catch { return false; }
  }

  const PROMOTION_TITLE_DEFAULT = "Ofertas do dia: compare preços e produtos";
  const PROMOTION_TITLE_SUGGESTIONS = [
    PROMOTION_TITLE_DEFAULT,
    "Promoções do dia em tecnologia, casa e muito mais",
    "Achados e ofertas de hoje para comprar melhor",
    "Ofertas de hoje: produtos selecionados e preços para comparar"
  ];

  function safePromotionTitle(value) {
    const title = repairPortugueseText(value).replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
    if (title.length < 20 || title.length > 75) return "";
    if (!/(oferta|promo[cç][aã]o|promo[cç][oõ]es|achado|pre[cç]o|desconto)/i.test(title)) return "";
    return title;
  }

  const PROMOTION_PRODUCT_GROUPS = [
    { pattern: /\b(fone|headphone|headset|earbud|tws)\b/i, label: "fones de ouvido Bluetooth" },
    { pattern: /\b(celular|smartphone|iphone|galaxy|redmi|motorola)\b/i, label: "celulares" },
    { pattern: /\b(notebook|laptop|chromebook)\b/i, label: "notebooks" },
    { pattern: /\b(air\s*fryer|fritadeira)\b/i, label: "air fryers" },
    { pattern: /\b(patinete)\b/i, label: "patinetes elétricos" },
    { pattern: /\b(smart\s*tv|televisor|televis[aã]o)\b/i, label: "Smart TVs" },
    { pattern: /\b(c[aâ]mera|cftv|yoosee|icsee)\b/i, label: "câmeras de segurança" },
    { pattern: /\b(perfume|col[oô]nia)\b/i, label: "perfumes" },
    { pattern: /\b(smartwatch|rel[oó]gio)\b/i, label: "smartwatches" },
    { pattern: /\b(impressora)\b/i, label: "impressoras" },
    { pattern: /\b(roteador|wi-?fi)\b/i, label: "roteadores Wi-Fi" },
    { pattern: /\b(bicicleta|bike)\b/i, label: "bicicletas" },
    { pattern: /\b(caixa de som|speaker)\b/i, label: "caixas de som" },
    { pattern: /\b(furadeira|parafusadeira|serra|ferramenta)\b/i, label: "ferramentas" }
  ];

  function promotionPriceCeiling(value) {
    const price = Number(value || 0);
    if (!(price > 0)) return 0;
    const step = price <= 100 ? 10 : price <= 500 ? 50 : price <= 2000 ? 100 : 500;
    return Math.ceil(price / step) * step;
  }

  function promotionFallbackSuggestions(offers) {
    const products = (Array.isArray(offers) ? offers : []).map(item => ({
      text: repairPortugueseText(`${item?.titulo || ""} ${item?.categoria || ""}`).toLowerCase(),
      price: Number(item?.preco || 0)
    })).filter(item => item.text.trim() && item.price > 0);
    if (!products.length) return { sugestoes: [], fontes: [], pesquisaHtml: "", modo: "local" };
    const groups = PROMOTION_PRODUCT_GROUPS.map(group => ({
      ...group,
      products: products.filter(item => group.pattern.test(item.text))
    })).sort((a, b) => b.products.length - a.products.length);
    const dominant = groups[0]?.products.length === products.length ? groups[0] : null;
    const selected = dominant?.products || products;
    const label = dominant?.label || "produtos selecionados";
    const ceiling = promotionPriceCeiling(Math.max(...selected.map(item => item.price)));
    const priceText = ceiling ? brl.format(ceiling).replace(/,00$/, "") : "";
    const raw = [
      `Ofertas do dia: ${label}${priceText ? ` até ${priceText}` : ""}`,
      `Promoções do dia: compare ${label}${priceText ? ` até ${priceText}` : ""}`,
      `Ofertas de hoje: ${label} em destaque para comparar`,
      `Achados do dia: preços e opções de ${label} para escolher`
    ];
    const sugestoes = raw.map((title, index) => ({
      titulo: safePromotionTitle(title),
      motivo: index < 2
        ? `Criado a partir dos produtos e preços que estão ativos agora (${selected.length} oferta${selected.length === 1 ? "" : "s"}).`
        : "Alternativa clara e natural criada com base nas ofertas publicadas.",
      consulta: priceText ? `${label} até ${priceText}` : label
    })).filter(item => item.titulo && (!window.RDCPromotionTitle || window.RDCPromotionTitle.check(item.titulo, offers).valid))
      .filter((item, index, list) => list.findIndex(other => other.titulo.toLowerCase() === item.titulo.toLowerCase()) === index)
      .slice(0, 4);
    return { sugestoes, fontes: [], pesquisaHtml: "", modo: "local" };
  }
  window.gerarTitulosPromocaoSemIA = promotionFallbackSuggestions;

  function youtubeVideoId(value) {
    try {
      const url = new URL(String(value || "").trim());
      if (url.protocol !== "https:") return "";
      const host = url.hostname.replace(/^www\./i, "").toLowerCase();
      let id = "";
      if (host === "youtu.be") id = url.pathname.split("/").filter(Boolean)[0] || "";
      else if (["youtube.com", "m.youtube.com", "music.youtube.com"].includes(host)) {
        id = url.searchParams.get("v") || url.pathname.match(/^\/(?:shorts|embed|live)\/([^/?#]+)/i)?.[1] || "";
      }
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : "";
    } catch { return ""; }
  }

  function youtubeShowcaseLinks(value, limit = 20) {
    const raw = Array.isArray(value) ? value : String(value || "").split(/\r?\n/);
    const unique = new Map();
    for (const item of raw) {
      const link = String(item || "").trim();
      const id = youtubeVideoId(link);
      if (id && !unique.has(id)) unique.set(id, `https://www.youtube.com/watch?v=${id}`);
    }
    return [...unique.values()].slice(0, limit);
  }

  function rankingProductUrl(value) {
    try {
      const url = new URL(String(value || "").trim(), SITE);
      if (url.protocol !== "https:" || url.origin !== SITE || !/^\/produto\/[A-Za-z0-9_-]+\.html$/i.test(url.pathname)) return "";
      return `${SITE}${url.pathname}`;
    } catch { return ""; }
  }

  function youtubeShowcaseItems(value, legacyLinks = [], limit = 20) {
    const raw = Array.isArray(value) && value.length ? value : youtubeShowcaseLinks(legacyLinks, limit);
    const unique = new Map();
    for (const entry of raw) {
      const source = entry && typeof entry === "object" ? entry : { youtubeUrl: entry };
      const videoId = youtubeVideoId(source.youtubeUrl || source.videoUrl || source.url || "");
      if (!videoId || unique.has(videoId)) continue;
      unique.set(videoId, {
        videoId,
        youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
        productUrl: rankingProductUrl(source.productUrl || source.produtoUrl || "")
      });
    }
    return [...unique.values()].slice(0, limit);
  }

  function youtubePairRow(index, item = {}) {
    const number = index + 1;
    return `<div class="video-pair-row" data-youtube-pair>
      <div><label for="growth-youtube-url-${number}">Vídeo ${number} — link do YouTube</label><input id="growth-youtube-url-${number}" type="url" inputmode="url" data-youtube-url placeholder="https://youtube.com/shorts/..." value="${escapeHtml(item.youtubeUrl || "")}"></div>
      <div><label for="growth-product-url-${number}">Produto ${number} — link no Ranking da Compra</label><input id="growth-product-url-${number}" type="url" inputmode="url" data-product-url placeholder="https://rankingdacompra.com.br/produto/...html" value="${escapeHtml(item.productUrl || "")}"></div>
      <button type="button" class="video-pair-remove" data-remove-youtube-pair aria-label="Remover vídeo ${number}" title="Remover esta dupla">×</button>
    </div>`;
  }

  function renderYoutubePairFields(host, items = []) {
    const rows = (Array.isArray(items) ? items : []).slice(0, 20);
    while (rows.length < 3) rows.push({ youtubeUrl: "", productUrl: "" });
    host.innerHTML = rows.map((item, index) => youtubePairRow(index, item)).join("");
    host.querySelectorAll("[data-remove-youtube-pair]").forEach(button => { button.hidden = rows.length <= 3; });
  }

  function youtubePairEntries(host) {
    return [...host.querySelectorAll("[data-youtube-pair]")].map(row => ({
      youtubeUrl: String(row.querySelector("[data-youtube-url]")?.value || "").trim(),
      productUrl: String(row.querySelector("[data-product-url]")?.value || "").trim(),
      row
    })).filter(item => item.youtubeUrl || item.productUrl);
  }

  function verifiedVideoAlias(html, sourceUrl, catalog) {
    if (!rankingProductUrl(sourceUrl) || !/An[aá]lise atualizada\s*\|/i.test(String(html))) return null;
    if (!/<meta\b[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)) return null;
    const canonical = String(html).match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)/i)?.[1] || "";
    const refresh = String(html).match(/<meta\b[^>]*http-equiv=["']refresh["'][^>]*content=["']([^"']+)/i)?.[1] || "";
    const target = refresh.match(/^\s*0\s*;\s*url=(.+)$/i)?.[1] || "";
    const normalized = rankingProductUrl(canonical);
    if (!normalized || rankingProductUrl(target) !== normalized) return null;
    return catalog.get(normalized) || null;
  }

  async function youtubeProductForUrl(value, catalog) {
    const url = rankingProductUrl(value);
    if (!url) return null;
    if (catalog.has(url)) return catalog.get(url);
    const id = new URL(url).pathname.match(/^\/produto\/([A-Za-z0-9]+)(?:-\d{8}-\d+)?\.html$/)?.[1];
    const sameProduct = [...catalog.values()].find(product => id && String(product.id) === id);
    if (sameProduct) { catalog.set(url, sameProduct); return sameProduct; }
    if (!state.videoAliasPromises.has(url)) {
      state.videoAliasPromises.set(url, (async () => {
        try {
          const response = await fetch(url, { cache: "force-cache" });
          if (!response.ok) return null;
          const product = verifiedVideoAlias(await response.text(), url, catalog);
          if (product) catalog.set(url, product);
          return product;
        } catch { return null; }
      })());
    }
    return state.videoAliasPromises.get(url);
  }

  async function youtubeProductCatalog() {
    if (state.videoCatalog) return state.videoCatalog;
    try {
      let data;
      if (window.RDCPublicData) data = await window.RDCPublicData.json("/search-index.json");
      else {
        const response = await fetch(`/search-index.json?v=${Date.now()}`, { cache: "no-cache" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        data = await response.json();
      }
      const products = Array.isArray(data?.products) ? data.products : [];
      state.videoCatalog = new Map(products.map(product => [rankingProductUrl(product.url), product]));
    } catch (error) {
      console.warn("Não foi possível carregar os cartões dos vídeos.", error);
      state.videoCatalog = new Map();
    }
    return state.videoCatalog;
  }

  function loadYoutubePlayerApi() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (state.youtubeApiPromise) return state.youtubeApiPromise;
    state.youtubeApiPromise = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        try { if (typeof previous === "function") previous(); } catch {}
        resolve(window.YT);
      };
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.onerror = () => reject(new Error("YouTube Player API indisponível"));
        document.head.appendChild(script);
      }
      setTimeout(() => reject(new Error("Tempo esgotado ao carregar o player do YouTube")), 12000);
    });
    return state.youtubeApiPromise;
  }

  function applyPromotionTitle(config) {
    if (document.querySelector("[data-best-choices]")) return; // Título permanente resolvido com a seleção real.
    const params = new URLSearchParams(location.search);
    if (!/^\/(?:index\.html)?$/.test(location.pathname) || params.has("busca") || params.has("cat") || params.has("produto")) return;
    const offers = [...document.querySelectorAll('#promocoes .deal-card')].map(card => ({
      titulo: card.querySelector('h3')?.textContent || '',
      preco: card.querySelector('.deal-price')?.textContent || '',
    }));
    const title = window.RDCPromotionTitle
      ? window.RDCPromotionTitle.resolve(config?.promotionSeoTitle, offers)
      : PROMOTION_TITLE_DEFAULT;
    const heading = document.querySelector("[data-promotion-title]");
    if (heading && heading.textContent !== title) heading.textContent = title;
    const pageTitle = `${title} | Ranking da Compra`;
    document.title = pageTitle;
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", pageTitle);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute("content", pageTitle);
    const schema = document.getElementById("structured-data");
    if (schema?.textContent) {
      try {
        const data = JSON.parse(schema.textContent);
        for (const item of data?.["@graph"] || []) {
          if (item?.["@id"] === SITE + "/#promocoes") item.name = title;
        }
        schema.textContent = JSON.stringify(data);
      } catch {}
    }
  }

  async function renderVideoShowcase(config) {
    if (document.querySelector("[data-youtube-showcase]")) return;
    const items = youtubeShowcaseItems(config?.youtubeShowcaseItems, config?.youtubeShowcaseLinks);
    if (config?.youtubeShowcaseEnabled !== true || items.length < 3) return;
    const promotion = document.getElementById("promocoes");
    if (!promotion?.parentNode) return;
    const ids = items.map(item => item.videoId);
    const section = document.createElement("section");
    section.className = "youtube-showcase";
    section.dataset.youtubeShowcase = "true";
    const title = repairPortugueseText(config?.youtubeShowcaseTitle).replace(/[<>]/g, "").trim().slice(0, 80)
      || "Vídeos do Ranki: produtos em destaque";
    const playerUrl = `https://www.youtube-nocookie.com/embed/${ids[0]}?playlist=${encodeURIComponent(ids.join(","))}&autoplay=1&mute=1&loop=1&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(SITE)}`;
    section.innerHTML = `<div class="youtube-showcase-copy"><span>🦊 RANKI EM VÍDEO</span><h2>${escapeHtml(title)}</h2><p>${ids.length} vídeos passam automaticamente. Toque no botão discreto sobre o vídeo para abrir a análise do produto.</p><a data-current-youtube href="${items[0].youtubeUrl}" target="_blank" rel="noopener noreferrer">Abrir no YouTube</a></div><div class="youtube-showcase-player"><iframe data-src="${playerUrl}" title="${escapeHtml(title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe><a class="youtube-product-overlay" data-youtube-product-overlay hidden><img alt="" loading="lazy"><span><small>Produto deste vídeo</small><strong></strong><em></em></span><b>Ver produto</b></a></div>`;
    // Buying paths and offers precede videos. A valid weekly comparison can
    // subsequently insert itself after Top 6, naturally before this player.
    const videoAnchor = document.getElementById('ranking-da-semana') || document.getElementById('top5-semanal') || promotion;
    videoAnchor.insertAdjacentElement("afterend", section);
    const overlay = section.querySelector("[data-youtube-product-overlay]");
    const currentYoutube = section.querySelector("[data-current-youtube]");
    // Defer catalogue and YouTube API until the visitor approaches the player.
    await new Promise(resolve => {
      if (!('IntersectionObserver' in window)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = 'Reproduzir vídeos';
        section.querySelector('.youtube-showcase-player').prepend(button);
        button.addEventListener('click', () => { button.remove(); resolve(); }, { once: true });
        return;
      }
      const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) { observer.disconnect(); resolve(); }
      }, { rootMargin: '150px' });
      observer.observe(section);
    });
    if (!section.isConnected) return;
    section.querySelector('iframe').src = playerUrl;
    const catalog = await youtubeProductCatalog();
    const byVideoId = new Map(items.map(item => [item.videoId, item]));
    let overlayRequest = 0;
    const updateProductOverlay = async videoId => {
      const request = ++overlayRequest;
      const item = byVideoId.get(String(videoId || "")) || items[0];
      currentYoutube.href = item.youtubeUrl;
      overlay.hidden = true;
      overlay.removeAttribute("href");
      const product = item.productUrl ? await youtubeProductForUrl(item.productUrl, catalog) : null;
      if (request !== overlayRequest || !section.isConnected) return;
      if (!product) {
        overlay.hidden = true;
        overlay.removeAttribute("href");
        return;
      }
      overlay.href = rankingProductUrl(product.url);
      overlay.querySelector("img").src = String(product.image || "");
      overlay.querySelector("img").alt = String(product.title || "Produto em destaque");
      overlay.querySelector("strong").textContent = repairPortugueseText(product.title || "Ver produto no Ranking da Compra");
      overlay.querySelector("em").textContent = "Conferir preço atual na análise";
      overlay.setAttribute("aria-label", `Abrir ${repairPortugueseText(product.title || "produto")} no Ranking da Compra`);
      overlay.hidden = false;
    };
    updateProductOverlay(ids[0]);
    overlay.addEventListener("click", () => {
      try { window.gtag?.("event", "select_item", { item_list_name: "videos_ranking", destination: overlay.href }); } catch {}
    });
    loadYoutubePlayerApi().then(YT => {
      const iframe = section.querySelector("iframe");
      if (!iframe || !YT?.Player) return;
      new YT.Player(iframe, { events: {
        onReady: event => { try { event.target.mute(); event.target.playVideo(); } catch {} },
        onStateChange: event => {
          if (event.data !== YT.PlayerState.PLAYING) return;
          try { updateProductOverlay(event.target.getVideoData()?.video_id); } catch {}
        }
      } });
    }).catch(error => console.warn("O player continua ativo, mas o cartão não acompanhará a troca automática.", error));
  }

  async function loadPublishedConfig() {
    try {
      if (window.RDCPublicData) return await window.RDCPublicData.json("/site-config.json");
      const response = await fetch(`/site-config.json?v=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) return null;
      const config = await response.json();
      return config && typeof config === "object" ? config : null;
    } catch {
      return null;
    }
  }

  function sameClubConfig(config, url, enabled) {
    return String(config?.whatsappClubUrl || "").trim() === url
      && (config?.whatsappClubEnabled !== false) === enabled;
  }

  function trackClubClick(place) {
    try { window.gtag?.("event", "join_whatsapp_club", { placement: place }); } catch {}
    try {
      if (typeof window.registrarMetricaComercial === "function") {
        window.registrarMetricaComercial("clique_clube_whatsapp", { id: "clube", titulo: "Clube de Ofertas" }, "whatsapp");
      }
    } catch {}
  }

  function renderClub(config) {
    const url = String(config?.whatsappClubUrl || "").trim();
    if (config?.whatsappClubEnabled === false || !validWhatsAppUrl(url) || document.querySelector("[data-whatsapp-club]")) return;
    const section = document.createElement("section");
    section.className = "club-whatsapp";
    section.dataset.whatsappClub = "section";
    section.innerHTML = `<div><h2>💚 Clube de Ofertas no WhatsApp</h2><p>Receba somente as promoções mais fortes, cupons e ofertas relâmpago verificadas pelo Ranking da Compra.</p></div><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer" data-club-place="section">Entrar gratuitamente</a>`;
    if(window.RDCInformational?.enabled){section.querySelector('h2').textContent='💚 Novidades e guias no WhatsApp';section.querySelector('p').textContent='Acompanhe novos produtos, comparativos e cuidados para escolher. Confira sempre as condições diretamente na loja parceira.';}
    const isProductPage = /\/produto\//.test(location.pathname);
    if (isProductPage) document.body.classList.add("product-detail-page");
    const footer = document.querySelector("footer");
    if (footer) footer.insertAdjacentElement("beforebegin", section);
    else document.body.appendChild(section);
    const floating = document.createElement("a");
    floating.className = "club-floating";
    floating.dataset.whatsappClub = "floating";
    floating.dataset.clubPlace = "floating";
    floating.href = url;
    floating.target = "_blank";
    floating.rel = "noopener noreferrer";
    floating.setAttribute("aria-label", "WhatsApp: receber ofertas");
    floating.innerHTML = '<span aria-hidden="true">WhatsApp</span><span class="club-floating-detail" aria-hidden="true"> · receber ofertas</span>';
    document.body.appendChild(floating);
    const close = document.createElement("button");
    close.type = "button";
    close.className = "club-floating-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Ocultar atalho do WhatsApp nesta visita");
    const hideFloating = () => { floating.hidden = true; close.hidden = true; };
    try { if (sessionStorage.getItem("rdc-hide-whatsapp") === "1") hideFloating(); } catch {}
    close.addEventListener("click", () => { hideFloating(); try { sessionStorage.setItem("rdc-hide-whatsapp", "1"); } catch {} });
    document.body.appendChild(close);
    document.querySelectorAll("[data-club-place]").forEach(link => link.addEventListener("click", () => trackClubClick(link.dataset.clubPlace)));
  }

  async function renderAdmin() {
    if (!/dashboard\.html$/i.test(location.pathname) || document.getElementById("growth-admin")) return false;
    const logout = [...document.querySelectorAll("button,a")].find(el => /sair do sistema/i.test(el.textContent || ""));
    if (!logout) return false;
    const container = document.createElement("section");
    container.id = "growth-admin";
    container.className = "growth-admin";
    container.innerHTML = `
      <h2>💚 Clube de Ofertas no WhatsApp</h2>
      <p>Cole o link de convite do seu canal ou grupo. Depois de salvar, o convite aparecerá automaticamente na vitrine.</p>
      <label for="growth-whatsapp-url">Link de convite do WhatsApp</label>
      <input id="growth-whatsapp-url" type="url" inputmode="url" placeholder="https://whatsapp.com/channel/... ou https://chat.whatsapp.com/...">
      <div class="growth-row"><label><input id="growth-whatsapp-enabled" type="checkbox" checked> Exibir o Clube na vitrine</label></div>
      <div class="growth-row"><button id="growth-whatsapp-save" type="button">Salvar Clube de Ofertas</button><a id="growth-whatsapp-test" href="#" target="_blank" rel="noopener noreferrer">Testar link</a></div>
      <p class="growth-admin-status" id="growth-admin-status" role="status" aria-live="polite"></p>
      <div class="showcase-admin">
        <h2>🎥 Vídeos no site</h2>
        <p>Use somente links do YouTube. O site guarda os vídeos no YouTube e salva apenas os links, sem ocupar armazenamento do Firebase.</p>
        <div hidden data-legacy-promotion-editor><label for="growth-promotion-title">Título da seção de promoções</label>
        <input id="growth-promotion-title" type="text" maxlength="75" placeholder="${PROMOTION_TITLE_DEFAULT}">
        <div class="promotion-suggestions" aria-label="Sugestões de títulos">${PROMOTION_TITLE_SUGGESTIONS.map(title => `<button type="button" data-promotion-suggestion="${escapeHtml(title)}">${escapeHtml(title)}</button>`).join("")}</div>
        <div class="promotion-ai-box">
          <p><b>✨ Sugestão conforme as ofertas atuais</b><br>A IA pesquisa formas de busca relacionadas aos produtos que estão publicados e você escolhe o título antes de salvar.</p>
          <button id="growth-promotion-ai" type="button">Pesquisar e sugerir títulos com IA</button>
          <div class="promotion-ai-results" id="growth-promotion-ai-results"></div>
          <div class="promotion-ai-sources" id="growth-promotion-ai-sources"></div>
          <div class="promotion-ai-google" id="growth-promotion-ai-google"></div>
        </div>
        </div><p>Para escolher produtos, rankings e o título permanente, use <a href="#best-choices-dashboard">Melhores escolhas</a> na Central.</p><label for="growth-youtube-title">Título da pequena vitrine de vídeos</label>
        <input id="growth-youtube-title" type="text" maxlength="80" placeholder="Vídeos do Ranki: produtos em destaque">
        <p class="showcase-admin-help"><b>Cadastre de 3 a 20 vídeos.</b> Em cada linha, cole o vídeo do YouTube e a página exata do produto correspondente. O cartão com foto, nome e acesso à ficha informativa será criado automaticamente sobre o vídeo.</p>
        <div id="growth-youtube-items" class="video-pair-list" aria-label="Vídeos e produtos correspondentes"></div>
        <button id="growth-youtube-add" type="button">+ Adicionar outro vídeo</button>
        <div class="growth-row"><label><input id="growth-youtube-enabled" type="checkbox"> Exibir e reproduzir a sequência automaticamente na vitrine</label></div>
        <div class="growth-row"><button id="growth-showcase-save" type="button">Salvar vídeos e título SEO</button><a href="/" target="_blank" rel="noopener noreferrer">Abrir a vitrine</a></div>
        <p class="growth-admin-status" id="growth-showcase-status" role="status" aria-live="polite"></p>
      </div>
      <div id="ambient-music-admin" class="showcase-admin"></div>
      <div class="seasonal-admin">
        <h2>🎨 Temas para datas comemorativas</h2>
        <p>Deixe a vitrine com uma campanha especial sem alterar produtos, links ou configurações importantes.</p>
        <div class="seasonal-admin-grid">
          <div><label for="seasonal-mode">Funcionamento</label><select id="seasonal-mode"><option value="off">Desativado — tema normal</option><option value="manual">Manual — eu escolho o tema</option><option value="auto">Automático — seguir o calendário</option></select></div>
          <div><label for="seasonal-theme">Tema para visualizar ou ativar</label><select id="seasonal-theme">${themeOptions()}</select></div>
          <div><label for="seasonal-start">Começar em (opcional)</label><input id="seasonal-start" type="date"></div>
          <div><label for="seasonal-end">Encerrar em (opcional)</label><input id="seasonal-end" type="date"></div>
        </div>
        <p class="seasonal-admin-help">No modo automático, o site escolhe a campanha comercial adequada e a remove sozinho ao terminar. No modo manual, as datas vazias mantêm o tema ativo até você desligar.</p>
        <div class="seasonal-preview" id="seasonal-preview" aria-live="polite"></div>
        <div class="seasonal-admin-actions"><button id="seasonal-save" type="button">Salvar tema da vitrine</button><a id="seasonal-open-preview" href="/" target="_blank" rel="noopener noreferrer">Abrir prévia completa</a></div>
        <p class="seasonal-status" id="seasonal-status" role="status" aria-live="polite"></p>
        <div class="gift-admin">
          <h3>🎁 Guia de presentes desta data</h3>
          <p>A página de presentes tem endereço próprio e usa os produtos cadastrados. Escolha o tema acima para editar o título daquele guia.</p>
          <label for="gift-guide-title">Título do guia para as buscas</label>
          <input id="gift-guide-title" type="text" maxlength="85" autocomplete="off">
          <div class="seasonal-admin-actions"><button id="gift-guide-ai" type="button">Sugerir títulos com IA</button><button id="gift-guide-save" type="button">Salvar título do guia</button><a id="gift-guide-open" href="/presentes/" target="_blank" rel="noopener noreferrer">Abrir guia</a></div>
          <div class="promotion-ai-results" id="gift-guide-suggestions"></div>
          <p class="seasonal-status" id="gift-guide-status" role="status" aria-live="polite"></p>
          <p class="seasonal-admin-help">Depois de salvar, use <a href="https://github.com/informatica-byte/RankingDaCompra/actions/workflows/update-sitemap.yml" target="_blank" rel="noopener noreferrer">Criar páginas agora</a> para publicar a mudança. Use um título informativo que descreva a seleção, sem prometer descontos ou valores.</p>
        </div>
      </div>`;
    const anchor = logout?.closest("section,div") || document.querySelector("main") || document.body;
    if (logout?.parentNode) logout.parentNode.insertBefore(container, logout);
    else anchor.appendChild(container);

    const input = container.querySelector("#growth-whatsapp-url");
    const enabled = container.querySelector("#growth-whatsapp-enabled");
    const test = container.querySelector("#growth-whatsapp-test");
    const status = container.querySelector("#growth-admin-status");
    const config = await loadConfig();
    window.RDCAmbientMusicAdmin?.mount(container.querySelector('#ambient-music-admin'),{config,
      save:async settings=>{
        if(typeof db==='undefined'||typeof auth==='undefined'||!auth.currentUser)throw Error('Sessão administrativa encerrada.');
        await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC).set(settings,{merge:true});
        updateCachedConfig(settings);
      }});
    input.value = config?.whatsappClubUrl || "";
    enabled.checked = config?.whatsappClubEnabled !== false;
    test.href = validWhatsAppUrl(input.value) ? input.value : "#";
    input.addEventListener("input", () => { test.href = validWhatsAppUrl(input.value) ? input.value : "#"; });
    const promotionTitle = container.querySelector("#growth-promotion-title");
    const promotionAiButton = container.querySelector("#growth-promotion-ai");
    const promotionAiResults = container.querySelector("#growth-promotion-ai-results");
    const promotionAiSources = container.querySelector("#growth-promotion-ai-sources");
    const promotionAiGoogle = container.querySelector("#growth-promotion-ai-google");
    const youtubeTitle = container.querySelector("#growth-youtube-title");
    const youtubeItems = container.querySelector("#growth-youtube-items");
    const youtubeAdd = container.querySelector("#growth-youtube-add");
    const youtubeEnabled = container.querySelector("#growth-youtube-enabled");
    const showcaseStatus = container.querySelector("#growth-showcase-status");
    promotionTitle.value = safePromotionTitle(config?.promotionSeoTitle) || PROMOTION_TITLE_DEFAULT;
    youtubeTitle.value = repairPortugueseText(config?.youtubeShowcaseTitle || "Vídeos do Ranki: produtos em destaque").slice(0, 80);
    renderYoutubePairFields(youtubeItems, youtubeShowcaseItems(config?.youtubeShowcaseItems, config?.youtubeShowcaseLinks));
    youtubeEnabled.checked = config?.youtubeShowcaseEnabled === true;
    youtubeAdd.addEventListener("click", () => {
      const rows = youtubeItems.querySelectorAll("[data-youtube-pair]");
      if (rows.length >= 20) {
        showcaseStatus.textContent = "O limite da vitrine é de 20 vídeos.";
        return;
      }
      youtubeItems.insertAdjacentHTML("beforeend", youtubePairRow(rows.length));
      youtubeItems.querySelectorAll("[data-remove-youtube-pair]").forEach(button => { button.hidden = false; });
      youtubeItems.querySelector("[data-youtube-pair]:last-child [data-youtube-url]")?.focus();
    });
    youtubeItems.addEventListener("click", event => {
      const remove = event.target.closest("[data-remove-youtube-pair]");
      if (!remove) return;
      const rows = youtubeItems.querySelectorAll("[data-youtube-pair]");
      if (rows.length <= 3) {
        showcaseStatus.textContent = "Mantenha pelo menos três espaços para a vitrine.";
        return;
      }
      const removedRow = remove.closest("[data-youtube-pair]");
      const remaining = youtubePairEntries(youtubeItems).filter(item => item.row !== removedRow);
      renderYoutubePairFields(youtubeItems, remaining.map(({ youtubeUrl, productUrl }) => ({ youtubeUrl, productUrl })));
    });
    container.querySelectorAll("[data-promotion-suggestion]").forEach(button => button.addEventListener("click", () => {
      promotionTitle.value = button.dataset.promotionSuggestion || PROMOTION_TITLE_DEFAULT;
    }));
    promotionAiResults.addEventListener("click", event => {
      const button = event.target.closest("[data-ai-promotion-title]");
      if (!button) return;
      promotionTitle.value = button.dataset.aiPromotionTitle || PROMOTION_TITLE_DEFAULT;
      promotionTitle.focus();
      showcaseStatus.textContent = "✓ Sugestão escolhida. Revise e clique em Salvar vídeos e título SEO.";
    });
    const renderPromotionAiResult = result => {
      promotionAiResults.innerHTML = result.sugestoes.map(item => `<button type="button" data-ai-promotion-title="${escapeHtml(item.titulo)}"><strong>${escapeHtml(item.titulo)}</strong><small>${escapeHtml(item.motivo || "Título alinhado às ofertas publicadas.")}${item.consulta ? ` · Busca considerada: ${escapeHtml(item.consulta)}` : ""}</small></button>`).join("");
      const sources = Array.isArray(result.fontes) ? result.fontes : [];
      promotionAiSources.innerHTML = sources.length ? `<b>Fontes da pesquisa:</b> ${sources.map(source => `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.titulo)}</a>`).join(" · ")}` : (result.modo === "local" ? "Sugestões de segurança criadas somente com os produtos e preços publicados no site." : "A IA analisou os produtos publicados e não retornou fontes externas nesta tentativa.");
      if (result.pesquisaHtml) promotionAiGoogle.innerHTML = result.pesquisaHtml;
    };
    promotionAiButton.addEventListener("click", async () => {
      const original = promotionAiButton.textContent;
      let offers = [];
      promotionAiButton.disabled = true;
      promotionAiButton.textContent = "IA pesquisando no Google...";
      promotionAiResults.innerHTML = "";
      promotionAiSources.textContent = "";
      promotionAiGoogle.innerHTML = "";
      showcaseStatus.textContent = "Analisando somente as promoções ativas; nenhuma alteração será salva automaticamente.";
      try {
        offers = typeof window.obterOfertasAtivasParaTitulo === "function" ? window.obterOfertasAtivasParaTitulo() : [];
        if (!offers.length) throw new Error("Não há promoções válidas carregadas. Publique ou atualize as ofertas e tente novamente.");
        if (typeof window.sugerirTitulosPromocaoIA !== "function") throw new Error("A IA ainda está carregando. Aguarde alguns segundos e tente novamente.");
        const result = await window.sugerirTitulosPromocaoIA(offers);
        renderPromotionAiResult(result);
        showcaseStatus.textContent = "✓ Sugestões prontas. Escolha uma, revise e salve. Nada foi publicado automaticamente.";
      } catch (error) {
        console.warn("A pesquisa por IA ficou indisponível; usando sugestões locais seguras.", error);
        const fallback = promotionFallbackSuggestions(offers);
        if (fallback.sugestoes.length) {
          renderPromotionAiResult(fallback);
          showcaseStatus.textContent = "⚠ A pesquisa da IA atingiu o limite temporário. Preparei sugestões seguras com as ofertas ativas; escolha, revise e salve normalmente.";
        } else {
          showcaseStatus.textContent = "Não foi possível sugerir agora. O título atual foi preservado; confirme se existem promoções válidas publicadas.";
        }
      } finally {
        promotionAiButton.disabled = false;
        promotionAiButton.textContent = original;
      }
    });
    const seasonalMode = container.querySelector("#seasonal-mode");
    const seasonalTheme = container.querySelector("#seasonal-theme");
    const seasonalStart = container.querySelector("#seasonal-start");
    const seasonalEnd = container.querySelector("#seasonal-end");
    const seasonalPreviewLink = container.querySelector("#seasonal-open-preview");
    const seasonalStatus = container.querySelector("#seasonal-status");
    const giftTitle = container.querySelector("#gift-guide-title");
    const giftSuggestions = container.querySelector("#gift-guide-suggestions");
    const giftStatus = container.querySelector("#gift-guide-status");
    const giftOpen = container.querySelector("#gift-guide-open");
    seasonalMode.value = ["off", "manual", "auto"].includes(config?.seasonalThemeMode) ? config.seasonalThemeMode : "off";
    seasonalTheme.value = SEASONAL_THEMES[config?.seasonalThemeId] ? config.seasonalThemeId : "natal";
    seasonalStart.value = String(config?.seasonalThemeStart || "");
    seasonalEnd.value = String(config?.seasonalThemeEnd || "");
    const refreshThemeControls = () => {
      const manual = seasonalMode.value === "manual";
      seasonalStart.disabled = !manual;
      seasonalEnd.disabled = !manual;
      renderThemePreview(container, seasonalTheme.value);
      seasonalPreviewLink.href = `/?tema-preview=${encodeURIComponent(seasonalTheme.value)}`;
      const guide = GIFT_GUIDES[seasonalTheme.value] || GIFT_GUIDES.natal;
      const key = `giftGuideTitle_${seasonalTheme.value.replaceAll("-", "_")}`;
      giftTitle.value = String(state.config?.[key] || guide[1]);
      giftOpen.href = `/presentes/${guide[0]}.html`;
      giftSuggestions.replaceChildren();
      giftStatus.textContent = "";
    };
    seasonalMode.addEventListener("change", refreshThemeControls);
    seasonalTheme.addEventListener("change", refreshThemeControls);
    refreshThemeControls();
    giftSuggestions.addEventListener("click", event => {
      const button = event.target.closest("[data-gift-title]");
      if (button) giftTitle.value = button.dataset.giftTitle || giftTitle.value;
    });
    container.querySelector("#gift-guide-ai").addEventListener("click", async event => {
      const button = event.currentTarget;
      const themeId = seasonalTheme.value;
      const themeName = SEASONAL_THEMES[themeId]?.name || "Data especial";
      const products = window.obterProdutosParaGuia?.(themeId) || [];
      giftSuggestions.replaceChildren();
      button.disabled = true;
      giftStatus.textContent = "Buscando sugestões para os produtos cadastrados; nenhum título será salvo automaticamente.";
      try {
        if (!products.length) throw new Error("Aguarde os produtos carregarem no painel e tente novamente.");
        if (!window.sugerirTitulosPresentesIA) throw new Error("A IA ainda não carregou.");
        const result = await window.sugerirTitulosPresentesIA({ themeName, products });
        giftSuggestions.innerHTML = result.sugestoes.map(item => `<button type="button" data-gift-title="${escapeHtml(item.titulo)}"><strong>${escapeHtml(item.titulo)}</strong><small>${escapeHtml(item.motivo || "Título ligado aos produtos existentes.")}</small></button>`).join("");
        giftStatus.textContent = "Sugestões prontas. Escolha uma, revise e salve.";
      } catch (error) {
        const fallback = GIFT_GUIDES[themeId]?.[1] || "Guias de presentes para datas especiais";
        giftSuggestions.innerHTML = `<button type="button" data-gift-title="${escapeHtml(fallback)}"><strong>${escapeHtml(fallback)}</strong><small>Sugestão local segura; a pesquisa da IA não ficou disponível.</small></button>`;
        giftStatus.textContent = `A IA não concluiu (${String(error?.message || "indisponível").slice(0, 100)}). O título atual foi preservado.`;
      } finally { button.disabled = false; }
    });
    container.querySelector("#gift-guide-save").addEventListener("click", async event => {
      const button = event.currentTarget;
      const themeId = seasonalTheme.value;
      const themeName = SEASONAL_THEMES[themeId]?.name || "";
      const title = repairPortugueseText(giftTitle.value).replace(/[<>]/g, "").replace(/\s+/g, " ").trim();
      const normalized = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      if (title.length < 25 || title.length > 85 || !normalized(title).includes(normalized(themeName))) {
        giftStatus.textContent = `Use um título entre 25 e 85 caracteres que mencione ${themeName}.`;
        giftTitle.focus();
        return;
      }
      if (typeof db === "undefined" || (typeof auth !== "undefined" && !auth.currentUser)) {
        giftStatus.textContent = "Entre novamente no painel antes de salvar.";
        return;
      }
      button.disabled = true;
      giftStatus.textContent = "Salvando título do guia...";
      try {
        const key = `giftGuideTitle_${themeId.replaceAll("-", "_")}`;
        const settings = { [key]: title, giftGuideUpdatedAt: firebase.firestore.FieldValue.serverTimestamp() };
        await db.collection("produtos").doc(".site-theme").set(settings, { merge: true });
        updateCachedConfig({ [key]: title });
        giftStatus.textContent = "Título salvo. Use Criar páginas agora para publicar o guia informativo.";
      } catch (error) {
        giftStatus.textContent = `Não foi possível salvar (${String(error?.code || error?.message || "erro").slice(0, 90)}). A página atual foi preservada.`;
      } finally { button.disabled = false; }
    });
    container.querySelector("#growth-whatsapp-save").addEventListener("click", async event => {
      const button = event.currentTarget;
      const value = input.value.trim();
      if (value && !validWhatsAppUrl(value)) {
        status.textContent = "Use um link oficial do WhatsApp: whatsapp.com, chat.whatsapp.com ou wa.me.";
        return;
      }
      if (typeof db === "undefined") {
        status.textContent = "O banco de dados ainda não carregou. Atualize o painel e tente novamente.";
        return;
      }
      button.disabled = true;
      status.textContent = "Salvando...";
      try {
        if (typeof auth !== "undefined" && !auth.currentUser) {
          throw Object.assign(new Error("Sessão administrativa não encontrada."), { code: "auth/no-current-user" });
        }
        await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC).set({
          whatsappClubUrl: value,
          whatsappClubEnabled: enabled.checked,
          whatsappClubUpdatedAt: typeof firebase !== "undefined" ? firebase.firestore.FieldValue.serverTimestamp() : new Date()
        }, { merge: true });
        updateCachedConfig({ whatsappClubUrl: value, whatsappClubEnabled: enabled.checked });
        status.textContent = value ? "✓ Clube salvo no painel. Use Criar páginas agora para publicar o convite na vitrine." : "✓ Configuração salva no painel. Publique a vitrine para atualizar o site.";
      } catch (error) {
        console.error(error);
        const publishedConfig = await loadPublishedConfig();
        if (sameClubConfig(publishedConfig, value, enabled.checked)) {
          updateCachedConfig(publishedConfig);
          status.textContent = "✓ Clube já está publicado e ativo na vitrine.";
        } else {
          const code = String(error?.code || "").replace(/^firestore\//, "");
          status.textContent = code === "permission-denied"
            ? "O Firebase recusou a alteração. O convite que já está publicado continua ativo."
            : code === "auth/no-current-user"
              ? "Sua sessão expirou. Saia do painel, entre novamente e tente salvar."
              : `Não foi possível salvar${code ? ` (${code})` : ""}. O convite publicado continua protegido.`;
        }
      } finally { button.disabled = false; }
    });
    container.querySelector("#growth-showcase-save").addEventListener("click", async event => {
      const button = event.currentTarget;
      const seoTitle = safePromotionTitle(promotionTitle.value);
      const entries = youtubePairEntries(youtubeItems);
      const items = youtubeShowcaseItems(entries, [], 20);
      const links = items.map(item => item.youtubeUrl);
      const showVideos = youtubeEnabled.checked;
      const videosTitle = repairPortugueseText(youtubeTitle.value).replace(/[<>]/g, "").trim().slice(0, 80);
      if (!seoTitle && !document.getElementById("best-choices-dashboard")) {
        showcaseStatus.textContent = "Use um título entre 20 e 75 caracteres contendo oferta, promoção, achado, preço ou desconto.";
        promotionTitle.focus();
        return;
      }
      const titleOffers = typeof window.obterOfertasAtivasParaTitulo === 'function' ? window.obterOfertasAtivasParaTitulo() : [];
      const titleCheck = window.RDCPromotionTitle?.check(seoTitle, titleOffers);
      if (titleCheck && !titleCheck.valid && !document.getElementById("best-choices-dashboard")) {
        showcaseStatus.textContent = titleCheck.reason + ' Escolha um título neutro ou ajuste a seleção. O título anterior foi preservado.';
        promotionTitle.focus();
        return;
      }
      if (showVideos && (entries.length < 3 || entries.length > 20)) {
        showcaseStatus.textContent = "Para ativar a vitrine, informe de 3 a 20 linhas com links válidos e diferentes do YouTube.";
        (entries[0]?.row.querySelector("[data-youtube-url]") || youtubeItems.querySelector("[data-youtube-url]"))?.focus();
        return;
      }
      if (showVideos && entries.some(item => !youtubeVideoId(item.youtubeUrl) || !rankingProductUrl(item.productUrl))) {
        showcaseStatus.textContent = "Confira os campos: cada vídeo precisa de um link válido do YouTube e da página correspondente no Ranking da Compra.";
        const invalid = entries.find(item => !youtubeVideoId(item.youtubeUrl) || !rankingProductUrl(item.productUrl));
        (youtubeVideoId(invalid?.youtubeUrl) ? invalid?.row.querySelector("[data-product-url]") : invalid?.row.querySelector("[data-youtube-url]"))?.focus();
        return;
      }
      if (showVideos && entries.length !== items.length) {
        showcaseStatus.textContent = "Existe um vídeo repetido. Cada link do YouTube pode aparecer somente uma vez.";
        entries[0]?.row.querySelector("[data-youtube-url]")?.focus();
        return;
      }
      if (typeof db === "undefined" || (typeof auth !== "undefined" && !auth.currentUser)) {
        showcaseStatus.textContent = "Sua sessão não está pronta. Entre novamente no painel e tente salvar.";
        return;
      }
      button.disabled = true;
      showcaseStatus.textContent = "Salvando sem enviar arquivos de vídeo ao Firebase...";
      try {
        const settings = {
          ...(document.getElementById("best-choices-dashboard") ? {} : {promotionSeoTitle: seoTitle}),
          youtubeShowcaseTitle: videosTitle || "Vídeos do Ranki: produtos em destaque",
          youtubeShowcaseLinks: links,
          youtubeShowcaseItems: items.map(item => ({ youtubeUrl: item.youtubeUrl, productUrl: item.productUrl })),
          youtubeShowcaseEnabled: showVideos,
          showcaseUpdatedAt: typeof firebase !== "undefined" ? firebase.firestore.FieldValue.serverTimestamp() : new Date()
        };
        await db.collection(CONFIG_COLLECTION).doc(CONFIG_DOC).set(settings, { merge: true });
        updateCachedConfig(settings);
        renderYoutubePairFields(youtubeItems, items);
        showcaseStatus.textContent = showVideos
          ? `✓ Sequência com ${links.length} vídeos salva no painel. Publique a vitrine para atualizar o site. Nenhum vídeo foi armazenado no Firebase.`
          : "✓ Título salvo no painel. Publique a vitrine para atualizar o site. Os vídeos continuam desativados até informar e ativar de 3 a 20 links.";
      } catch (error) {
        console.error(error);
        showcaseStatus.textContent = String(error?.code || "").includes("permission-denied")
          ? "O Firebase recusou a alteração. Confirme seu login administrativo."
          : "Não foi possível salvar agora. A configuração anterior foi preservada.";
      } finally { button.disabled = false; }
    });
    container.querySelector("#seasonal-save").addEventListener("click", async event => {
      const button = event.currentTarget;
      const mode = seasonalMode.value;
      const themeId = seasonalTheme.value;
      const start = seasonalStart.value;
      const end = seasonalEnd.value;
      if (mode === "manual" && start && end && start > end) {
        seasonalStatus.textContent = "A data de encerramento precisa ser igual ou posterior à data inicial.";
        return;
      }
      if (typeof db === "undefined" || (typeof auth !== "undefined" && !auth.currentUser)) {
        seasonalStatus.textContent = "Sua sessão não está pronta. Entre novamente no painel e tente salvar.";
        return;
      }
      button.disabled = true;
      seasonalStatus.textContent = "Salvando o tema...";
      try {
        const settings = {
          seasonalThemeMode: mode,
          seasonalThemeId: themeId,
          seasonalThemeStart: mode === "manual" ? start : "",
          seasonalThemeEnd: mode === "manual" ? end : "",
          seasonalThemeUpdatedAt: typeof firebase !== "undefined" ? firebase.firestore.FieldValue.serverTimestamp() : new Date()
        };
        await db.collection("produtos").doc(".site-theme").set({
          ...settings,
          sistema: true,
          tipo: "configuracao_tema"
        }, { merge: true });
        updateCachedConfig(settings);
        const activeId = configuredThemeId(state.config);
        seasonalStatus.textContent = mode === "off"
          ? "✓ Tema normal restaurado na vitrine."
          : mode === "auto"
            ? `✓ Calendário automático ativado${activeId ? ` — ${SEASONAL_THEMES[activeId].name} está em exibição.` : ". Nenhuma campanha está na data de exibição hoje."}`
            : `✓ Tema ${SEASONAL_THEMES[themeId].name} salvo${activeId ? " e ativo na vitrine." : " para o período informado."}`;
        seasonalStatus.textContent += ' Use Criar páginas agora para publicar o tema no site.';
      } catch (error) {
        console.error(error);
        seasonalStatus.textContent = String(error?.code || "").includes("permission-denied")
          ? "O Firebase recusou a alteração. Confirme seu login administrativo."
          : "Não foi possível salvar agora. A configuração anterior foi preservada.";
      } finally {
        button.disabled = false;
      }
    });
    await setupWeeklyRankingAdmin(container);
    return true;
  }


  const WEEKLY_COMPARISON_DOC = "ranking-semanal";
  let weeklyRankingDraft = null;

  function weeklyMondayKey(date = new Date()) {
    const local = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(date);
    const monday = new Date(local + "T12:00:00Z");
    const weekday = monday.getUTCDay() || 7;
    monday.setUTCDate(monday.getUTCDate() - weekday + 1);
    return monday.toISOString().slice(0, 10);
  }

  function weeklyValidUntil(weekStart) {
    const end = new Date(String(weekStart) + "T12:00:00Z");
    end.setUTCDate(end.getUTCDate() + 6);
    return end.toISOString().slice(0, 10);
  }

  function weeklyTextList(value, limit = 3) {
    const items = Array.isArray(value) ? value : String(value || "").split(/\n|;|\|/);
    return items.map(item => repairPortugueseText(item)).filter(item => item.length >= 8).slice(0, limit);
  }

  function weeklyProductPrice(product) {
    return window.RDCWeeklyComparisonSafety.productPrice(product);
  }

  function weeklyProductUrl(product) {
    const direct = String(product.productUrl || product.paginaUrl || "").trim();
    if (/^https:\/\/rankingdacompra\.com\.br\/produto\//i.test(direct)) return direct;
    return SITE + "/produto/" + encodeURIComponent(String(product.id)) + "-20260810-1.html";
  }

  function weeklyProductImage(product) {
    const value = String(product.foto || product.imagem || product.image || "").trim();
    try {
      const url = new URL(value, location.origin);
      return url.protocol === "https:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function weeklyProductEligible(product) {
    return product && product.sistema !== true && product.disponivel !== false
      && String(product.titulo || "").trim() && weeklyProductPrice(product) > 0
      && weeklyProductImage(product) && String(product.linkAfiliado || product.link || "").trim();
  }

  function weeklyMetricKind(metric) {
    const type = String(metric?.tipo || "");
    const channel = String(metric?.canal || "");
    if (type === "clique_secao" && channel.startsWith("view:")) return "visualizacao_produto";
    if (["clique_oferta", "compartilhamento", "clique_secao", "visualizacao_produto"].includes(type)) return type;
    const legacy = String(metric?.origem || "").split(":");
    return legacy[0] === "evento" ? String(legacy[1] || "") : type;
  }

  function weeklyMetricProductId(metric) {
    const direct = String(metric?.produtoId || "");
    if (direct) return direct;
    const legacy = String(metric?.origem || "").split(":");
    return legacy[0] === "evento" ? String(legacy[2] || "") : "";
  }

  function weeklyMetricChannel(metric) {
    const direct = String(metric?.canal || "");
    if (direct) return direct.replace(/^view:/, "") || "direto";
    const legacy = String(metric?.origem || "").split(":");
    return legacy[0] === "evento" ? String(legacy[3] || "site") : "direto";
  }

  function weeklyUniqueMetrics(metrics) {
    const unique = new Map();
    metrics.forEach((metric, index) => {
      const normalized = {
        ...metric,
        tipo: weeklyMetricKind(metric),
        produtoId: weeklyMetricProductId(metric),
        canal: weeklyMetricChannel(metric)
      };
      const identity = String(metric?.id || metric?.eventoId || metric?.eventId || `anonymous:${index}`);
      if (!unique.has(identity)) unique.set(identity, normalized);
    });
    return [...unique.values()];
  }

  function weeklyNormalize(value) {
    return repairPortugueseText(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  }

  function weeklyClamp(value, min = 0, max = 100) {
    return Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
  }

  function weeklyScoreProducts(items) {
    const normalized = items.map(item => ({
      ...item,
      preco: numberPrice(item.preco ?? item.price),
      nota: numberPrice(item.nota ?? item.rating),
      clicks: Math.max(0, Number(item.clicks ?? item.cliques) || 0),
      views: Math.max(0, Number(item.views ?? item.visitas) || 0),
      pros: window.RDCWeeklyComparisonSafety.specificEvidence(weeklyTextList(item.pros || item.pontosPositivos), item.titulo),
      cons: window.RDCWeeklyComparisonSafety.specificEvidence(weeklyTextList(item.cons || item.pontosNegativos), item.titulo)
    }));
    const prices = normalized.map(item => item.preco).filter(value => value > 0);
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const averagePrice = prices.reduce((total, value) => total + value, 0) / Math.max(1, prices.length);
    const maxDemand = Math.max(0, ...normalized.map(item => window.RDCWeeklyComparisonSafety.demandValue(item)));
    const demandSample = window.RDCWeeklyComparisonSafety.demandSample(normalized);
    const ranked = normalized.map(item => {
      const priceRange = maxPrice - minPrice;
      const relativePrice = item.preco > 0
        ? (priceRange > 0 ? 100 - ((item.preco - minPrice) / priceRange) * 45 : 100)
        : 0;
      const ratingEvidence = window.RDCWeeklyComparisonSafety.ratingEvidence(item);
      const rating = ratingEvidence.verified ? weeklyClamp((ratingEvidence.value / 5) * 100) : 55;
      const demand = window.RDCWeeklyComparisonSafety.demandScore(item.clicks, item.views, maxDemand, demandSample);
      const evidence = weeklyClamp(item.pros.length * 12 + item.cons.length * 10);
      // Índice de organização cadastral: preço não mede desempenho nem custo-benefício.
      const total = relativePrice * 0.35 + rating * 0.30 + demand * 0.15 + evidence * 0.20;
      return {
        ...item,
        avaliacaoVerificada: ratingEvidence.verified,
        amostraInteresse: demandSample,
        scoreTotal: Number((total / 10).toFixed(1)),
        criterios: {
          custoBeneficio: Number((relativePrice / 10).toFixed(1)), // Alias legado de preço relativo.
          avaliacao: Number((rating / 10).toFixed(1)),
          interesse: Number((demand / 10).toFixed(1)),
          evidencia: Number((evidence / 10).toFixed(1))
        }
      };
    }).sort((a, b) => b.scoreTotal - a.scoreTotal || a.preco - b.preco);
    return ranked.map((item, index, group) => {
      const position = index + 1;
      const previous = group[index - 1] || null;
      return { ...item, position, motivo: weeklyReason(item, position, { averagePrice, previous }) };
    });
  }

  function weeklyReason(item, position, context = {}) {
    const price = numberPrice(item.preco ?? item.price);
    const average = numberPrice(context.averagePrice);
    const difference = average > 0 ? Math.round(Math.abs(price - average) / average * 100) : 0;
    const priceFact = price > 0 && average > 0
      ? (price <= average ? difference + "% abaixo da média da seleção" : difference + "% acima da média da seleção")
      : "preço ainda sujeito a confirmação";
    const ratingFact = item.avaliacaoVerificada
      ? "avaliação com fonte e quantidade documentadas"
      : "sem fonte e quantidade documentadas; contribuição neutra no índice";
    const demandFact = item.amostraInteresse >= 20
      ? "Interações no site: " + item.clicks + " clique(s) em Comprar e " + item.views + " visualização(ões) em 7 dias; não comprovam vendas"
      : "Amostra inferior a 20 interações ponderadas na seleção; interesse mantido neutro";
    const mainPro = item.pros[0] || "ficha com os dados comparáveis disponíveis";
    const mainCon = item.cons[0] || "faltam detalhes adicionais para uma conclusão mais ampla";
    const placement = "Opção " + position + " da seleção. A ordem usa um índice cadastral, não testes ou uma classificação de qualidade.";
    return placement + " Preço: " + priceFact + ". Avaliação: " + ratingFact + ". " + demandFact
      + ". Destaque: " + mainPro + ". Atenção: " + mainCon + ".";
  }

  function weeklyHighlights(products) {
    if (!products.length) return [];
    const byPrice = products.filter(item => numberPrice(item.preco) > 0)
      .sort((a, b) => numberPrice(a.preco) - numberPrice(b.preco));
    const demandValue = window.RDCWeeklyComparisonSafety.demandValue;
    const demandSample = window.RDCWeeklyComparisonSafety.demandSample(products);
    const byDemand = products.slice().sort((a, b) => demandValue(b) - demandValue(a));
    const highlights = [
      { icon: "💰", label: "Menor preço registrado", item: byPrice[0], detail: byPrice[0] ? brl.format(numberPrice(byPrice[0].preco)) + " · confira o atual" : "Preço a confirmar" }
    ];
    if (demandSample >= 20 && byDemand[0] && demandValue(byDemand[0]) > 0) {
      highlights.push({
        icon: "📊", label: "Mais interações nesta seleção", item: byDemand[0],
        detail: Number(byDemand[0].clicks || 0) + " clique(s) e " + Number(byDemand[0].views || 0) + " visualização(ões)"
      });
    }
    const unique = new Map();
    for (const highlight of highlights.filter(entry => entry.item)) {
      const id = String(highlight.item.id);
      const previous = unique.get(id);
      if (previous) {
        previous.detail += " · também: " + highlight.label.toLowerCase();
      } else {
        unique.set(id, { ...highlight });
      }
    }
    return [...unique.values()];
  }

  function weeklyApplyAIAnalysis(draft, result) {
    const summary = repairPortugueseText(String(result?.resumoGeral || "")).replace(/\s+/g, " ").trim();
    const analyses = Array.isArray(result?.produtos) ? result.produtos : [];
    if (summary.length < 120 || !window.RDCWeeklyComparisonSafety.editorialTextAllowed(summary) || analyses.length !== draft.produtos.length || new Set(analyses.map(item=>String(item?.id||''))).size !== draft.produtos.length) throw new Error("A IA não entregou uma análise completa e verificável de todos os produtos.");
    const byId = new Map(analyses.map(item => [String(item?.id || ""), item]));
    const forbidden = /(nós testamos|testamos o produto|vendas comprovadas|o mais vendido|pesquisa em toda a internet|garante resultados)/i;
    const products = draft.produtos.map(product => {
      const analysis = byId.get(String(product.id));
      if (!analysis) throw new Error("A IA não analisou " + product.titulo + ".");
      const fields = {
        veredito: repairPortugueseText(String(analysis.veredito || "")).replace(/\s+/g, " ").trim(),
        paraQuem: repairPortugueseText(String(analysis.paraQuem || "")).replace(/\s+/g, " ").trim(),
        comparacaoDireta: repairPortugueseText(String(analysis.comparacaoDireta || "")).replace(/\s+/g, " ").trim(),
        limitePrincipal: repairPortugueseText(String(analysis.limitePrincipal || "")).replace(/\s+/g, " ").trim()
      };
      if (Object.values(fields).some(value => value.length < 25 || !window.RDCWeeklyComparisonSafety.editorialTextAllowed(value))) {
        throw new Error("A auditoria local recusou uma afirmação sem comprovação em " + product.titulo + ".");
      }
      return { ...product, analiseHumana: fields };
    });
    return {
      ...draft, versao: 4, produtos: products, resumoIA: summary,
      analiseIA: {
        metodo: String(result?.metodo || "gemini_com_auditoria"),
        fonte: String(result?.fonte || "dados_consolidados_e_paginas_publicas"),
        geradaEm: new Date().toISOString()
      }
    };
  }

  function weeklyCardSummary(item) {
    return "Compare os recursos e limitações com seu perfil de uso. Não realizamos testes próprios.";
  }

  function weeklyRankingCard(item, highlights = []) {
    const displayedPrice = numberPrice(item.preco ?? item.price);
    const pros = item.pros.length ? item.pros : ["Pontos positivos específicos em revisão editorial."];
    const cons = item.cons.length ? item.cons : ["Pontos de atenção específicos em revisão editorial."];
    const criteria = item.criterios || {};
    const human = item.analiseHumana || {};
    const badges = highlights.filter(highlight => String(highlight.item?.id) === String(item.id))
      .map(highlight => '<span>' + highlight.icon + ' ' + escapeHtml(highlight.label) + '</span>').join("");
    const humanMarkup = human.veredito
      ? '<div class="weekly-ranking-human"><b>🤖 Análise editorial com IA auditada</b><p>' + escapeHtml(human.veredito) + '</p>'
        + '<dl><dt>Para quem faz sentido</dt><dd>' + escapeHtml(human.paraQuem) + '</dd>'
        + '<dt>Comparação direta</dt><dd>' + escapeHtml(human.comparacaoDireta) + '</dd>'
        + '<dt>Principal ressalva</dt><dd>' + escapeHtml(human.limitePrincipal) + '</dd></dl></div>'
      : "";
    return '<article class="weekly-ranking-card">'
      + '<div class="weekly-ranking-position">Opção ' + item.position + '</div>'
      + (badges ? '<div class="weekly-ranking-badges">' + badges + '</div>' : '')
      + '<img src="' + escapeHtml(item.foto) + '" alt="' + escapeHtml(item.titulo) + '" loading="lazy" decoding="async">'
      + '<h3>' + escapeHtml(item.titulo) + '</h3>'
      + '<strong class="weekly-ranking-price">' + escapeHtml(displayedPrice > 0 ? "Preço registrado: " + brl.format(displayedPrice) : "Preço a confirmar") + '</strong>'
      + '<p class="weekly-ranking-glance">' + escapeHtml(weeklyCardSummary(item)) + '</p>'
      + '<a href="' + escapeHtml(item.productUrl) + '" data-weekly-ranking-product="' + escapeHtml(item.id) + '">Ver preço e análise</a>'
      + '<details class="weekly-ranking-details"><summary>Mais informações</summary><div class="weekly-ranking-details-body">'
      + '<div class="weekly-ranking-score"><b>Índice cadastral (não teste) ' + escapeHtml(Number(item.scoreTotal || 0).toFixed(1).replace(".", ",")) + '/10</b>'
      + '<span>Preço relativo ' + escapeHtml(Number(criteria.custoBeneficio || 0).toFixed(1).replace(".", ",")) + '</span>'
      + '<span>Avaliação ' + (item.avaliacaoVerificada ? 'documentada' : 'sem fonte: neutra') + '</span>'
      + '<span>Interesse ' + (item.amostraInteresse >= 20 ? escapeHtml(Number(criteria.interesse || 0).toFixed(1).replace(".", ",")) : 'amostra insuficiente: neutro') + '</span>'
      + '<span>Completude cadastral ' + escapeHtml(Number(criteria.evidencia || 0).toFixed(1).replace(".", ",")) + '</span></div>'
      + '<h4 class="weekly-ranking-why">Como considerar esta opção</h4>'
      + '<p class="weekly-ranking-reason">' + escapeHtml(item.motivo) + '</p>'
      + humanMarkup
      + '<div class="weekly-ranking-points"><div><b>✓ Pontos positivos</b><ul>'
      + pros.map(value => '<li>' + escapeHtml(value) + '</li>').join("")
      + '</ul></div><div><b>⚠ Pontos de atenção</b><ul>'
      + cons.map(value => '<li>' + escapeHtml(value) + '</li>').join("")
      + '</ul></div></div></div></details>'
      + '</article>';
  }

  async function loadWeeklyComparison() {
    if (/^\/(?:index\.html)?$/.test(location.pathname)) return state.config.weeklyComparison || null;
    try {
      const database = typeof db !== "undefined" ? db : await metricsDb();
      const snapshot = await database.collection(CONFIG_COLLECTION).doc(WEEKLY_COMPARISON_DOC).get();
      return snapshot.exists ? snapshot.data() : null;
    } catch (error) {
      console.warn("Ranking comparativo semanal temporariamente indisponível.", error);
      return null;
    }
  }

  async function renderWeeklyComparison(config) {
    if(window.RDCInformational?.enabled)return;
    document.querySelector("[data-weekly-comparison]")?.remove();
    const storedProducts = Array.isArray(config?.produtos) ? config.produtos.slice(0, 5) : [];
    if (config?.publicado !== true || !storedProducts.length || !/^\/(?:index\.html)?$/.test(location.pathname)) return;
    let index;
    try {index = window.RDCPublicData ? await window.RDCPublicData.json('/search-index.json') : await (await fetch('/search-index.json', {cache:'no-cache'})).json();} catch {return;}
    const reconciled = window.RDCWeeklyComparisonSafety?.reconcile(config, index);
    if (!reconciled || !reconciled.products.length) return;
    // Keep the saved configuration and product records in the panels. An
    // unfinished editorial selection is not a customer recommendation.
    if (reconciled.needsReview) return;
    if (config.modoEditorial === 'documental') {
      const markup = window.RDCWeeklyComparisonSafety.documentaryMarkup(config, reconciled.products);
      if (!markup) return;
      const section = document.createElement('section');
      section.className = 'weekly-comparison'; section.id = 'ranking-da-semana';
      section.dataset.weeklyComparison = config.semana; section.innerHTML = markup;
      const anchor = document.getElementById('top5-semanal') || document.querySelector('main');
      anchor?.insertAdjacentElement(anchor.matches('main') ? 'afterbegin' : 'afterend', section);
      return;
    }
    const products = weeklyScoreProducts(reconciled.products).map(product => ({
      ...product, analiseHumana: Number(config.versao) >= 4 && Object.values(product.analiseHumana || {}).every(window.RDCWeeklyComparisonSafety.editorialTextAllowed) ? product.analiseHumana : null
    }));
    const highlights = weeklyHighlights(products);
    const section = document.createElement("section");
    section.className = "weekly-comparison";
    section.id = "ranking-da-semana";
    section.dataset.weeklyComparison = config.semana || "ativo";
    const aiSummary = Number(config.versao) >= 4 && window.RDCWeeklyComparisonSafety.editorialTextAllowed(config.resumoIA) ? String(config.resumoIA || "").trim() : "";
    const sourceLinks = products.map(item => '<a href="' + escapeHtml(item.productUrl) + '">' + escapeHtml("Opção " + item.position + ": " + item.titulo) + "</a>").join(" · ");
    const recordedPrices = products.map(item => numberPrice(item.preco)).filter(price => price > 0);
    const subtitle = recordedPrices.length === products.length
      ? "Preços registrados nesta seleção: de " + brl.format(Math.min(...recordedPrices))
        + " a " + brl.format(Math.max(...recordedPrices)) + "."
      : "Opções do mesmo tipo comparadas lado a lado.";
    const quickPicks = '<div class="weekly-quick-picks" aria-label="Destaques rápidos do comparativo">'
      + highlights.map(highlight => '<a href="' + escapeHtml(highlight.item.productUrl) + '"><span>' + highlight.icon + '</span><div><small>'
        + escapeHtml(highlight.label) + '</small><b>' + escapeHtml(highlight.item.titulo) + '</b><em>' + escapeHtml(highlight.detail) + '</em></div></a>').join("")
      + '</div>';
    section.innerHTML = '<div class="weekly-comparison-head"><div><small>COMPARATIVO EDITORIAL · SEMANA DE ' + escapeHtml(config.semana) + '</small>'
      + '<h2>' + escapeHtml(window.RDCWeeklyComparisonSafety.selectionTitle(config.titulo || "Seleção por perfis da semana")) + '</h2>'
      + '<p>' + escapeHtml(subtitle) + ' Confira preço, frete e estoque antes da compra.</p></div>'
      + '<a href="/como-avaliamos.html">Como classificamos</a></div>'
      + quickPicks
      + (aiSummary ? '<details class="weekly-ai-summary"><summary>Resumo da análise editorial</summary><p>' + escapeHtml(aiSummary) + '</p></details>' : "")
      + '<div class="weekly-ranking-grid">' + products.map(item => weeklyRankingCard(item, highlights)).join("") + '</div>'
      + (aiSummary ? '<p class="weekly-ranking-sources"><b>Fontes consolidadas:</b> fichas públicas dos produtos da seleção — ' + sourceLinks + '. Pesquisa gerada em ' + escapeHtml(dateBr.format(new Date(config.analiseIA?.geradaEm || Date.now()))) + '.</p>' : "")
      + '<p class="weekly-ranking-method"><b>Metodologia:</b> seleção para diferentes perfis, sem testes próprios. O índice cadastral organiza preço relativo (35%), avaliação documentada (30%), interações no site (15%) e completude cadastral (20%); não mede qualidade ou custo-benefício. Avaliações sem fonte e quantidade documentadas são neutras. Interesse é neutro com menos de 20 interações ponderadas no conjunto (clique × 4 + visualização). Preço, frete e estoque podem mudar; confira o vendedor.</p>';
    const anchor = document.getElementById("top5-semanal") || document.querySelector("#promocoes") || document.querySelector("main");
    if (anchor?.parentNode) anchor.insertAdjacentElement(anchor.matches("main") ? "afterbegin" : "afterend", section);
  }

  async function weeklyAdminData(status) {
    const database = typeof db !== "undefined" ? db : await metricsDb();
    if (status) status.textContent = "Carregando produtos e sinais dos últimos sete dias...";
    const start = new Date();
    start.setDate(start.getDate() - 6);
    const startKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(start);
    const [productsSnapshot, categoriesSnapshot, metricsSnapshot, publishedSnapshot] = await Promise.all([
      window.RDCAdminReadAccess ? window.RDCAdminReadAccess.products() : database.collection("produtos").get(),
      window.RDCAdminReadAccess ? window.RDCAdminReadAccess.categories() : database.collection("categorias").get(),
      window.RDCAdminReadAccess ? window.RDCAdminReadAccess.metrics(startKey) : database.collection("visitas").where("dia", ">=", startKey).get(),
      database.collection(CONFIG_COLLECTION).doc(WEEKLY_COMPARISON_DOC).get()
    ]);
    const categories = {};
    categoriesSnapshot.forEach(doc => { categories[doc.id] = String(doc.data()?.nome || doc.id); });
    const products = [];
    productsSnapshot.forEach(doc => products.push({ id: doc.id, ...doc.data() }));
    const metrics = [];
    metricsSnapshot.forEach(doc => metrics.push({ id: doc.id, ...doc.data() }));
    return { products: products.filter(weeklyProductEligible), categories, metrics: weeklyUniqueMetrics(metrics), published: publishedSnapshot.exists ? publishedSnapshot.data() : null };
  }

  function weeklyChooseTheme(data) {
    const byId = new Map(data.products.map(product => [String(product.id), product]));
    const categoryScores = new Map();
    for (const metric of data.metrics) {
      const product = byId.get(weeklyMetricProductId(metric));
      if (!product) continue;
      const kind = weeklyMetricKind(metric);
      const weight = kind === "clique_oferta" ? 5 : kind === "compartilhamento" ? 2 : kind === "visualizacao_produto" ? 1 : 0;
      if (!weight) continue;
      const category = String(product.categoria || "ofertas");
      categoryScores.set(category, (categoryScores.get(category) || 0) + weight);
    }
    const eligibleCounts = new Map();
    for (const product of data.products) {
      const category = String(product.categoria || "ofertas");
      eligibleCounts.set(category, (eligibleCounts.get(category) || 0) + 1);
    }
    const choices = [...eligibleCounts].filter(([, count]) => count >= 5)
      .sort((a, b) => (categoryScores.get(b[0]) || 0) - (categoryScores.get(a[0]) || 0) || b[1] - a[1]);
    const seo = window.RDC_SEO_PRIORITIES;
    const priorityChoices = choices.filter(([id]) => seo?.find(id, data.categories[id] || id));
    let selected = priorityChoices[0] || choices[0];
    const overall = choices[0], priority = priorityChoices[0];
    if (overall && priority && overall[0] !== priority[0]) {
      const overallScore = categoryScores.get(overall[0]) || 0;
      const priorityScore = categoryScores.get(priority[0]) || 0;
      if (overallScore >= Math.max(10, priorityScore * 1.5)) selected = overall;
    }
    const category = selected?.[0] || "";
    const label = data.categories[category] || category;
    const plan = seo?.find(category, label) || null;
    return { category, label, plan, seoTitle: seo?.headline(plan, 0) || "" };
  }

  function weeklyBuildDraft(data, query, maxPrice, seoTitle = "") {
    const normalizedQuery = weeklyNormalize(query);
    const queryWords = normalizedQuery.split(/\s+/).filter(Boolean);
    const metricScores = new Map();
    for (const metric of data.metrics) {
      const id = weeklyMetricProductId(metric);
      if (!id) continue;
      const kind = weeklyMetricKind(metric);
      const current = metricScores.get(id) || { clicks: 0, views: 0 };
      if (kind === "clique_oferta") current.clicks += 1;
      if (kind === "visualizacao_produto") current.views += 1;
      metricScores.set(id, current);
    }
    const candidates = data.products.map(product => {
      const label = data.categories[String(product.categoria || "")] || String(product.categoria || "");
      const haystack = weeklyNormalize([product.titulo, product.categoria, label].join(" "));
      const price = weeklyProductPrice(product);
      const rating = numberPrice(product.nota || product.avaliacao);
      const signals = metricScores.get(String(product.id)) || { clicks: 0, views: 0 };
      const match = !queryWords.length || queryWords.every(word => haystack.includes(word));
      const withinBudget = !(maxPrice > 0) || price <= maxPrice;
      return {
        id: String(product.id), titulo: repairPortugueseText(product.titulo),
        categoria: String(product.categoria || ""), categoriaNome: label,
        preco: price, foto: weeklyProductImage(product), productUrl: weeklyProductUrl(product),
        linkAfiliado: String(product.linkAfiliado || product.link || ""), nota: rating,
        avaliacaoVerificada: product.avaliacaoVerificada ?? product.ratingVerified ?? false,
        avaliacaoFonte: product.avaliacaoFonte || product.notaFonte || product.ratingSource || "",
        avaliacaoQuantidade: product.avaliacaoQuantidade ?? product.notaQuantidade ?? product.ratingCount ?? product.reviewCount ?? 0,
        pros: weeklyTextList(product.pros || product.pontosPositivos),
        cons: weeklyTextList(product.contras || product.pontosNegativos),
        clicks: signals.clicks, views: signals.views, match, withinBudget
      };
    }).filter(item => item.match && item.withinBudget);
    const group = window.RDCWeeklyComparisonSafety?.groupCandidates(candidates).map(g => ({...g, products:window.RDCWeeklyComparisonSafety.distinctModels(g.products)})).find(g => g.family && g.products.length >= 3);
    if (!group) throw new Error('São necessários ao menos três produtos equivalentes. Ajuste o filtro; não misturamos tipos diferentes para completar cinco.');
    const selected = weeklyScoreProducts(group.products).slice(0, 5);
    const finalSelection = weeklyScoreProducts(selected);
    const label = query || finalSelection[0].categoriaNome || "produtos";
    return {
      versao: 4, semana: weeklyMondayKey(), validoAte: weeklyValidUntil(weeklyMondayKey()),
      titulo: window.RDCWeeklyComparisonSafety.selectionTitle(String(seoTitle || "").trim().replace(/\b5\b/, String(finalSelection.length))) || ("Seleção por perfis: " + group.label + (maxPrice > 0 ? " até " + brl.format(maxPrice) : "")),
      familiaComparavel: group.family, assinaturaEditorial: window.RDCWeeklyComparisonSafety.signature(finalSelection),
      comparabilidadeRevisada: true, revisadoEm: new Date().toISOString(),
      termo: String(query || "").trim(), precoMaximo: maxPrice || 0, produtos: finalSelection,
      intencaoBusca: String(seoTitle || "").trim(),
      metodologia: { custoBeneficio: 35, avaliacao: 30, interesse: 15, evidencia: 20 }
    };
  }

  function weeklyDraftMarkup(draft) {
    if (draft.modoEditorial === 'documental') return window.RDCWeeklyComparisonSafety.documentaryMarkup(draft, draft.produtos);
    const aiIntro = draft.resumoIA ? '<div class="weekly-admin-ai"><b>🤖 Visão geral auditada</b><p>' + escapeHtml(draft.resumoIA) + '</p></div>' : "";
    return '<div class="weekly-admin-draft"><h3>' + escapeHtml(draft.titulo) + '</h3><p>Semana de '
      + escapeHtml(dateBr.format(new Date(draft.semana + "T12:00:00-03:00"))) + ' · revise os três a cinco produtos equivalentes antes de publicar.</p>'
      + aiIntro + '<ol>' + draft.produtos.map(item => {
        const human = item.analiseHumana;
        return '<li><strong>' + escapeHtml("Opção " + item.position + " — " + item.titulo)
          + '</strong><span>' + escapeHtml(brl.format(item.preco)) + ' · ' + escapeHtml(item.motivo)
          + (human ? '<br><b>IA:</b> ' + escapeHtml(human.veredito) + '<br><b>Para quem:</b> ' + escapeHtml(human.paraQuem)
            + '<br><b>Comparação:</b> ' + escapeHtml(human.comparacaoDireta) + '<br><b>Ressalva:</b> ' + escapeHtml(human.limitePrincipal) : "")
          + '</span></li>';
      }).join("") + '</ol></div>';
  }

  async function setupWeeklyRankingAdmin(container) {
    const section = document.createElement("section");
    section.className = "weekly-ranking-admin";
    section.id = "weekly-ranking-admin";
    section.innerHTML = '<h2>Seleção por perfis da semana</h2>'
      + '<p>Escolha um produto ou categoria e o preço máximo. O índice cadastral organiza três a cinco opções equivalentes, mas não mede qualidade ou custo-benefício e não substitui testes. Revise o perfil de uso, os recursos e as limitações. Nada vai para a vitrine sem sua aprovação.</p>'
      + '<div class="weekly-seo-priority" style="margin:12px 0;padding:13px;border:1px solid #b9dcca;border-radius:11px;background:#f2faf6"><b>🎯 Prioridade de conteúdo</b><p>Comece por uma intenção específica de quem está perto de comprar. O termo filtra os produtos; o título é escrito para a busca.</p><div id="weekly-seo-chips" style="display:flex;gap:7px;flex-wrap:wrap"></div></div>'
      + '<div class="weekly-admin-grid"><div><label for="weekly-ranking-query">Produto ou categoria (filtro)</label>'
      + '<input id="weekly-ranking-query" type="text" placeholder="Ex.: celular, patinete, air fryer"></div>'
      + '<div><label for="weekly-ranking-price">Preço máximo (opcional)</label>'
      + '<input id="weekly-ranking-price" type="number" min="1" step="0.01" inputmode="decimal" placeholder="Ex.: 1000,00"></div></div>'
      + '<label for="weekly-ranking-seo-title">Título focado na busca</label><input id="weekly-ranking-seo-title" type="text" maxlength="120" placeholder="Ex.: Celulares até R$ 1.500: seleção por perfis">'
      + '<div class="weekly-admin-actions"><button id="weekly-ranking-suggest" type="button">✨ Sugerir pelo interesse da semana</button>'
      + '<button id="weekly-ranking-prepare" type="button">Preparar comparação</button>'
      + '<button id="weekly-ranking-documented" type="button">Carregar comparativo TWS documentado</button>'
      + '<button id="weekly-ranking-ai" type="button" disabled>🤖 Gerar análise humanizada</button>'
      + '<button id="weekly-ranking-publish" type="button" disabled>Publicar após aprovação</button>'
      + '<a href="/#ranking-da-semana" target="_blank" rel="noopener">Ver na vitrine</a></div>'
      + '<p id="weekly-ranking-status" class="weekly-ranking-status" role="status" aria-live="polite">Pronto para preparar o próximo ranking.</p>'
      + '<div id="weekly-ranking-review"></div>';
    container.appendChild(section);
    const query = section.querySelector("#weekly-ranking-query");
    const price = section.querySelector("#weekly-ranking-price");
    const seoTitle = section.querySelector("#weekly-ranking-seo-title");
    const status = section.querySelector("#weekly-ranking-status");
    const review = section.querySelector("#weekly-ranking-review");
    const publish = section.querySelector("#weekly-ranking-publish");
    const aiButton = section.querySelector("#weekly-ranking-ai");
    let cachedData = null;
    section.querySelector('#weekly-ranking-documented').addEventListener('click', async () => {
      publish.disabled = true; aiButton.disabled = true;
      try {
        const index = window.RDCPublicData ? await window.RDCPublicData.json('/search-index.json') : await (await fetch('/search-index.json', {cache:'no-cache'})).json();
        weeklyRankingDraft = window.RDCWeeklyComparisonSafety.documentedDraft(index);
        review.innerHTML = weeklyDraftMarkup(weeklyRankingDraft);
        publish.disabled = false;
        status.textContent = 'Três modelos documentados, sem notas ou duplicação por cor. Revise as fontes antes de publicar. Nenhum preço ou cadastro foi alterado.';
      } catch (error) { weeklyRankingDraft = null; status.textContent = error.message; }
    });
    const ensureData = async () => cachedData || (cachedData = await weeklyAdminData(status));
    const seo = window.RDC_SEO_PRIORITIES;
    const chips = section.querySelector("#weekly-seo-chips");
    if (chips && seo?.priorities) {
      chips.innerHTML = seo.priorities.slice(0, 6).map(plan => '<button type="button" style="padding:7px 9px;border:1px solid #79b99b;border-radius:999px;background:#fff;color:#075f42;font-weight:850;cursor:pointer" data-seo-priority="' + escapeHtml(plan.id) + '">' + escapeHtml(plan.label) + '</button>').join("");
      chips.addEventListener("click", event => {
        const button = event.target.closest("[data-seo-priority]");
        if (!button) return;
        const plan = seo.priorities.find(item => item.id === button.dataset.seoPriority);
        if (!plan) return;
        query.value = plan.aliases[0];
        const selectedBudget = Number(price.value) || plan.budgets[1] || plan.budgets[0] || 0;
        if (!price.value && selectedBudget) price.value = selectedBudget;
        seoTitle.value = seo.headline(plan, selectedBudget);
        status.textContent = "Pauta escolhida: " + seo.phrase(plan, selectedBudget) + ". Confira o limite e prepare a comparação.";
      });
    }
    const refreshSeoTitle = () => {
      const plan = seo?.find(query.value, query.value);
      if (plan) seoTitle.value = seo.headline(plan, numberPrice(price.value));
    };
    price.addEventListener("change", refreshSeoTitle);
    section.querySelector("#weekly-ranking-suggest").addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const data = await ensureData();
        const suggestion = weeklyChooseTheme(data);
        if (!suggestion.category) throw new Error("Ainda não há uma categoria com produtos equivalentes suficientes.");
        query.value = suggestion.label;
        if (suggestion.plan && !price.value) price.value = suggestion.plan.budgets[1] || suggestion.plan.budgets[0] || "";
        seoTitle.value = suggestion.plan ? seo.headline(suggestion.plan, numberPrice(price.value)) : suggestion.seoTitle;
        status.textContent = "Sugestão da semana: " + (suggestion.plan ? seo.phrase(suggestion.plan, numberPrice(price.value)) : suggestion.label) + ". Você pode ajustar o termo e o limite de preço.";
      } catch (error) {
        status.textContent = "Não foi possível sugerir agora: " + error.message;
      } finally { button.disabled = false; }
    });
    section.querySelector("#weekly-ranking-prepare").addEventListener("click", async event => {
      const button = event.currentTarget;
      button.disabled = true;
      publish.disabled = true;
      aiButton.disabled = true;
      status.textContent = "Preparando o comparativo...";
      try {
        const data = await ensureData();
        const maxPrice = numberPrice(price.value);
        let term = query.value.trim();
        if (!term) {
          const suggestion = weeklyChooseTheme(data);
          term = suggestion.label;
          query.value = term;
        }
        weeklyRankingDraft = weeklyBuildDraft(data, term, maxPrice, seoTitle.value);
        review.innerHTML = weeklyDraftMarkup(weeklyRankingDraft);
        aiButton.disabled = false;
        publish.disabled = false;
        status.textContent = "Comparação pronta. Você pode gerar a análise humanizada com IA antes de publicar.";
      } catch (error) {
        weeklyRankingDraft = null;
        review.innerHTML = "";
        status.textContent = error.message;
      } finally { button.disabled = false; }
    });
    aiButton.addEventListener("click", async event => {
      if (!weeklyRankingDraft) return;
      const button = event.currentTarget;
      button.disabled = true;
      publish.disabled = true;
      status.textContent = "A primeira IA está redigindo e a segunda está auditando os produtos da seleção...";
      try {
        if (typeof window.gerarAnaliseRankingIA !== "function") throw new Error("A IA editorial ainda não terminou de carregar. Aguarde alguns segundos.");
        const result = await window.gerarAnaliseRankingIA(weeklyRankingDraft);
        weeklyRankingDraft = weeklyApplyAIAnalysis(weeklyRankingDraft, result);
        review.innerHTML = weeklyDraftMarkup(weeklyRankingDraft);
        status.textContent = "✓ Análise humanizada e auditada. Confira o texto e publique somente se estiver de acordo.";
      } catch (error) {
        status.textContent = "A IA não concluiu: " + error.message + " O ranking matemático foi preservado e ainda pode ser publicado.";
      } finally {
        button.disabled = false;
        publish.disabled = false;
      }
    });
    publish.addEventListener("click", async event => {
      if (!weeklyRankingDraft) return;
      const button = event.currentTarget;
      button.disabled = true;
      status.textContent = "Publicando o ranking aprovado...";
      try {
        if (typeof auth !== "undefined" && !auth.currentUser) throw new Error("Sua sessão administrativa expirou.");
        const database = typeof db !== "undefined" ? db : await metricsDb();
        if (weeklyRankingDraft.modoEditorial === 'documental') {
          const index = await (await fetch('/search-index.json', {cache:'no-cache'})).json();
          if (window.RDCWeeklyComparisonSafety.reconcile(weeklyRankingDraft, index).needsReview) throw Error('A base mudou. Carregue novamente a revisão documental antes de salvar.');
        }
        await database.collection(CONFIG_COLLECTION).doc(WEEKLY_COMPARISON_DOC).set({
          ...weeklyRankingDraft, publicado: true,
          atualizadoEm: window.firebase.firestore.FieldValue.serverTimestamp()
        });
        status.textContent = "✓ Comparativo aprovado e salvo. Publique a vitrine para atualizar os produtos selecionados no site.";
        cachedData = null;
      } catch (error) {
        status.textContent = "Não foi possível publicar: " + error.message + " A versão anterior foi preservada.";
        button.disabled = false;
      }
    });
    try {
      const current = await loadWeeklyComparison();
      if (current?.publicado) {
        if (current.modoEditorial === 'documental') review.innerHTML = weeklyDraftMarkup(current);
        const expired = String(current.semana || "") !== weeklyMondayKey();
        status.textContent = expired
          ? "O ranking publicado é da semana anterior. Prepare e aprove a nova seleção."
          : "✓ O ranking desta semana está publicado. Você pode preparar outro sem afetar o atual.";
      }
    } catch {}
  }

  function injectWeeklyRankingStyles() {
    if (document.getElementById("weekly-ranking-style")) return;
    const style = document.createElement("style");
    style.id = "weekly-ranking-style";
    style.textContent = '.weekly-comparison{max-width:1180px;margin:28px auto;padding:24px;border:1px solid #b8d7ca;border-radius:22px;background:linear-gradient(145deg,#f4fff9,#fff);box-sizing:border-box}.weekly-comparison-head{display:flex;justify-content:space-between;gap:18px;align-items:flex-end;margin-bottom:18px}.weekly-comparison-head small{font-weight:900;letter-spacing:.08em;color:#08784f}.weekly-comparison-head h2{margin:5px 0 6px;font-size:clamp(1.45rem,3vw,2.2rem);color:#073b2b}.weekly-comparison-head p{margin:0;color:#405a50}.weekly-comparison-head>a{font-weight:800;color:#086e4a}.weekly-ranking-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.weekly-ranking-card{position:relative;display:flex;flex-direction:column;padding:13px;border:1px solid #cfe1d8;border-radius:15px;background:#fff;box-shadow:0 8px 24px rgba(5,74,51,.07)}.weekly-ranking-position{align-self:flex-start;margin-bottom:8px;padding:5px 9px;border-radius:999px;background:#0b7a53;color:#fff;font-size:.78rem;font-weight:900}.weekly-ranking-card:first-child{border:2px solid #e4ae18;background:linear-gradient(180deg,#fffbea,#fff)}.weekly-ranking-card:first-child .weekly-ranking-position{background:#a86d00}.weekly-ranking-card img{width:100%;aspect-ratio:1/1;object-fit:contain;border-radius:10px;background:#fff}.weekly-ranking-card h3{font-size:.98rem;line-height:1.28;margin:11px 0 7px;color:#10251e}.weekly-ranking-price{font-size:1.14rem;color:#08784f}.weekly-ranking-score{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin:9px 0;padding:9px;border:1px solid #b9d7ca;border-radius:9px;background:#f4fbf7;font-size:.72rem;color:#31594a}.weekly-ranking-score b{grid-column:1/-1;color:#075f40;font-size:.86rem}.weekly-ranking-why{margin:8px 0 2px;font-size:.84rem;color:#173f31}.weekly-ranking-reason{font-size:.82rem;line-height:1.42;color:#465a52}.weekly-ranking-points{font-size:.78rem;line-height:1.35}.weekly-ranking-points b{display:block;color:#174c3a}.weekly-ranking-points ul{margin:4px 0 10px;padding-left:17px}.weekly-ranking-card>a{margin-top:auto;padding:10px;border-radius:9px;background:#1468d4;color:#fff;text-align:center;text-decoration:none;font-weight:900}.weekly-ranking-human{margin:10px 0;padding:10px;border-left:4px solid #6f42c1;border-radius:8px;background:#f7f3ff;font-size:.78rem;line-height:1.4;color:#3f315d}.weekly-ranking-human>b{color:#512b89}.weekly-ranking-human p{margin:5px 0 8px}.weekly-ranking-human dl{margin:0}.weekly-ranking-human dt{margin-top:6px;font-weight:900}.weekly-ranking-human dd{margin:1px 0 0}.weekly-ai-summary,.weekly-admin-ai{margin:0 0 16px;padding:14px;border:1px solid #cfc2ea;border-radius:12px;background:#faf7ff;color:#42325e}.weekly-ai-summary p,.weekly-admin-ai p{margin:6px 0 0;line-height:1.55}.weekly-ranking-sources{font-size:.76rem;line-height:1.5;color:#557066}.weekly-ranking-sources a{color:#075f40}.weekly-ranking-method{margin:16px 0 0;font-size:.78rem;color:#557066}.weekly-ranking-admin{margin-top:26px;padding-top:24px;border-top:2px solid #d7eadf}.weekly-admin-grid{display:grid;grid-template-columns:2fr 1fr;gap:12px}.weekly-admin-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:12px}.weekly-admin-actions button,.weekly-admin-actions a{border:1px solid #0a7850;border-radius:9px;padding:10px 12px;background:#fff;color:#075a3e;font-weight:800;text-decoration:none;cursor:pointer}.weekly-admin-actions button:nth-child(2),.weekly-admin-actions button:nth-child(3),.weekly-admin-actions button:nth-child(4){background:#087a52;color:#fff}.weekly-admin-actions button:disabled{opacity:.5;cursor:not-allowed}.weekly-ranking-status{font-weight:700;color:#285c49}.weekly-admin-draft{margin-top:14px;padding:14px;border-radius:12px;background:#f2faf6}.weekly-admin-draft h3{margin:0 0 5px}.weekly-admin-draft ol{padding-left:24px}.weekly-admin-draft li{margin:10px 0}.weekly-admin-draft li span{display:block;font-size:.85rem;color:#4c625a}@media(max-width:980px){.weekly-ranking-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.weekly-comparison{margin:18px 10px;padding:16px}.weekly-comparison-head{display:block}.weekly-comparison-head>a{display:inline-block;margin-top:10px}.weekly-ranking-grid,.weekly-admin-grid{grid-template-columns:1fr}}';
    style.textContent += '.weekly-quick-picks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 18px}.weekly-quick-picks>a{display:flex;align-items:flex-start;gap:10px;min-width:0;padding:12px;border:1px solid #c6dfd3;border-radius:13px;background:#fff;color:#173f31;text-decoration:none;box-shadow:0 5px 16px rgba(5,74,51,.06)}.weekly-quick-picks>a>span{font-size:1.35rem}.weekly-quick-picks a div{display:grid;min-width:0}.weekly-quick-picks small{color:#08784f;font-size:.69rem;font-weight:900;text-transform:uppercase;letter-spacing:.03em}.weekly-quick-picks b{margin:3px 0;font-size:.78rem;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.weekly-quick-picks em{color:#52695f;font-size:.7rem;font-style:normal}.weekly-ranking-badges{display:flex;flex-wrap:wrap;gap:5px;margin:-2px 0 8px}.weekly-ranking-badges span{padding:4px 7px;border-radius:999px;background:#e7f7ef;color:#075f40;font-size:.67rem;font-weight:900}.weekly-ranking-glance{min-height:2.5em;margin:8px 0;color:#31594a;font-size:.79rem;line-height:1.3;font-weight:750}.weekly-ranking-reason{margin-top:5px}.weekly-ranking-details{margin:9px 0 0}.weekly-ranking-details summary,.weekly-ai-summary summary{display:block;padding:9px;border:1px solid #0a7850;border-radius:9px;background:#fff;color:#075f40;text-align:center;font-size:.78rem;font-weight:900;cursor:pointer;list-style:none}.weekly-ranking-details summary::-webkit-details-marker,.weekly-ai-summary summary::-webkit-details-marker{display:none}.weekly-ranking-details summary:after,.weekly-ai-summary summary:after{content:" +"}.weekly-ranking-details[open] summary:after,.weekly-ai-summary[open] summary:after{content:" −"}.weekly-ranking-details-body{padding-top:4px}.weekly-ai-summary summary{max-width:300px}.weekly-ai-summary[open] summary{margin-bottom:8px}.weekly-ranking-card>a:hover,.weekly-quick-picks>a:hover,.weekly-ranking-details summary:hover,.weekly-ai-summary summary:hover{filter:brightness(.97)}@media(max-width:980px){.weekly-quick-picks{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:620px){.weekly-quick-picks{grid-template-columns:1fr}.weekly-quick-picks b{white-space:normal}.weekly-ranking-glance{min-height:0}.weekly-ai-summary summary{max-width:none}}';
    document.head.appendChild(style);
  }

  async function init() {
    if (window.RDCFeedMetricsOnly) {setupFunnelTracking();return;}
    injectStyles();
    const uxStyle = document.createElement("style");
    uxStyle.textContent = ':focus-visible{outline:3px solid #1769e0;outline-offset:3px}.rdc-skip{position:fixed;left:12px;top:-100px;z-index:10000;padding:12px 18px;background:#fff;color:#116149;border:2px solid #116149;border-radius:8px}.rdc-skip:focus{top:12px}.club-floating{padding-right:52px;min-height:44px}.club-floating-close{position:fixed;right:18px;bottom:18px;z-index:851;width:44px;height:44px;border:0;background:transparent;color:#fff;font:28px system-ui;cursor:pointer}.club-floating[hidden],.club-floating-close[hidden],.product-detail-page .club-floating-close{display:none!important}.ranki-help-open .club-floating-close{opacity:0;pointer-events:none}@media(max-width:700px){.club-floating{font-size:.75rem;max-width:144px;min-height:44px;padding:9px 46px 9px 12px}.club-floating-detail{display:none}.club-floating-close{right:12px;bottom:12px}.hero-actions{padding-right:0}.hero-actions .button.secondary{display:inline-flex;min-height:44px}.hero-proof{flex-wrap:wrap;overflow:visible}.ranki-hero{position:absolute;right:0;bottom:0;width:42px;margin:0;opacity:.85}.hero-proof{padding-right:46px}}';
    document.head.appendChild(uxStyle);
    injectWeeklyRankingStyles();
    void protectAffiliateProductPrice();
    repairVisibleEditorial();
    setupFunnelTracking();
    if (/dashboard\.html$/i.test(location.pathname)) {
      if (await renderAdmin()) return;
      const observer = new MutationObserver(async () => {
        if (await renderAdmin()) observer.disconnect();
      });
      observer.observe(document.body, { childList: true, subtree: true });
      setTimeout(() => observer.disconnect(), 120000);
      return;
    }
    const main = document.querySelector("#app,main");
    if (main && !document.querySelector(".rdc-skip")) {
      if (!main.id) main.id = "conteudo-principal";
      main.tabIndex = -1;
      const skip = document.createElement("a");
      skip.className = "rdc-skip";
      skip.href = "#" + main.id;
      skip.textContent = "Ir para o conteúdo";
      document.body.prepend(skip);
    }
    if (new URLSearchParams(location.search).has("tema-preview")) renderSeasonalTheme({});
    await loadConfig();
    // O catálogo e os controles não aguardam a transferência do histórico completo.
    const historyPending = loadHistory().then(decorateVisibleProducts);
    decorateVisibleProducts();
    renderClub(state.config);
    applyPromotionTitle(state.config);
    renderVideoShowcase(state.config);
    renderSeasonalTheme(state.config);
    renderMascot();
    void historyPending;
    const routeParams = new URLSearchParams(location.search);
    if (/^\/(?:index\.html)?$/.test(location.pathname)
      && !routeParams.has("busca") && !routeParams.has("cat") && !routeParams.has("produto")) {
      loadWeeklyComparison().then(renderWeeklyComparison);
    }
    const observer = new MutationObserver(() => {
      repairVisibleEditorial();
      decorateVisibleProducts();
      applyPromotionTitle(state.config);
      renderVideoShowcase(state.config);
      renderMascot();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 30000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
