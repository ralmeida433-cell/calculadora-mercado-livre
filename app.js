const STORAGE_KEY = 'calculadora_ml_estado_v2';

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

const LIMITE_POR_PAGINA = 10;

const state = {
  categoria: 'eletronicos',
  tipoAnuncio: 'classico',
  modalidadeEnvio: 'full',
  faixaPeso: '0.5',
  frete: 'gratis',
  resultadosSalvos: [],
  termoAtual: '',
  offsetAtual: 0,
  totalResultados: 0,
  listaRecolhida: false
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
  }, 2200);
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

function calcularCustoEnvio(precoVenda, modalidade, peso, freteOpcao) {
  if (precoVenda <= 0) return 0;
  if (precoVenda < 79) {
    if (modalidade === 'flex') {
      return Math.min(precoVenda * 0.5, 6.50);
    }
    let operacional = 6.25;
    if (peso <= 0.5) operacional = 5.65;
    else if (peso <= 1) operacional = 6.50;
    else if (peso <= 2) operacional = 8.15;
    else operacional = 11.90;
    return precoVenda < 19 ? Math.min(precoVenda * 0.5, operacional) : operacional;
  }
  if (freteOpcao === 'sem') return 0;
  if (peso <= 0.5) return 18.90;
  if (peso <= 1) return 21.90;
  if (peso <= 2) return 25.90;
  if (peso <= 5) return 34.90;
  return 48.90;
}

function calcularPontoEquilibrio(totalCustos, aliquota, modalidade, peso, freteOpcao) {
  if (totalCustos <= 0) return 0;
  const candidatos = [];

  const freteAlto = calcularCustoEnvio(79, modalidade, peso, freteOpcao);
  const pAlto = (totalCustos + freteAlto) / (1 - aliquota);
  if (pAlto >= 79) candidatos.push(pAlto);

  const freteMedio = calcularCustoEnvio(50, modalidade, peso, freteOpcao);
  const pMedio = (totalCustos + freteMedio) / (1 - aliquota);
  if (pMedio >= 19 && pMedio < 79) candidatos.push(pMedio);

  const pBaixoMetade = totalCustos / (0.5 - aliquota);
  if (pBaixoMetade > 0 && pBaixoMetade < 19) candidatos.push(pBaixoMetade);

  const freteOp = modalidade === 'flex' ? 6.50 : calcularCustoEnvio(50, modalidade, peso, freteOpcao);
  const pBaixoFixo = (totalCustos + freteOp) / (1 - aliquota);
  if (pBaixoFixo > 0 && pBaixoFixo < 19) candidatos.push(pBaixoFixo);

  const validos = candidatos
    .filter(p => Number.isFinite(p) && p > 0)
    .filter(p => {
      const lucro = p - p * aliquota - calcularCustoEnvio(p, modalidade, peso, freteOpcao) - totalCustos;
      return lucro >= -0.02;
    })
    .sort((a, b) => a - b);

  return validos.length > 0 ? validos[0] : pAlto;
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
    const active = btn.dataset.modalidade === state.modalidadeEnvio;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-peso]').forEach(btn => {
    const active = btn.dataset.peso === state.faixaPeso;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-frete]').forEach(btn => {
    const active = btn.dataset.frete === state.frete;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

