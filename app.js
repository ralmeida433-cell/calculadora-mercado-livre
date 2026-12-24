const STORAGE_KEY = 'calculadora_ml_estado_v3';
const LEGACY_STORAGE_KEY = 'calculadora_ml_estado_v2';

const CATEGORIAS = [
  { id: 'eletronicos', nome: 'Eletrônicos e Áudio', classico: 0.11, premium: 0.16 },
  { id: 'celulares', nome: 'Celulares e Wearables (ex.: Mi Band)', classico: 0.11, premium: 0.16 },
  { id: 'smartphones', nome: 'Smartphones e Telefones', classico: 0.11, premium: 0.16 },
  { id: 'informatica', nome: 'Informática e Acessórios', classico: 0.12, premium: 0.17 },
  { id: 'notebooks', nome: 'Notebooks e Computadores', classico: 0.12, premium: 0.17 },
  { id: 'casa', nome: 'Casa, Móveis e Decoração', classico: 0.12, premium: 0.17 },
  { id: 'eletrodomesticos', nome: 'Eletrodomésticos', classico: 0.12, premium: 0.17 },
  { id: 'beleza', nome: 'Beleza e Cuidado Pessoal', classico: 0.13, premium: 0.18 },
  { id: 'perfumaria', nome: 'Perfumaria e Cosméticos', classico: 0.13, premium: 0.18 },
  { id: 'esportes', nome: 'Esportes e Fitness', classico: 0.13, premium: 0.18 },
  { id: 'suplementos', nome: 'Suplementos e Vitaminas', classico: 0.13, premium: 0.18 },
  { id: 'moda', nome: 'Roupas, Calçados e Moda', classico: 0.14, premium: 0.19 },
  { id: 'calcados', nome: 'Calçados, Tênis e Bolsas', classico: 0.14, premium: 0.19 },
  { id: 'pet', nome: 'Animais / Pet Shop', classico: 0.14, premium: 0.19 },
  { id: 'automotivo', nome: 'Acessórios para Veículos', classico: 0.13, premium: 0.18 },
  { id: 'ferramentas', nome: 'Ferramentas e Construção', classico: 0.12, premium: 0.17 },
  { id: 'brinquedos', nome: 'Brinquedos e Hobbies', classico: 0.13, premium: 0.18 },
  { id: 'jogos', nome: 'Games e Consoles', classico: 0.12, premium: 0.17 }
];

const state = {
  categoria: 'eletronicos',
  tipoAnuncio: 'classico',
  modalidadeEnvio: '',
  faixaPeso: '',
  frete: '',
  modoConcorrente: 'colar',
  filtroConcorrente: 'todos', // 'todos' | 'full' | 'freteGratis' | 'premium' | 'classico' | 'lucrativos'
  ordemConcorrentes: 'preco', // 'preco' | 'recente'
  resultadosSalvos: [],
  listaRecolhida: false,
  formTags: {
    full: false,
    freteGratis: false,
    premium: false
  }
};

let toastTimer = null;
let saveIndicatorTimer = null;

function formatarBRL(valor) {
  return (valor || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarPct(valor) {
  return `${(valor || 0).toFixed(1).replace('.', ',')}%`;
}

function parseNumero(id) {
  const el = document.getElementById(id);
  if (!el) return 0;
  const raw = String(el.value || '').replace(',', '.');
  const num = parseFloat(raw);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function parsePrecoTexto(str) {
  if (!str) return 0;
  const limpo = String(str).trim().replace(/[^\d.,]/g, '');
  if (!limpo) return 0;
  if (limpo.includes(',') && limpo.includes('.')) {
    return parseFloat(limpo.replace(/\./g, '').replace(',', '.')) || 0;
  }
  if (limpo.includes(',')) {
    return parseFloat(limpo.replace(',', '.')) || 0;
  }
  // If dot is followed by 3 digits (e.g., 1.299), treat as thousands separator
  if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
    return parseFloat(limpo.replace(/\./g, '')) || 0;
  }
  return parseFloat(limpo) || 0;
}

function getCategoriaAtual() {
  return CATEGORIAS.find(c => c.id === state.categoria) || CATEGORIAS[0];
}

function mostrarToast(mensagem) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  toastEl.textContent = mensagem;
  toastEl.classList.add('is-visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('is-visible');
  }, 2400);
}

function indicarSalvo() {
  const el = document.getElementById('saveIndicator');
  if (!el) return;
  el.classList.add('visible');
  clearTimeout(saveIndicatorTimer);
  saveIndicatorTimer = setTimeout(() => {
    el.classList.remove('visible');
  }, 2400);
}

function calcularCustoEnvio(precoVenda, modalidade, pesoStr, freteOpcao) {
  if (precoVenda <= 0) return 0;
  const peso = pesoStr ? parseFloat(pesoStr) : 0;

  if (precoVenda < 79) {
    if (modalidade === 'flex') {
      return Math.min(precoVenda * 0.5, 6.50);
    }
    if (modalidade === 'full' && peso > 0) {
      let operacional = 6.25;
      if (peso <= 0.5) operacional = 5.65;
      else if (peso <= 1) operacional = 6.50;
      else if (peso <= 2) operacional = 8.15;
      else operacional = 11.90;
      return precoVenda < 19 ? Math.min(precoVenda * 0.5, operacional) : operacional;
    }
    return 0;
  }

  if (freteOpcao === 'gratis' && peso > 0) {
    if (peso <= 0.5) return 18.90;
    if (peso <= 1) return 21.90;
    if (peso <= 2) return 25.90;
    if (peso <= 5) return 34.90;
    return 48.90;
  }

  return 0;
}

function getDescricaoEnvio(precoVenda, modalidade, pesoStr, freteOpcao) {
  if (!modalidade && !pesoStr && !freteOpcao) {
    return 'Não considerado (nenhum parâmetro marcado)';
  }
  if (precoVenda <= 0) {
    return 'Parâmetros marcados (aguardando preço de venda)';
  }
  if (precoVenda < 79) {
    if (modalidade === 'flex') return 'Taxa fixa Flex (abaixo de R$ 79)';
    if (modalidade === 'full' && pesoStr) return `Taxa operacional · ${getLabelPeso(pesoStr)}`;
    if (modalidade === 'full') return 'Não considerado (marque a Faixa de Peso)';
    return 'Não considerado (marque a Modalidade de Envio)';
  }
  if (freteOpcao === 'sem') return 'Sem frete grátis (comprador paga o frete)';
  if (freteOpcao === 'gratis' && pesoStr) return `Frete grátis · ${getLabelPeso(pesoStr)}`;
  if (freteOpcao === 'gratis') return 'Não considerado (marque a Faixa de Peso)';
  return 'Não considerado (marque Frete Grátis)';
}

function simularLucroParaPreco(precoAlvo) {
  const categoria = getCategoriaAtual();
  const aliquota = state.tipoAnuncio === 'premium' ? categoria.premium : categoria.classico;
  const custoAquisicao = parseNumero('custoAquisicao');
  const custoFixo = parseNumero('custoFixo');
  const totalCustos = custoAquisicao + custoFixo;
  const tarifa = precoAlvo * aliquota;
  const frete = calcularCustoEnvio(precoAlvo, state.modalidadeEnvio, state.faixaPeso, state.frete);
  const lucro = precoAlvo - tarifa - frete - totalCustos;
  const margem = precoAlvo > 0 ? (lucro / precoAlvo) * 100 : 0;
  return { lucro, margem, tarifa, frete, totalCustos };
}

function calcularPontoEquilibrio(totalCustos, aliquota, modalidade, pesoStr, freteOpcao) {
  if (totalCustos <= 0) return 0;
  const candidatos = [];

  const pSemFrete = totalCustos / (1 - aliquota);
  if (pSemFrete > 0) candidatos.push(pSemFrete);

  const freteAlto = calcularCustoEnvio(79, modalidade, pesoStr, freteOpcao);
  const pAlto = (totalCustos + freteAlto) / (1 - aliquota);
  if (pAlto >= 79) candidatos.push(pAlto);

  const freteMedio = calcularCustoEnvio(50, modalidade, pesoStr, freteOpcao);
  const pMedio = (totalCustos + freteMedio) / (1 - aliquota);
  if (pMedio >= 19 && pMedio < 79) candidatos.push(pMedio);

  if (modalidade === 'flex' || (modalidade === 'full' && pesoStr)) {
    const pBaixoMetade = totalCustos / (0.5 - aliquota);
    if (pBaixoMetade > 0 && pBaixoMetade < 19) candidatos.push(pBaixoMetade);

    const freteOp = modalidade === 'flex' ? 6.50 : calcularCustoEnvio(50, modalidade, pesoStr, freteOpcao);
    const pBaixoFixo = (totalCustos + freteOp) / (1 - aliquota);
    if (pBaixoFixo > 0 && pBaixoFixo < 19) candidatos.push(pBaixoFixo);
  }

  const validos = candidatos
    .filter(p => Number.isFinite(p) && p > 0)
    .filter(p => {
      const lucro = p - p * aliquota - calcularCustoEnvio(p, modalidade, pesoStr, freteOpcao) - totalCustos;
      return lucro >= -0.02;
    })
    .sort((a, b) => a - b);

  return validos.length > 0 ? validos[0] : pAlto;
}

function atualizarStatusParametro(id, marcado) {
  const el = document.getElementById(id);
  if (!el) return;
  el.textContent = marcado ? '✓ Marcado' : 'Não marcado';
  el.classList.toggle('is-selected', marcado);
}

function atualizarControlesUI() {
  const cat = getCategoriaAtual();
  const classPct = Math.round(cat.classico * 100);
  const premPct = Math.round(cat.premium * 100);

  document.getElementById('categoriaAtualNome').textContent = cat.nome;
  const tagClassico = document.getElementById('tagRateClassico');
  const tagPremium = document.getElementById('tagRatePremium');
  tagClassico.textContent = `Clássico ${classPct}%`;
  tagPremium.textContent = `Premium ${premPct}%`;
  tagClassico.classList.toggle('active', state.tipoAnuncio === 'classico');
  tagPremium.classList.toggle('active', state.tipoAnuncio === 'premium');

  document.getElementById('segClassicoRate').textContent = `${classPct}% · exposição padrão`;
  document.getElementById('segPremiumRate').textContent = `${premPct}% · sem juros`;

  document.querySelectorAll('[data-tipo-anuncio]').forEach(btn => {
    const active = btn.dataset.tipoAnuncio === state.tipoAnuncio;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-modalidade]').forEach(btn => {
    const active = Boolean(state.modalidadeEnvio) && btn.dataset.modalidade === state.modalidadeEnvio;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-peso]').forEach(btn => {
    const active = Boolean(state.faixaPeso) && btn.dataset.peso === state.faixaPeso;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-frete]').forEach(btn => {
    const active = Boolean(state.frete) && btn.dataset.frete === state.frete;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  atualizarStatusParametro('statusModalidade', Boolean(state.modalidadeEnvio));
  atualizarStatusParametro('statusPeso', Boolean(state.faixaPeso));
  atualizarStatusParametro('statusFrete', Boolean(state.frete));
}

function calcularLucro() {
  const categoria = getCategoriaAtual();
  const precoVenda = parseNumero('precoVenda');
  const custoAquisicao = parseNumero('custoAquisicao');
  const custoFixo = parseNumero('custoFixo');
  const precoConcorrente = parseNumero('precoConcorrente');

  const aliquota = state.tipoAnuncio === 'premium' ? categoria.premium : categoria.classico;
  const tarifaMarketplace = precoVenda * aliquota;
  const custoFrete = calcularCustoEnvio(precoVenda, state.modalidadeEnvio, state.faixaPeso, state.frete);
  const totalCustos = custoAquisicao + custoFixo;
  const lucroLiquido = precoVenda - tarifaMarketplace - custoFrete - totalCustos;
  const margem = precoVenda > 0 ? (lucroLiquido / precoVenda) * 100 : 0;
  const roi = totalCustos > 0 ? (lucroLiquido / totalCustos) * 100 : 0;
  const pontoEquilibrio = calcularPontoEquilibrio(totalCustos, aliquota, state.modalidadeEnvio, state.faixaPeso, state.frete);

  // Contextual shipping note when price < 79 and any shipping option is active
  const freteNote = document.getElementById('freteAbaixo79Nota');
  const algumEnvioMarcado = Boolean(state.modalidadeEnvio || state.faixaPeso || state.frete);
  if (precoVenda > 0 && precoVenda < 79 && algumEnvioMarcado) {
    freteNote.classList.remove('hidden');
  } else {
    freteNote.classList.add('hidden');
  }

  // Hero Profit Display
  const lucroEl = document.getElementById('resLucro');
  const statusPill = document.getElementById('resStatusPill');
  lucroEl.textContent = formatarBRL(lucroLiquido);
  lucroEl.classList.remove('is-profit', 'is-loss');
  statusPill.classList.remove('is-profit', 'is-loss');

  if (precoVenda <= 0 && totalCustos <= 0) {
    statusPill.textContent = 'Aguardando valores';
  } else if (lucroLiquido > 0) {
    lucroEl.classList.add('is-profit');
    statusPill.classList.add('is-profit');
    statusPill.textContent = 'Operação lucrativa';
  } else if (lucroLiquido < 0) {
    lucroEl.classList.add('is-loss');
    statusPill.classList.add('is-loss');
    statusPill.textContent = 'Atenção: prejuízo';
  } else {
    statusPill.textContent = 'Ponto de equilíbrio';
  }

  document.getElementById('resMargem').textContent = formatarPct(margem);
  document.getElementById('resRoi').textContent = totalCustos > 0 ? formatarPct(roi) : '—';
  document.getElementById('resBreakEven').textContent = pontoEquilibrio > 0 ? formatarBRL(pontoEquilibrio) : '—';

  // Mobile sticky bottom bar
  const stickyAmount = document.getElementById('stickyLucro');
  const stickyMargin = document.getElementById('stickyMargem');
  stickyAmount.textContent = formatarBRL(lucroLiquido);
  stickyAmount.classList.remove('is-profit', 'is-loss');
  if (lucroLiquido > 0) stickyAmount.classList.add('is-profit');
  else if (lucroLiquido < 0) stickyAmount.classList.add('is-loss');
  stickyMargin.textContent = `Margem ${formatarPct(margem)}`;

  // Stacked composition bar
  const barCost = document.getElementById('barCost');
  const barFee = document.getElementById('barFee');
  const barShip = document.getElementById('barShip');
  const barProfit = document.getElementById('barProfit');
  const compTotal = document.getElementById('compositionTotal');

  if (precoVenda > 0) {
    const denom = Math.max(precoVenda, totalCustos + tarifaMarketplace + custoFrete);
    const pctCost = Math.min(100, (totalCustos / denom) * 100);
    const pctFee = Math.min(100, (tarifaMarketplace / denom) * 100);
    const pctShip = Math.min(100, (custoFrete / denom) * 100);
    const pctProfit = lucroLiquido > 0 ? Math.max(0, 100 - pctCost - pctFee - pctShip) : 0;

    barCost.style.width = `${pctCost}%`;
    barFee.style.width = `${pctFee}%`;
    barShip.style.width = `${pctShip}%`;
    barProfit.style.width = `${pctProfit}%`;
    compTotal.textContent = `Base: ${formatarBRL(precoVenda)}`;
  } else {
    barCost.style.width = '0%';
    barFee.style.width = '0%';
    barShip.style.width = '0%';
    barProfit.style.width = '0%';
    compTotal.textContent = 'Informe o preço de venda';
  }

  // Statement rows
  const tipoLabel = state.tipoAnuncio === 'premium' ? 'Premium' : 'Clássico';
  document.getElementById('resPrecoVenda').textContent = formatarBRL(precoVenda);
  document.getElementById('resAliquotaSub').textContent = `${categoria.nome} · ${tipoLabel} (${(aliquota * 100).toFixed(0)}%)`;
  document.getElementById('resTarifa').textContent = tarifaMarketplace > 0 ? `- ${formatarBRL(tarifaMarketplace)}` : formatarBRL(0);

  document.getElementById('resFreteSub').textContent = getDescricaoEnvio(precoVenda, state.modalidadeEnvio, state.faixaPeso, state.frete);
  document.getElementById('resFrete').textContent = custoFrete > 0 ? `- ${formatarBRL(custoFrete)}` : formatarBRL(0);
  document.getElementById('resCustos').textContent = totalCustos > 0 ? `- ${formatarBRL(totalCustos)}` : formatarBRL(0);

  // Competitor comparison banner
  const compBanner = document.getElementById('resComparacaoBanner');
  const compText = document.getElementById('resComparacao');
  compBanner.classList.remove('is-below', 'is-above', 'is-equal');

  if (precoConcorrente > 0 && precoVenda > 0) {
    const diff = precoVenda - precoConcorrente;
    const diffPct = formatarPct(Math.abs((diff / precoConcorrente) * 100));
    if (diff > 0) {
      compBanner.classList.add('is-above');
      compText.textContent = `Seu preço está ${formatarBRL(diff)} (${diffPct}) acima do concorrente (${formatarBRL(precoConcorrente)}).`;
    } else if (diff < 0) {
      compBanner.classList.add('is-below');
      compText.textContent = `Seu preço está ${formatarBRL(Math.abs(diff))} (${diffPct}) abaixo do concorrente (${formatarBRL(precoConcorrente)}).`;
    } else {
      compBanner.classList.add('is-equal');
      compText.textContent = `Seu preço está igual ao do concorrente (${formatarBRL(precoConcorrente)}).`;
    }
  } else {
    compText.textContent = 'Adicione anúncios concorrentes ou informe um preço de referência para comparar.';
  }

  // Re-render live profit simulations inside competitor cards whenever inputs change
  if (state.resultadosSalvos.length > 0) {
    renderizarConcorrentes();
  }
}