function calcularLucro() {
  const categoria = getCategoriaAtual();
  const peso = parseFloat(state.faixaPeso) || 0.5;
  const precoVenda = parseNumero('precoVenda');
  const custoAquisicao = parseNumero('custoAquisicao');
  const custoFixo = parseNumero('custoFixo');
  const precoConcorrente = parseNumero('precoConcorrente');

  const aliquota = state.tipoAnuncio === 'premium' ? categoria.premium : categoria.classico;
  const tarifaMarketplace = precoVenda * aliquota;
  const custoFrete = calcularCustoEnvio(precoVenda, state.modalidadeEnvio, peso, state.frete);
  const totalCustos = custoAquisicao + custoFixo;
  const lucroLiquido = precoVenda - tarifaMarketplace - custoFrete - totalCustos;
  const margem = precoVenda > 0 ? (lucroLiquido / precoVenda) * 100 : 0;
  const roi = totalCustos > 0 ? (lucroLiquido / totalCustos) * 100 : 0;
  const pontoEquilibrio = calcularPontoEquilibrio(totalCustos, aliquota, state.modalidadeEnvio, peso, state.frete);

  // Contextual shipping note when price < 79
  const freteNote = document.getElementById('freteAbaixo79Nota');
  if (precoVenda > 0 && precoVenda < 79) {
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

  const envioSub = precoVenda > 0 && precoVenda < 79
    ? (state.modalidadeEnvio === 'flex' ? 'Taxa fixa Flex (abaixo de R$ 79)' : 'Taxa operacional (abaixo de R$ 79)')
    : (state.frete === 'sem' ? 'Sem frete grátis' : `Frete grátis · ${getLabelPeso(state.faixaPeso)}`);
  document.getElementById('resFreteSub').textContent = envioSub;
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
    compText.textContent = 'Pesquise um produto ou informe o preço de um concorrente para comparar.';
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

  // Focus search on desktop without forcing keyboard open immediately on small phones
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

/* Competitor Search */
function renderizarLinkBuscaDireta(termo) {
  const linkEl = document.getElementById('linkBuscaDireta');
  linkEl.innerHTML = '';
  if (!termo) return;

  const a = document.createElement('a');
  a.className = 'external-link-btn';
  a.href = 'https://lista.mercadolivre.com.br/' + encodeURIComponent(termo);
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  a.innerHTML = `<span>Abrir busca completa de "${escapeHtml(termo)}" no Mercado Livre</span><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`;
  linkEl.appendChild(a);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function alternarRecolherLista() {
  state.listaRecolhida = !state.listaRecolhida;
  const listaEl = document.getElementById('listaConcorrentes');
  const btn = document.getElementById('btnRecolherLista');
  if (state.listaRecolhida) {
    listaEl.classList.add('is-collapsed');
    btn.textContent = 'Expandir lista';
  } else {
    listaEl.classList.remove('is-collapsed');
    btn.textContent = 'Recolher lista';
  }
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
    mostrarToast('Título copiado para a área de transferência');
    setTimeout(() => { btnEl.textContent = original; }, 1600);
  } catch (e) {
    mostrarToast('Não foi possível copiar automaticamente');
  }
}

async function pesquisarConcorrentes(offset = 0, anexar = false) {
  const termo = document.getElementById('buscaProduto').value.trim();
  const listaEl = document.getElementById('listaConcorrentes');
  const controlesEl = document.getElementById('controlesLista');
  const paginacaoEl = document.getElementById('paginacaoConcorrentes');

  if (!termo) {
    listaEl.innerHTML = '<div class="status-box">Digite o nome de um produto para pesquisar anúncios concorrentes.</div>';
    controlesEl.style.display = 'none';
    paginacaoEl.style.display = 'none';
    return;
  }

  state.termoAtual = termo;
  state.offsetAtual = offset;
  state.listaRecolhida = false;
  listaEl.classList.remove('is-collapsed');
  document.getElementById('btnRecolherLista').textContent = 'Recolher lista';

  renderizarLinkBuscaDireta(termo);

  if (!anexar) {
    listaEl.innerHTML = '<div class="status-box">Consultando os anúncios no Mercado Livre...</div>';
  }

  try {
    const apiUrl = `https://api.mercadolibre.com/sites/MLB/search?q=${encodeURIComponent(termo)}&limit=${LIMITE_POR_PAGINA}&offset=${offset}`;
    const resp = await fetch(apiUrl);
    if (!resp.ok) throw new Error('Falha na consulta');
    const dados = await resp.json();
    state.totalResultados = (dados.paging && dados.paging.total) ? dados.paging.total : 0;

    const novosItens = (dados.results || []).map(item => ({
      title: item.title,
      price: item.price,
      permalink: item.permalink
    }));

    state.resultadosSalvos = anexar ? state.resultadosSalvos.concat(novosItens) : novosItens;
    renderizarConcorrentes(state.resultadosSalvos);
    atualizarPaginacao();
    salvarEstado();
  } catch (err) {
    listaEl.innerHTML = '<div class="status-box">A API pública do Mercado Livre bloqueou a consulta direta neste navegador. Use o botão azul acima para abrir a busca oficial e informe o preço de referência abaixo.</div>';
    controlesEl.style.display = 'none';
    paginacaoEl.style.display = 'none';
    salvarEstado();
  }
}

function navegarPagina(direcao) {
  const novoOffset = Math.max(0, state.offsetAtual + (direcao * LIMITE_POR_PAGINA));
  pesquisarConcorrentes(novoOffset, false);
}

function carregarMaisResultados() {
  const proximoOffset = state.offsetAtual + LIMITE_POR_PAGINA;
  pesquisarConcorrentes(proximoOffset, true);
}

function atualizarPaginacao() {
  const paginacaoEl = document.getElementById('paginacaoConcorrentes');
  const controlesEl = document.getElementById('controlesLista');
  const resumoEl = document.getElementById('resumoLista');
  const infoPaginaEl = document.getElementById('infoPagina');
  const btnAnterior = document.getElementById('btnPaginaAnterior');
  const btnProxima = document.getElementById('btnProximaPagina');
  const btnCarregarMais = document.getElementById('btnCarregarMais');

  if (!state.resultadosSalvos || state.resultadosSalvos.length === 0) {
    controlesEl.style.display = 'none';
    paginacaoEl.style.display = 'none';
    return;
  }

  const paginaAtual = Math.floor(state.offsetAtual / LIMITE_POR_PAGINA) + 1;
  const temProxima = (state.offsetAtual + LIMITE_POR_PAGINA) < state.totalResultados;

  controlesEl.style.display = 'flex';
  resumoEl.textContent = `Exibindo ${state.resultadosSalvos.length} resultado(s)${state.totalResultados ? ' de ' + state.totalResultados.toLocaleString('pt-BR') : ''}`;
  paginacaoEl.style.display = 'flex';
  infoPaginaEl.textContent = `Página ${paginaAtual}`;
  btnAnterior.disabled = state.offsetAtual <= 0;
  btnProxima.disabled = !temProxima;
  btnCarregarMais.disabled = !temProxima;
}

function renderizarConcorrentes(lista) {
  const listaEl = document.getElementById('listaConcorrentes');
  listaEl.innerHTML = '';

  if (!lista || lista.length === 0) {
    listaEl.innerHTML = '<div class="status-box">Nenhum anúncio encontrado para esta pesquisa.</div>';
    return;
  }

  lista.forEach(item => {
    const card = document.createElement('article');
    card.className = 'competitor-item';

    const top = document.createElement('div');
    top.className = 'competitor-top';

    const link = document.createElement('a');
    link.className = 'competitor-title';
    link.href = item.permalink;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = item.title;

    const preco = document.createElement('div');
    preco.className = 'competitor-price tabular';
    preco.textContent = formatarBRL(item.price);

    top.appendChild(link);
    top.appendChild(preco);

    const acoes = document.createElement('div');
    acoes.className = 'competitor-actions';

    const btnCopiar = document.createElement('button');
    btnCopiar.type = 'button';
    btnCopiar.className = 'btn-mini btn-mini-outline';
    btnCopiar.textContent = 'Copiar título';
    btnCopiar.addEventListener('click', () => copiarTitulo(item.title, btnCopiar));

    const btnUsar = document.createElement('button');
    btnUsar.type = 'button';
    btnUsar.className = 'btn-mini btn-mini-accent';
    btnUsar.textContent = 'Usar como referência';
    btnUsar.addEventListener('click', () => {
      document.getElementById('precoConcorrente').value = Number(item.price).toFixed(2);
      calcularLucro();
      salvarEstado();
      mostrarToast(`Referência atualizada: ${formatarBRL(item.price)}`);
    });

    acoes.appendChild(btnCopiar);
    acoes.appendChild(btnUsar);

    card.appendChild(top);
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
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const salvo = JSON.parse(raw);

    if (salvo.categoria && CATEGORIAS.some(c => c.id === salvo.categoria)) state.categoria = salvo.categoria;
    if (salvo.tipoAnuncio === 'classico' || salvo.tipoAnuncio === 'premium') state.tipoAnuncio = salvo.tipoAnuncio;
    if (salvo.modalidadeEnvio === 'full' || salvo.modalidadeEnvio === 'flex') state.modalidadeEnvio = salvo.modalidadeEnvio;
    if (salvo.faixaPeso) state.faixaPeso = String(salvo.faixaPeso);
    if (salvo.frete === 'gratis' || salvo.frete === 'sem') state.frete = salvo.frete;

    if (salvo.precoVenda !== undefined) document.getElementById('precoVenda').value = salvo.precoVenda;
    if (salvo.custoAquisicao !== undefined) document.getElementById('custoAquisicao').value = salvo.custoAquisicao;
    if (salvo.custoFixo !== undefined) document.getElementById('custoFixo').value = salvo.custoFixo;
    if (salvo.precoConcorrente !== undefined) document.getElementById('precoConcorrente').value = salvo.precoConcorrente;
    if (salvo.buscaProduto !== undefined) {
      document.getElementById('buscaProduto').value = salvo.buscaProduto;
      if (salvo.buscaProduto.trim()) renderizarLinkBuscaDireta(salvo.buscaProduto.trim());
    }

    if (Array.isArray(salvo.resultadosSalvos) && salvo.resultadosSalvos.length > 0) {
      state.resultadosSalvos = salvo.resultadosSalvos;
      renderizarConcorrentes(state.resultadosSalvos);
      atualizarPaginacao();
    }
  } catch (e) {}
}

function limparDadosSalvos() {
  localStorage.removeItem(STORAGE_KEY);
  state.categoria = 'eletronicos';
  state.tipoAnuncio = 'classico';
  state.modalidadeEnvio = 'full';
  state.faixaPeso = '0.5';
  state.frete = 'gratis';
  state.resultadosSalvos = [];
  state.termoAtual = '';
  state.offsetAtual = 0;
  state.totalResultados = 0;
  state.listaRecolhida = false;

  document.getElementById('precoVenda').value = '';
  document.getElementById('custoAquisicao').value = '';
  document.getElementById('custoFixo').value = '';
  document.getElementById('buscaProduto').value = '';
  document.getElementById('precoConcorrente').value = '';
  document.getElementById('listaConcorrentes').innerHTML = '';
  document.getElementById('listaConcorrentes').classList.remove('is-collapsed');
  document.getElementById('linkBuscaDireta').innerHTML = '';
  document.getElementById('controlesLista').style.display = 'none';
  document.getElementById('paginacaoConcorrentes').style.display = 'none';

  atualizarControlesUI();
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
      state.modalidadeEnvio = btn.dataset.modalidade;
      atualizarControlesUI();
      calcularLucro();
      salvarEstado();
    });
  });

  document.querySelectorAll('[data-peso]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.faixaPeso = btn.dataset.peso;
      atualizarControlesUI();
      calcularLucro();
      salvarEstado();
    });
  });

  document.querySelectorAll('[data-frete]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.frete = btn.dataset.frete;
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

  document.getElementById('buscaProduto').addEventListener('keydown', e => {
    if (e.key === 'Enter') pesquisarConcorrentes();
  });
  document.getElementById('btnBuscarConcorrentes').addEventListener('click', () => pesquisarConcorrentes(0, false));
  document.getElementById('btnRecolherLista').addEventListener('click', alternarRecolherLista);
  document.getElementById('btnPaginaAnterior').addEventListener('click', () => navegarPagina(-1));
  document.getElementById('btnProximaPagina').addEventListener('click', () => navegarPagina(1));
  document.getElementById('btnCarregarMais').addEventListener('click', carregarMaisResultados);
  document.getElementById('btnLimparTopo').addEventListener('click', limparDadosSalvos);

  document.getElementById('btnVerResumoMobile').addEventListener('click', () => {
    document.getElementById('secaoResultado').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  carregarEstado();
  atualizarControlesUI();
  calcularLucro();
}

document.addEventListener('DOMContentLoaded', inicializar);