function getLabelPeso(pesoVal) {
  const mapa = {
    '0.5': 'Até 500 g',
    '1': '500 g a 1 kg',
    '2': '1 kg a 2 kg',
    '5': '2 kg a 5 kg',
    '10': '5 kg a 10 kg'
  };
  return mapa[String(pesoVal)] || 'Até 500 g';
}

/* Category Sheet */
function renderizarOpcoesCategoria(filtro = '') {
  const listEl = document.getElementById('categoriaSheetList');
  listEl.innerHTML = '';

  const termo = filtro.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtradas = CATEGORIAS.filter(cat => {
    if (!termo) return true;
    const normNome = cat.nome.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return normNome.includes(termo);
  });

  if (filtradas.length === 0) {
    listEl.innerHTML = '<div class="sheet-empty">Nenhuma categoria encontrada para essa busca.</div>';
    return;
  }

  filtradas.forEach(cat => {
    const selected = cat.id === state.categoria;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cat-option' + (selected ? ' is-selected' : '');
    btn.setAttribute('role', 'option');
    btn.setAttribute('aria-selected', String(selected));

    const left = document.createElement('div');
    left.className = 'cat-option-left';

    const name = document.createElement('span');
    name.className = 'cat-option-name';
    name.textContent = cat.nome;

    const rates = document.createElement('div');
    rates.className = 'cat-option-rates';

    const tagC = document.createElement('span');
    tagC.className = 'rate-tag' + (selected && state.tipoAnuncio === 'classico' ? ' active' : '');
    tagC.textContent = `Clássico ${Math.round(cat.classico * 100)}%`;

    const tagP = document.createElement('span');
    tagP.className = 'rate-tag' + (selected && state.tipoAnuncio === 'premium' ? ' active' : '');
    tagP.textContent = `Premium ${Math.round(cat.premium * 100)}%`;

    rates.appendChild(tagC);
    rates.appendChild(tagP);
    left.appendChild(name);
    left.appendChild(rates);

    const check = document.createElement('span');
    check.className = 'cat-option-check';
    check.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

    btn.appendChild(left);
    btn.appendChild(check);

    btn.addEventListener('click', () => {
      state.categoria = cat.id;
      atualizarControlesUI();
      calcularLucro();
      salvarEstado();
      fecharSheetCategoria();
    });

    listEl.appendChild(btn);
  });
}

function abrirSheetCategoria() {
  const backdrop = document.getElementById('categoriaSheetBackdrop');
  const searchInput = document.getElementById('buscaCategoriaInput');
  searchInput.value = '';
  renderizarOpcoesCategoria('');
  backdrop.classList.add('is-open');
  backdrop.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';

  if (window.innerWidth > 640) {
    setTimeout(() => searchInput.focus(), 120);
  }
}

function fecharSheetCategoria() {
  const backdrop = document.getElementById('categoriaSheetBackdrop');
  backdrop.classList.remove('is-open');
  backdrop.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

/* ML Search Shortcuts */
function montarSlugML(termo) {
  return termo
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function renderizarAtalhosML(termo) {
  const container = document.getElementById('atalhosML');
  container.innerHTML = '';

  const limpo = termo.trim();
  if (!limpo) {
    const hint = document.createElement('span');
    hint.className = 'ml-shortcut-hint';
    hint.textContent = 'Digite o nome do produto para gerar atalhos diretos (Menor preço, Full, Frete grátis).';
    container.appendChild(hint);
    return;
  }

  const slug = montarSlugML(limpo) || encodeURIComponent(limpo);
  const atalhos = [
    { label: 'Mais relevantes', url: `https://lista.mercadolivre.com.br/${slug}` },
    { label: 'Menor preço', url: `https://lista.mercadolivre.com.br/${slug}_OrderId_PRICE_NoIndex_True` },
    { label: 'Envio Full', url: `https://lista.mercadolivre.com.br/${slug}_Envio_Full_NoIndex_True` },
    { label: 'Frete grátis', url: `https://lista.mercadolivre.com.br/${slug}_CostoEnvio_Gratis_NoIndex_True` }
  ];

  atalhos.forEach(item => {
    const a = document.createElement('a');
    a.className = 'ml-shortcut-link';
    a.href = item.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = `${item.label} ↗`;
    container.appendChild(a);
  });
}

function abrirBuscaML() {
  const termo = document.getElementById('buscaProduto').value.trim();
  if (!termo) {
    mostrarToast('Digite o nome de um produto para abrir no Mercado Livre');
    document.getElementById('buscaProduto').focus();
    return;
  }
  const slug = montarSlugML(termo) || encodeURIComponent(termo);
  window.open(`https://lista.mercadolivre.com.br/${slug}`, '_blank', 'noopener,noreferrer');
}

/* Competitor Comparator & Smart Paste */
function alternarModoConcorrente(modo) {
  state.modoConcorrente = modo;
  document.querySelectorAll('[data-modo-concorrente]').forEach(btn => {
    const active = btn.dataset.modoConcorrente === modo;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  document.getElementById('painelModoManual').classList.toggle('hidden', modo !== 'manual');
  document.getElementById('painelModoColar').classList.toggle('hidden', modo !== 'colar');
}

function atualizarFormTagsUI() {
  const mapa = [
    ['tagConcFull', 'full'],
    ['tagConcFreteGratis', 'freteGratis'],
    ['tagConcPremium', 'premium']
  ];
  mapa.forEach(([id, key]) => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.classList.toggle('is-active', state.formTags[key]);
    btn.setAttribute('aria-pressed', String(state.formTags[key]));
  });
}

function normalizarUrlSegura(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return '';
}

function adicionarConcorrenteManual() {
  const tituloEl = document.getElementById('concTitulo');
  const precoEl = document.getElementById('concPreco');
  const urlEl = document.getElementById('concUrl');

  const preco = parseNumero('concPreco');
  if (preco <= 0) {
    mostrarToast('Informe o preço do concorrente para adicionar');
    precoEl.focus();
    return;
  }

  const buscaPadrao = document.getElementById('buscaProduto').value.trim();
  const titulo = tituloEl.value.trim() || (buscaPadrao ? `${buscaPadrao} (Concorrente ${state.resultadosSalvos.length + 1})` : `Concorrente ${state.resultadosSalvos.length + 1}`);
  const permalink = normalizarUrlSegura(urlEl.value);

  state.resultadosSalvos.unshift({
    id: Date.now() + Math.random(),
    title: titulo,
    price: preco,
    permalink,
    full: state.formTags.full,
    freteGratis: state.formTags.freteGratis,
    premium: state.formTags.premium
  });

  tituloEl.value = '';
  precoEl.value = '';
  urlEl.value = '';
  state.formTags = { full: false, freteGratis: false, premium: false };
  atualizarFormTagsUI();

  state.listaRecolhida = false;
  document.getElementById('listaConcorrentes').classList.remove('is-collapsed');
  document.getElementById('btnRecolherLista').textContent = 'Recolher';

  if (parseNumero('precoConcorrente') <= 0) {
    document.getElementById('precoConcorrente').value = preco.toFixed(2);
  }

  renderizarConcorrentes();
  calcularLucro();
  salvarEstado();
  mostrarToast(`Concorrente adicionado (${formatarBRL(preco)})`);
}

function decodificarQuotedPrintableUTF8(str) {
  const semQuebras = str.replace(/=\r?\n/g, '');
  const bytes = [];
  for (let i = 0; i < semQuebras.length; i++) {
    if (semQuebras[i] === '=' && /^[0-9A-Fa-f]{2}$/.test(semQuebras.slice(i + 1, i + 3))) {
      bytes.push(parseInt(semQuebras.slice(i + 1, i + 3), 16));
      i += 2;
    } else {
      bytes.push(semQuebras.charCodeAt(i) & 0xff);
    }
  }
  try {
    return new TextDecoder('utf-8').decode(new Uint8Array(bytes));
  } catch (e) {
    return semQuebras;
  }
}

function decodificarMHTML(rawText) {
  if (!/MIME-Version:|Content-Type:\s*multipart\/related/i.test(rawText.slice(0, 2000))) {
    return rawText;
  }

  const boundaryMatch = rawText.match(/boundary="?([^"\r\n;]+)"?/i);
  if (!boundaryMatch) return rawText;

  const partes = rawText.split('--' + boundaryMatch[1]);
  for (const parte of partes) {
    if (/Content-Type:\s*text\/html/i.test(parte)) {
      const sepMatch = parte.match(/\r?\n\r?\n/);
      if (!sepMatch) continue;
      const cabecalho = parte.slice(0, sepMatch.index);
      const corpo = parte.slice(sepMatch.index + sepMatch[0].length);
      if (/Content-Transfer-Encoding:\s*quoted-printable/i.test(cabecalho)) {
        return decodificarQuotedPrintableUTF8(corpo);
      }
      return corpo;
    }
  }
  return rawText;
}

function deduplicarConcorrentes(lista) {
  const vistos = new Set();
  const resultado = [];
  for (const item of lista) {
    const chaveTitulo = (item.title || '').toLowerCase().replace(/\s+/g, ' ').trim().slice(0, 60);
    const chave = `${chaveTitulo}|${Number(item.price).toFixed(2)}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    resultado.push(item);
  }
  return resultado;
}

function extrairPrecoElementoAndes(el) {
  if (!el) return 0;
  const fracaoEl = el.querySelector('.andes-money-amount__fraction');
  if (fracaoEl) {
    const fracao = (fracaoEl.textContent || '').replace(/[^\d]/g, '');
    const centsEl = el.querySelector('.andes-money-amount__cents');
    const cents = centsEl ? (centsEl.textContent || '').replace(/[^\d]/g, '') : '';
    if (fracao) {
      return parseFloat(cents ? `${fracao}.${cents.padEnd(2, '0').slice(0, 2)}` : fracao) || 0;
    }
  }
  const m = (el.textContent || '').match(/R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/i);
  return m ? parsePrecoTexto(m[1]) : 0;
}

function extrairConcorrentesDeHTML(rawText) {
  if (!rawText || typeof DOMParser === 'undefined') return [];
  const html = decodificarMHTML(rawText);
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const encontrados = [];

  // Select top-level search result items
  let cards = Array.from(doc.querySelectorAll('li.ui-search-layout__item'));
  if (cards.length === 0) {
    cards = Array.from(doc.querySelectorAll('.poly-card, .ui-search-result__wrapper, [class*="ui-search-result"]'))
      .filter(el => !el.parentElement || !el.parentElement.closest('.poly-card, .ui-search-result__wrapper'));
  }

  for (const card of cards) {
    const linkEl =
      card.querySelector('a.poly-component__title') ||
      card.querySelector('a.ui-search-link__title-card') ||
      card.querySelector('a.ui-search-item__group__element') ||
      card.querySelector('h2 a, h3 a') ||
      card.querySelector('a[href*="mercadolivre.com.br"]');

    const titleEl =
      linkEl ||
      card.querySelector('.poly-component__title, .ui-search-item__title, h2, h3');

    const title = (titleEl ? titleEl.textContent : '').replace(/\s+/g, ' ').trim();
    if (!title || title.length < 3) continue;

    // Extract current price (excluding crossed-out previous prices and installments)
    let preco = 0;
    const currentPriceContainer =
      card.querySelector('.poly-price__current') ||
      card.querySelector('.ui-search-price__second-line');

    if (currentPriceContainer) {
      const amountEl = currentPriceContainer.querySelector('.andes-money-amount') || currentPriceContainer;
      preco = extrairPrecoElementoAndes(amountEl);
    }

    if (preco <= 0) {
      const amounts = Array.from(card.querySelectorAll('.andes-money-amount'))
        .filter(el => !el.classList.contains('andes-money-amount--previous'))
        .filter(el => !el.closest('s, del, .poly-price__installments, .ui-search-installments, .poly-phrase-label'));
      for (const amt of amounts) {
        preco = extrairPrecoElementoAndes(amt);
        if (preco > 0) break;
      }
    }

    if (preco <= 0) continue;

    let permalink = '';
    if (linkEl) {
      const href = linkEl.getAttribute('href') || '';
      if (/^https?:\/\//i.test(href)) {
        permalink = href.split('#')[0];
      }
    }

    const textoCard = (card.textContent || '').replace(/\s+/g, ' ');
    const installmentsEl = card.querySelector('.poly-price__installments, .ui-search-installments');
    const shippingEl = card.querySelector('.poly-component__shipping, .ui-search-item__shipping, .poly-component__shipped-from');
    const fullSvg = card.querySelector('svg[aria-label*="Full" i], [aria-label*="enviado pelo full" i], [class*="poly-shipping__full"], [class*="ui-search-icon--full"]');

    const textoParcelas = installmentsEl ? installmentsEl.textContent : textoCard;
    const textoFrete = shippingEl ? shippingEl.textContent : textoCard;

    const premium = /sem\s+juros/i.test(textoParcelas);
    const freteGratis = /frete\s+gr[aá]tis|envio\s+gr[aá]tis|chega\s+gr[aá]tis/i.test(textoFrete);
    const full = Boolean(fullSvg) || /\bfull\b|enviado\s+pelo\s*full/i.test(textoCard);

    encontrados.push({
      id: Date.now() + Math.random(),
      title: title.slice(0, 140),
      price: preco,
      permalink: normalizarUrlSegura(permalink),
      full,
      freteGratis,
      premium
    });
  }

  // JSON-LD fallback if DOM selectors returned nothing
  if (encontrados.length === 0) {
    const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
    for (const sc of scripts) {
      try {
        const json = JSON.parse(sc.textContent || '{}');
        const graph = Array.isArray(json) ? json : (json['@graph'] || [json]);
        for (const node of graph) {
          const items = node && node.itemListElement ? node.itemListElement : [node];
          for (const entry of items) {
            const prod = entry && entry.item ? entry.item : entry;
            if (!prod || !prod.name) continue;
            const offers = Array.isArray(prod.offers) ? prod.offers[0] : prod.offers;
            const preco = offers ? parseFloat(offers.price) : 0;
            if (preco > 0) {
              encontrados.push({
                id: Date.now() + Math.random(),
                title: String(prod.name).trim().slice(0, 140),
                price: preco,
                permalink: normalizarUrlSegura(prod.url || (offers && offers.url) || ''),
                full: false,
                freteGratis: false,
                premium: false
              });
            }
          }
        }
      } catch (e) {}
    }
  }

  return deduplicarConcorrentes(encontrados);
}

function extrairConcorrentesDeTexto(textoBruto) {
  if (!textoBruto || !textoBruto.trim()) return [];

  // If user pasted raw HTML/MHTML source directly into the box
  if (/<html|poly-card|ui-search-layout__item|MIME-Version:/i.test(textoBruto)) {
    const doHtml = extrairConcorrentesDeHTML(textoBruto);
    if (doHtml.length > 0) return doHtml;
  }

  // Normalize ML mobile/desktop copy patterns like "R$\n289\n,90" into "R$ 289,90"
  const texto = textoBruto
    .replace(/R\$\s*\n+\s*(\d[\d.]*)\s*(?:\n+\s*,(\d{2}))?/gi, (_, inteiro, cent) => {
      return cent ? `R$ ${inteiro},${cent}` : `R$ ${inteiro}`;
    })
    .replace(/\r/g, '');

  const linhas = texto.split('\n').map(l => l.trim()).filter(Boolean);
  const encontrados = [];
  let bufferLinhas = [];
  let urlPendente = '';

  const regexPrecoRS = /(?<!\d+x\s*(?:de\s*)?)R\$\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)/gi;
  const regexParcela = /\b\d+\s*x\s*(?:de\s*)?R\$/i;
  const regexUrl = /(https?:\/\/[^\s]+)/i;
  const regexFiltroFaixa = /^(at[eé]|mais\s+de|acima\s+de|a\s+partir\s+de|de)\s+R\$|R\$\s*[\d.,]+\s+(a|at[eé])\s+R\$|frete\s+gr[aá]tis\s+a\s+partir\s+de\s+R\$/i;
  const regexRuidoNav = /^(ordenar\s+por|mais\s+relevantes|menor\s+pre[cç]o|maior\s+pre[cç]o|filtros?|categorias?|lojas?\s+oficiais?|condi[cç][aã]o|novo|usado|recondicionado|avalia[cç][aã]o|resultados?|buscar\s+produtos|patrocinado|mais\s+vendido|recomendado|oferta\s+do\s+dia|cupom|aplicar|limpar\s+filtros?|ir\s+para|pular\s+para|cep|informe\s+seu\s+cep|entre|crie\s+a\s+sua\s+conta|compras|favoritos|\d[\d.]*\s+resultados?|\d[\d.,]*\s*\(\d+\)|\d\.\d\s*\(\d+\)|\(\d+\)|por\s+[A-Z0-9\s]+)$/i;

  function registrarItem(trecho, precoNum, urlItem) {
    if (precoNum <= 0) return;
    let tituloLimpo = trecho
      .replace(/https?:\/\/[^\s]+/gi, '')
      .replace(/R\$\s*\d[\d.,]*/gi, '')
      .replace(/\b\d+\s*x\s*(?:de\s*)?[\d.,]+\s*(?:sem juros)?/gi, '')
      .replace(/\b\d+%\s*OFF\b/gi, '')
      .replace(/\b(frete\s+gr[aá]tis|envio\s+gr[aá]tis|chega\s+gr[aá]tis(\s+\w+)?|enviado\s+pelo\s*full|full|sem\s+juros|patrocinado|mais\s+vendido|oferta\s+do\s+dia)\b/gi, '')
      .replace(/[|•·–—]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    // If a crossed-out original price was just added and the very next line has the discounted price with no new title
    if (tituloLimpo.length < 3 && encontrados.length > 0 && bufferLinhas.length === 0) {
      const ultimo = encontrados[encontrados.length - 1];
      if (precoNum < ultimo.price || /%\s*OFF/i.test(trecho)) {
        ultimo.price = precoNum;
        if (/\bfull\b/i.test(trecho)) ultimo.full = true;
        if (/frete\s+gr[aá]tis|envio\s+gr[aá]tis|chega\s+gr[aá]tis/i.test(trecho)) ultimo.freteGratis = true;
        if (/sem\s+juros|premium/i.test(trecho)) ultimo.premium = true;
        return;
      }
    }

    if (tituloLimpo.length < 3) {
      const busca = document.getElementById('buscaProduto').value.trim();
      tituloLimpo = busca ? `${busca} (Concorrente)` : 'Anúncio Mercado Livre';
    }

    encontrados.push({
      id: Date.now() + Math.random(),
      title: tituloLimpo.slice(0, 140),
      price: precoNum,
      permalink: normalizarUrlSegura(urlItem),
      full: /\bfull\b/i.test(trecho),
      freteGratis: /frete\s+gr[aá]tis|envio\s+gr[aá]tis|chega\s+gr[aá]tis/i.test(trecho),
      premium: /sem\s+juros|premium/i.test(trecho)
    });
  }

  for (const linha of linhas) {
    // Skip ML sidebar price-range filters like "Até R$ 150", "R$ 150 a R$ 350"
    if (regexFiltroFaixa.test(linha)) {
      bufferLinhas = [];
      continue;
    }

    const urlMatch = linha.match(regexUrl);
    if (urlMatch) {
      urlPendente = urlMatch[1];
    }

    // Ignore installment-only lines like "em 10x R$ 28,99 sem juros"
    if (regexParcela.test(linha) && !/^[^x]*R\$/i.test(linha.split(/\d+\s*x/i)[0])) {
      if (/sem\s+juros/i.test(linha) && encontrados.length > 0) {
        encontrados[encontrados.length - 1].premium = true;
      }
      continue;
    }

    const matches = [...linha.matchAll(regexPrecoRS)];
    if (matches.length > 0) {
      const ultimoPreco = parsePrecoTexto(matches[matches.length - 1][1]);
      const contexto = bufferLinhas.concat([linha]).join(' ');
      registrarItem(contexto, ultimoPreco, urlPendente);
      bufferLinhas = [];
      urlPendente = '';
    } else if (/^\d{1,3}(?:\.\d{3})*,\d{2}$/.test(linha) || /^\d+,\d{2}$/.test(linha)) {
      const precoAvulso = parsePrecoTexto(linha);
      const contexto = bufferLinhas.join(' ');
      registrarItem(contexto, precoAvulso, urlPendente);
      bufferLinhas = [];
      urlPendente = '';
    } else {
      // Attach trailing tags/URL/badges to the immediately previous found item
      if (encontrados.length > 0 && bufferLinhas.length === 0) {
        const ultimo = encontrados[encontrados.length - 1];
        if (urlMatch && !ultimo.permalink) {
          ultimo.permalink = normalizarUrlSegura(urlMatch[1]);
          urlPendente = '';
          continue;
        }
        if (/^(frete\s+gr[aá]tis.*|full|chega\s+gr[aá]tis.*|envio\s+full.*|enviado\s+pelo\s*full.*|\d+%\s*OFF|sem\s+juros.*|em\s+at[eé]\s+\d+x.*)$/i.test(linha)) {
          if (/full/i.test(linha)) ultimo.full = true;
          if (/gr[aá]tis/i.test(linha)) ultimo.freteGratis = true;
          if (/sem\s+juros/i.test(linha)) ultimo.premium = true;
          continue;
        }
      }
      if (regexRuidoNav.test(linha) || linha.length < 3) {
        continue;
      }
      bufferLinhas.push(linha);
      if (bufferLinhas.length > 3) bufferLinhas.shift();
    }
  }

  return deduplicarConcorrentes(encontrados);
}

function adicionarListaImportada(itens, origemLabel) {
  if (!itens || itens.length === 0) {
    mostrarToast(`Nenhum anúncio encontrado ${origemLabel}.`);
    return;
  }

  state.resultadosSalvos = deduplicarConcorrentes(itens.concat(state.resultadosSalvos));
  state.listaRecolhida = false;
  state.filtroConcorrente = 'todos';
  document.getElementById('listaConcorrentes').classList.remove('is-collapsed');
  document.getElementById('btnRecolherLista').textContent = 'Recolher';

  if (parseNumero('precoConcorrente') <= 0) {
    const menor = Math.min(...state.resultadosSalvos.map(i => Number(i.price) || Infinity));
    if (Number.isFinite(menor)) {
      document.getElementById('precoConcorrente').value = menor.toFixed(2);
    }
  }

  renderizarConcorrentes();
  calcularLucro();
  salvarEstado();
  mostrarToast(`${itens.length} anúncio(s) importado(s) ${origemLabel}!`);
}

function importarTextoColado() {
  const textarea = document.getElementById('concTextoColado');
  const itens = extrairConcorrentesDeTexto(textarea.value);
  if (itens.length === 0) {
    mostrarToast('Nenhum anúncio com preço encontrado no texto');
    textarea.focus();
    return;
  }
  textarea.value = '';
  adicionarListaImportada(itens, 'do texto');
}

function importarArquivoML(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const conteudo = String(reader.result || '');
    let itens = extrairConcorrentesDeHTML(conteudo);
    if (itens.length === 0) {
      itens = extrairConcorrentesDeTexto(conteudo);
    }
    adicionarListaImportada(itens, 'da página salva');
  };
  reader.onerror = () => {
    mostrarToast('Não foi possível ler o arquivo selecionado');
  };
  reader.readAsText(file, 'utf-8');
}

async function colarDaAreaTransferencia() {
  try {
    if (!navigator.clipboard || !navigator.clipboard.readText) {
      mostrarToast('Cole manualmente na caixa de texto acima');
      return;
    }
    const texto = await navigator.clipboard.readText();
    if (!texto) {
      mostrarToast('Área de transferência vazia');
      return;
    }
    document.getElementById('concTextoColado').value = texto;
    mostrarToast('Texto colado! Clique em "Extrair anúncios"');
  } catch (e) {
    mostrarToast('Permissão negada — cole manualmente na caixa acima');
  }
}

function getEstatisticasConcorrentes(lista = state.resultadosSalvos) {
  const precos = lista
    .map(i => Number(i.price))
    .filter(p => Number.isFinite(p) && p > 0);
  if (precos.length === 0) return null;
  const menor = Math.min(...precos);
  const maior = Math.max(...precos);
  const medio = precos.reduce((acc, p) => acc + p, 0) / precos.length;
  return { menor, medio, maior };
}

function aplicarPrecoParaCompetir(novoPrecoVenda, precoRefConcorrente, mensagem) {
  const precoFinal = Math.max(0.01, Number(novoPrecoVenda) || 0);
  document.getElementById('precoVenda').value = precoFinal.toFixed(2);
  if (precoRefConcorrente > 0) {
    document.getElementById('precoConcorrente').value = Number(precoRefConcorrente).toFixed(2);
  }
  calcularLucro();
  salvarEstado();
  const sim = simularLucroParaPreco(precoFinal);
  const resumoLucro = sim.lucro >= 0
    ? `Lucro: ${formatarBRL(sim.lucro)} (${formatarPct(sim.margem)})`
    : `Prejuízo: ${formatarBRL(sim.lucro)}`;
  mostrarToast(`${mensagem} · ${resumoLucro}`);
}

function alternarRecolherLista() {
  state.listaRecolhida = !state.listaRecolhida;
  const listaEl = document.getElementById('listaConcorrentes');
  const btn = document.getElementById('btnRecolherLista');
  if (state.listaRecolhida) {
    listaEl.classList.add('is-collapsed');
    btn.textContent = 'Expandir';
  } else {
    listaEl.classList.remove('is-collapsed');
    btn.textContent = 'Recolher';
  }
}

function alternarOrdemConcorrentes() {
  state.ordemConcorrentes = state.ordemConcorrentes === 'preco' ? 'recente' : 'preco';
  document.getElementById('btnOrdenarLista').textContent =
    state.ordemConcorrentes === 'preco' ? 'Ordem: Menor preço' : 'Ordem: Recentes';
  renderizarConcorrentes();
}

function removerConcorrente(id) {
  state.resultadosSalvos = state.resultadosSalvos.filter(item => item.id !== id);
  renderizarConcorrentes();
  salvarEstado();
  mostrarToast('Concorrente removido');
}

function limparListaConcorrentes() {
  state.resultadosSalvos = [];
  state.filtroConcorrente = 'todos';
  renderizarConcorrentes();
  salvarEstado();
  mostrarToast('Lista de concorrentes limpa');
}

async function copiarTitulo(titulo, btnEl) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(titulo);
    } else {
      const temp = document.createElement('textarea');
      temp.value = titulo;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    const original = btnEl.textContent;
    btnEl.textContent = 'Copiado!';
    mostrarToast('Título copiado');
    setTimeout(() => { btnEl.textContent = original; }, 1500);
  } catch (e) {
    mostrarToast('Não foi possível copiar automaticamente');
  }
}

function filtrarListaConcorrentes(lista, filtro) {
  if (filtro === 'full') return lista.filter(i => i.full);
  if (filtro === 'freteGratis') return lista.filter(i => i.freteGratis);
  if (filtro === 'premium') return lista.filter(i => i.premium);
  if (filtro === 'classico') return lista.filter(i => !i.premium);
  if (filtro === 'lucrativos') {
    return lista.filter(i => simularLucroParaPreco(Number(i.price) || 0).lucro > 0);
  }
  return lista;
}

function atualizarChipsFiltro() {
  const bar = document.getElementById('filtrosConcorrentes');
  if (!bar) return;

  if (state.resultadosSalvos.length < 2) {
    bar.classList.add('hidden');
    return;
  }

  bar.classList.remove('hidden');
  const labels = {
    todos: 'Todos',
    full: '⚡ Full',
    freteGratis: 'Frete grátis',
    premium: 'Premium',
    classico: 'Clássico',
    lucrativos: 'Lucrativos'
  };

  bar.querySelectorAll('[data-filtro-comp]').forEach(btn => {
    const key = btn.dataset.filtroComp;
    const count = filtrarListaConcorrentes(state.resultadosSalvos, key).length;
    btn.textContent = `${labels[key]} (${count})`;
    btn.classList.toggle('is-active', state.filtroConcorrente === key);
  });
}

function renderizarConcorrentes() {
  const listaEl = document.getElementById('listaConcorrentes');
  const controlesEl = document.getElementById('controlesLista');
  const resumoListaEl = document.getElementById('resumoLista');
  const resumoMercadoBox = document.getElementById('resumoMercadoBox');
  const filtrosBar = document.getElementById('filtrosConcorrentes');

  listaEl.innerHTML = '';

  const stats = getEstatisticasConcorrentes(state.resultadosSalvos);
  if (!stats || state.resultadosSalvos.length === 0) {
    resumoMercadoBox.classList.add('hidden');
    if (filtrosBar) filtrosBar.classList.add('hidden');
    controlesEl.style.display = 'none';
    listaEl.innerHTML = '<div class="status-box">Nenhum anúncio importado ainda. Abra a busca do Mercado Livre acima, salve a página (.html/.mhtml) ou copie o texto da pesquisa para comparar todos os concorrentes de uma vez.</div>';
    return;
  }

  resumoMercadoBox.classList.remove('hidden');
  document.getElementById('kpiMenorPreco').textContent = formatarBRL(stats.menor);
  document.getElementById('kpiMedioPreco').textContent = formatarBRL(stats.medio);
  document.getElementById('kpiMaiorPreco').textContent = formatarBRL(stats.maior);

  atualizarChipsFiltro();

  const filtrados = filtrarListaConcorrentes(state.resultadosSalvos, state.filtroConcorrente);
  controlesEl.style.display = 'flex';
  resumoListaEl.textContent = state.filtroConcorrente === 'todos'
    ? `${state.resultadosSalvos.length} anúncio(s) comparado(s)`
    : `Exibindo ${filtrados.length} de ${state.resultadosSalvos.length} anúncio(s)`;

  if (filtrados.length === 0) {
    listaEl.innerHTML = '<div class="status-box">Nenhum anúncio corresponde a esse filtro. Selecione "Todos" para ver a lista completa.</div>';
    return;
  }

  const ordenados = [...filtrados];
  if (state.ordemConcorrentes === 'preco') {
    ordenados.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
  }

  const custoTotalInformado = parseNumero('custoAquisicao') + parseNumero('custoFixo');

  ordenados.forEach(item => {
    const precoItem = Number(item.price) || 0;
    const isCheapest = state.resultadosSalvos.length > 1 && Math.abs(precoItem - stats.menor) < 0.005;

    const card = document.createElement('article');
    card.className = 'competitor-item' + (isCheapest ? ' is-cheapest' : '');

    const top = document.createElement('div');
    top.className = 'competitor-top';

    const info = document.createElement('div');
    info.className = 'competitor-info';

    if (item.permalink) {
      const link = document.createElement('a');
      link.className = 'competitor-title';
      link.href = item.permalink;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = item.title;
      info.appendChild(link);
    } else {
      const spanTitle = document.createElement('span');
      spanTitle.className = 'competitor-title';
      spanTitle.textContent = item.title;
      info.appendChild(spanTitle);
    }

    const badges = document.createElement('div');
    badges.className = 'competitor-badges';
    if (isCheapest) {
      const b = document.createElement('span');
      b.className = 'comp-badge is-lowest';
      b.textContent = 'Menor preço';
      badges.appendChild(b);
    }

    const bTipo = document.createElement('span');
    bTipo.className = 'comp-badge ' + (item.premium ? 'is-premium' : 'is-classic');
    bTipo.textContent = item.premium ? 'Premium (sem juros)' : 'Clássico';
    badges.appendChild(bTipo);

    if (item.full) {
      const b = document.createElement('span');
      b.className = 'comp-badge is-full';
      b.textContent = '⚡ Full';
      badges.appendChild(b);
    }
    if (item.freteGratis) {
      const b = document.createElement('span');
      b.className = 'comp-badge is-free';
      b.textContent = 'Frete grátis';
      badges.appendChild(b);
    }
    info.appendChild(badges);

    const precoEl = document.createElement('div');
    precoEl.className = 'competitor-price tabular';
    precoEl.textContent = formatarBRL(precoItem);

    top.appendChild(info);
    top.appendChild(precoEl);

    // Live profit simulation strip
    const sim = simularLucroParaPreco(precoItem);
    const simStrip = document.createElement('div');
    simStrip.className = 'competitor-sim tabular';
    if (custoTotalInformado > 0) {
      simStrip.classList.add(sim.lucro >= 0 ? 'is-profit' : 'is-loss');
      const leftTxt = document.createElement('span');
      leftTxt.textContent = sim.lucro >= 0
        ? `Se igualar: Lucro ${formatarBRL(sim.lucro)}`
        : `Se igualar: Prejuízo ${formatarBRL(sim.lucro)}`;
      const rightTxt = document.createElement('span');
      rightTxt.textContent = `Margem ${formatarPct(sim.margem)}`;
      simStrip.appendChild(leftTxt);
      simStrip.appendChild(rightTxt);
    } else {
      simStrip.textContent = `Líquido após ML + envio: ${formatarBRL(sim.lucro)} (informe o custo acima para ver o lucro)`;
    }

    // Actions
    const acoes = document.createElement('div');
    acoes.className = 'competitor-actions';

    const btnCompetir = document.createElement('button');
    btnCompetir.type = 'button';
    btnCompetir.className = 'btn-mini btn-mini-accent';
    btnCompetir.textContent = 'Competir (-R$ 1)';
    btnCompetir.addEventListener('click', () => {
      const alvo = Math.max(0.01, precoItem - 1);
      aplicarPrecoParaCompetir(alvo, precoItem, `Preço definido em ${formatarBRL(alvo)}`);
    });

    const btnComparar = document.createElement('button');
    btnComparar.type = 'button';
    btnComparar.className = 'btn-mini btn-mini-outline';
    btnComparar.textContent = 'Comparar';
    btnComparar.addEventListener('click', () => {
      document.getElementById('precoConcorrente').value = precoItem.toFixed(2);
      calcularLucro();
      salvarEstado();
      mostrarToast(`Referência: ${formatarBRL(precoItem)}`);
    });

    const btnCopiar = document.createElement('button');
    btnCopiar.type = 'button';
    btnCopiar.className = 'btn-mini btn-mini-outline';
    btnCopiar.textContent = 'Copiar título';
    btnCopiar.addEventListener('click', () => copiarTitulo(item.title, btnCopiar));

    const btnRemover = document.createElement('button');
    btnRemover.type = 'button';
    btnRemover.className = 'btn-mini btn-mini-delete';
    btnRemover.title = 'Remover concorrente';
    btnRemover.setAttribute('aria-label', 'Remover concorrente');
    btnRemover.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
    btnRemover.addEventListener('click', () => removerConcorrente(item.id));

    acoes.appendChild(btnCompetir);
    acoes.appendChild(btnComparar);
    acoes.appendChild(btnCopiar);
    acoes.appendChild(btnRemover);

    card.appendChild(top);
    card.appendChild(simStrip);
    card.appendChild(acoes);
    listaEl.appendChild(card);
  });
}

/* Persistence */
function salvarEstado() {
  const payload = {
    categoria: state.categoria,
    tipoAnuncio: state.tipoAnuncio,
    modalidadeEnvio: state.modalidadeEnvio,
    faixaPeso: state.faixaPeso,
    frete: state.frete,
    precoVenda: document.getElementById('precoVenda').value,
    custoAquisicao: document.getElementById('custoAquisicao').value,
    custoFixo: document.getElementById('custoFixo').value,
    buscaProduto: document.getElementById('buscaProduto').value,
    precoConcorrente: document.getElementById('precoConcorrente').value,
    resultadosSalvos: state.resultadosSalvos
  };

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    indicarSalvo();
  } catch (e) {}
}

function carregarEstado() {
  try {
    const rawV3 = localStorage.getItem(STORAGE_KEY);
    const rawLegacy = !rawV3 ? localStorage.getItem(LEGACY_STORAGE_KEY) : null;
    const raw = rawV3 || rawLegacy;
    if (!raw) return;
    const salvo = JSON.parse(raw);

    if (salvo.categoria && CATEGORIAS.some(c => c.id === salvo.categoria)) state.categoria = salvo.categoria;
    if (salvo.tipoAnuncio === 'classico' || salvo.tipoAnuncio === 'premium') state.tipoAnuncio = salvo.tipoAnuncio;

    // Only restore shipping selections from v3 (explicitly chosen by user)
    if (rawV3) {
      if (salvo.modalidadeEnvio === 'full' || salvo.modalidadeEnvio === 'flex') state.modalidadeEnvio = salvo.modalidadeEnvio;
      if (['0.5', '1', '2', '5', '10'].includes(String(salvo.faixaPeso))) state.faixaPeso = String(salvo.faixaPeso);
      if (salvo.frete === 'gratis' || salvo.frete === 'sem') state.frete = salvo.frete;
    }

    if (salvo.precoVenda !== undefined) document.getElementById('precoVenda').value = salvo.precoVenda;
    if (salvo.custoAquisicao !== undefined) document.getElementById('custoAquisicao').value = salvo.custoAquisicao;
    if (salvo.custoFixo !== undefined) document.getElementById('custoFixo').value = salvo.custoFixo;
    if (salvo.precoConcorrente !== undefined) document.getElementById('precoConcorrente').value = salvo.precoConcorrente;
    if (salvo.buscaProduto !== undefined) {
      document.getElementById('buscaProduto').value = salvo.buscaProduto;
    }

    if (Array.isArray(salvo.resultadosSalvos)) {
      state.resultadosSalvos = salvo.resultadosSalvos
        .filter(item => item && Number(item.price) > 0)
        .map((item, idx) => ({
          id: item.id || Date.now() + idx,
          title: item.title || 'Anúncio Mercado Livre',
          price: Number(item.price),
          permalink: normalizarUrlSegura(item.permalink),
          full: Boolean(item.full),
          freteGratis: Boolean(item.freteGratis),
          premium: Boolean(item.premium)
        }));
    }
  } catch (e) {}
}

function limparDadosSalvos() {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(LEGACY_STORAGE_KEY);
  state.categoria = 'eletronicos';
  state.tipoAnuncio = 'classico';
  state.modalidadeEnvio = '';
  state.faixaPeso = '';
  state.frete = '';
  state.resultadosSalvos = [];
  state.filtroConcorrente = 'todos';
  state.listaRecolhida = false;
  state.formTags = { full: false, freteGratis: false, premium: false };

  document.getElementById('precoVenda').value = '';
  document.getElementById('custoAquisicao').value = '';
  document.getElementById('custoFixo').value = '';
  document.getElementById('buscaProduto').value = '';
  document.getElementById('precoConcorrente').value = '';
  document.getElementById('concTitulo').value = '';
  document.getElementById('concPreco').value = '';
  document.getElementById('concUrl').value = '';
  document.getElementById('concTextoColado').value = '';
  const inputArq = document.getElementById('inputArquivoML');
  if (inputArq) inputArq.value = '';
  document.getElementById('listaConcorrentes').classList.remove('is-collapsed');

  atualizarFormTagsUI();
  atualizarControlesUI();
  renderizarAtalhosML('');
  renderizarConcorrentes();
  calcularLucro();
  mostrarToast('Dados limpos');
}

/* Bind Events */
function inicializar() {
  document.getElementById('btnAbrirCategorias').addEventListener('click', abrirSheetCategoria);
  document.getElementById('btnFecharCategorias').addEventListener('click', fecharSheetCategoria);
  document.getElementById('categoriaSheetBackdrop').addEventListener('click', e => {
    if (e.target === e.currentTarget) fecharSheetCategoria();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') fecharSheetCategoria();
  });
  document.getElementById('buscaCategoriaInput').addEventListener('input', e => {
    renderizarOpcoesCategoria(e.target.value);
  });

  document.querySelectorAll('[data-tipo-anuncio]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.tipoAnuncio = btn.dataset.tipoAnuncio;
      atualizarControlesUI();
      calcularLucro();
      salvarEstado();
    });
  });

  document.querySelectorAll('[data-modalidade]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.modalidade;
      state.modalidadeEnvio = state.modalidadeEnvio === val ? '' : val;
      atualizarControlesUI();
      calcularLucro();
      salvarEstado();
    });
  });

  document.querySelectorAll('[data-peso]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.peso;
      state.faixaPeso = state.faixaPeso === val ? '' : val;
      atualizarControlesUI();
      calcularLucro();
      salvarEstado();
    });
  });

  document.querySelectorAll('[data-frete]').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.frete;
      state.frete = state.frete === val ? '' : val;
      atualizarControlesUI();
      calcularLucro();
      salvarEstado();
    });
  });

  ['precoVenda', 'custoAquisicao', 'custoFixo', 'precoConcorrente'].forEach(id => {
    document.getElementById(id).addEventListener('input', () => {
      calcularLucro();
      salvarEstado();
    });
  });

  // Search shortcuts
  const buscaEl = document.getElementById('buscaProduto');
  buscaEl.addEventListener('input', e => {
    renderizarAtalhosML(e.target.value);
    salvarEstado();
  });
  buscaEl.addEventListener('keydown', e => {
    if (e.key === 'Enter') abrirBuscaML();
  });
  document.getElementById('btnAbrirML').addEventListener('click', abrirBuscaML);

  // Competitor modes
  document.querySelectorAll('[data-modo-concorrente]').forEach(btn => {
    btn.addEventListener('click', () => alternarModoConcorrente(btn.dataset.modoConcorrente));
  });

  // File upload (.html / .mhtml) + drag & drop
  const inputArq = document.getElementById('inputArquivoML');
  const dropzone = document.getElementById('dropzoneArquivoML');
  if (inputArq) {
    inputArq.addEventListener('change', e => {
      const file = e.target.files && e.target.files[0];
      if (file) importarArquivoML(file);
      e.target.value = '';
    });
  }
  if (dropzone) {
    ['dragenter', 'dragover'].forEach(evt => {
      dropzone.addEventListener(evt, e => {
        e.preventDefault();
        dropzone.classList.add('is-dragover');
      });
    });
    ['dragleave', 'drop'].forEach(evt => {
      dropzone.addEventListener(evt, e => {
        e.preventDefault();
        dropzone.classList.remove('is-dragover');
      });
    });
    dropzone.addEventListener('drop', e => {
      const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (file) importarArquivoML(file);
    });
  }

  // Filter chips
  document.querySelectorAll('[data-filtro-comp]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.filtroConcorrente = btn.dataset.filtroComp;
      renderizarConcorrentes();
    });
  });

  // Tag toggles
  document.getElementById('tagConcFull').addEventListener('click', () => {
    state.formTags.full = !state.formTags.full;
    atualizarFormTagsUI();
  });
  document.getElementById('tagConcFreteGratis').addEventListener('click', () => {
    state.formTags.freteGratis = !state.formTags.freteGratis;
    atualizarFormTagsUI();
  });
  document.getElementById('tagConcPremium').addEventListener('click', () => {
    state.formTags.premium = !state.formTags.premium;
    atualizarFormTagsUI();
  });

  // Add / Extract competitors
  document.getElementById('btnAdicionarConcorrente').addEventListener('click', adicionarConcorrenteManual);
  ['concTitulo', 'concPreco', 'concUrl'].forEach(id => {
    document.getElementById(id).addEventListener('keydown', e => {
      if (e.key === 'Enter') adicionarConcorrenteManual();
    });
  });
  document.getElementById('btnColarClipboard').addEventListener('click', colarDaAreaTransferencia);
  document.getElementById('btnExtrairConcorrentes').addEventListener('click', importarTextoColado);

  // Market summary quick-compete buttons
  document.getElementById('btnBaterMenor').addEventListener('click', () => {
    const stats = getEstatisticasConcorrentes();
    if (!stats) return;
    const alvo = Math.max(0.01, stats.menor - 1);
    aplicarPrecoParaCompetir(alvo, stats.menor, `Batendo o menor preço (${formatarBRL(alvo)})`);
  });
  document.getElementById('btnIgualarMenor').addEventListener('click', () => {
    const stats = getEstatisticasConcorrentes();
    if (!stats) return;
    aplicarPrecoParaCompetir(stats.menor, stats.menor, `Igualando o menor preço (${formatarBRL(stats.menor)})`);
  });
  document.getElementById('btnUsarMedia').addEventListener('click', () => {
    const stats = getEstatisticasConcorrentes();
    if (!stats) return;
    aplicarPrecoParaCompetir(stats.medio, stats.medio, `Usando preço médio (${formatarBRL(stats.medio)})`);
  });

  // List controls
  document.getElementById('btnOrdenarLista').addEventListener('click', alternarOrdemConcorrentes);
  document.getElementById('btnRecolherLista').addEventListener('click', alternarRecolherLista);
  document.getElementById('btnLimparConcorrentes').addEventListener('click', limparListaConcorrentes);
  document.getElementById('btnLimparTopo').addEventListener('click', limparDadosSalvos);

  document.getElementById('btnVerResumoMobile').addEventListener('click', () => {
    document.getElementById('secaoResultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  carregarEstado();
  atualizarFormTagsUI();
  atualizarControlesUI();
  renderizarAtalhosML(buscaEl.value);
  renderizarConcorrentes();
  calcularLucro();
}

document.addEventListener('DOMContentLoaded', inicializar);
