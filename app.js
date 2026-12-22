// Anúncios do site: para trocar um anúncio da casa por afiliado ou anunciante
// pagante, edite só esta lista. Mantenha o selo "Anúncio" visível.
// Link externo ganha rel="sponsored nofollow" e abre em nova aba sozinho.
const ANUNCIOS = {
  publicar: {
    selo: "Anúncio",
    titulo: "Tem vaga, projeto ou parceria home office?",
    texto: "Publique de graça no VivaTrampo e apareça para quem está começando e procura trabalho de casa. Passa por conferência antes de entrar na lista.",
    botao: "Publicar de graça",
    link: "#publicar"
  },
  atualizacao: {
    selo: "Anúncio",
    titulo: "A lista muda todo dia de manhã",
    texto: "Entram vagas, projetos, afiliados e parcerias home office para quem está começando. O que passa de 7 dias sai da lista.",
    botao: "Ver oportunidades",
    link: "#resultados"
  },
  alerta: {
    selo: "Anúncio",
    titulo: "Nunca pague taxa pra trabalhar",
    texto: "Candidatura e contato são gratuitos. Se pedirem dinheiro para você conseguir vaga, cliente ou parceria, saia fora.",
    botao: "Ver o alerta",
    link: "#como-funciona"
  },
  // Banner de divulgação do próprio espaço pago. Ele aparece no segundo
  // espaço fixo da página e entra no toast depois de cada 3 anúncios.
  divulgacao: {
    selo: "Anúncio",
    titulo: "Quer anunciar no VivaTrampo?",
    texto: "Divulgue sua empresa, serviço ou oportunidade para quem procura trabalho home office. É um espaço pago de divulgação, sempre com selo de anúncio. Comece pela seção Publicar.",
    botao: "Quero anunciar",
    link: "#publicar"
  }
};

// Toast de anúncio: os nomes abaixo são os anúncios comuns da rotação.
// Para colocar um anunciante pagante, crie a entrada dele em ANUNCIOS e
// adicione o nome aqui. O banner "divulgacao" fica fora desta lista porque
// ele entra sozinho depois de cada 3 anúncios mostrados.
const ANUNCIOS_TOAST = ["publicar", "atualizacao", "alerta"];
const ANUNCIO_DIVULGACAO = "divulgacao";
const TOAST_ANUNCIO = {
  aCada: 3,
  primeiroAposMs: 15000,
  visivelMs: 12000,
  intervaloMs: 45000,
  maxPorVisita: 4,
  silencioAposFecharMs: 7 * 24 * 60 * 60 * 1000
};

const POR_PAGINA = 12;
const CHAVE_ESTADO = "vivatrampo-estado-v1";

const ROTULOS_TIPO = { emprego: "Vaga", projeto: "Projeto", afiliado: "Afiliado", parceria: "Parceria" };
const ROTULOS_CATEGORIA = {
  programacao: "Programação",
  administrativo: "Administrativo",
  atendimento: "Atendimento",
  social_media: "Social media",
  video: "Vídeo",
  trafego_pago: "Tráfego pago",
  design: "Design",
  conteudo: "Conteúdo",
  vendas: "Vendas",
  outros: "Outros"
};

let oportunidades = [];
let pagina = 1;
let tipoAtual = "";
let estado = carregarEstado();

const els = {
  busca: document.getElementById("campoBusca"),
  formBusca: document.getElementById("formBusca"),
  categoria: document.getElementById("filtroCategoria"),
  fonte: document.getElementById("filtroFonte"),
  status: document.getElementById("filtroStatus"),
  ordenacao: document.getElementById("ordenacao"),
  grade: document.getElementById("grade"),
  vazio: document.getElementById("vazio"),
  paginacao: document.getElementById("paginacao"),
  titulo: document.getElementById("tituloResultados"),
  subtitulo: document.getElementById("subtituloResultados"),
  resumo: document.getElementById("resumoResultados"),
  chips: document.getElementById("chipsTipos"),
  resultados: document.getElementById("resultados")
};

let dadosCarregados = false;
let aplicandoUrl = false;

function lerEstadoUrl() {
  const p = new URLSearchParams(window.location.search);
  return {
    busca: p.get("q") || "",
    tipo: p.get("tipo") || "",
    categoria: p.get("area") || "",
    fonte: p.get("fonte") || "",
    status: p.get("lista") || "",
    ordenacao: p.get("ordem") || "recentes",
    pagina: Math.max(1, parseInt(p.get("pagina"), 10) || 1),
    temParametros: ["q","tipo","area","fonte","lista","ordem","pagina"].some(function (k) { return p.has(k); })
  };
}

function aplicarEstadoUrl(estadoUrl) {
  aplicandoUrl = true;
  els.busca.value = estadoUrl.busca;
  tipoAtual = ["emprego","projeto","afiliado","parceria"].indexOf(estadoUrl.tipo) !== -1 ? estadoUrl.tipo : "";
  els.categoria.value = Array.from(els.categoria.options).some(function (o) { return o.value === estadoUrl.categoria; }) ? estadoUrl.categoria : "";
  els.fonte.value = Array.from(els.fonte.options).some(function (o) { return o.value === estadoUrl.fonte; }) ? estadoUrl.fonte : "";
  els.status.value = ["nao-vistas","vistas","favoritas","candidatadas","descartadas"].indexOf(estadoUrl.status) !== -1 ? estadoUrl.status : "";
  els.ordenacao.value = ["recentes","remuneracao","prazo","titulo"].indexOf(estadoUrl.ordenacao) !== -1 ? estadoUrl.ordenacao : "recentes";
  pagina = estadoUrl.pagina;
  aplicandoUrl = false;
}

function atualizarUrl() {
  if (!dadosCarregados || aplicandoUrl) return;
  const p = new URLSearchParams();
  if (els.busca.value.trim()) p.set("q", els.busca.value.trim());
  if (tipoAtual) p.set("tipo", tipoAtual);
  if (els.categoria.value) p.set("area", els.categoria.value);
  if (els.fonte.value) p.set("fonte", els.fonte.value);
  if (els.status.value) p.set("lista", els.status.value);
  if (els.ordenacao.value && els.ordenacao.value !== "recentes") p.set("ordem", els.ordenacao.value);
  if (pagina > 1) p.set("pagina", String(pagina));
  const query = p.toString();
  const destino = window.location.pathname + (query ? "?" + query : "") + window.location.hash;
  if (destino !== window.location.pathname + window.location.search + window.location.hash) {
    window.history.replaceState(null, "", destino);
  }
}

window.addEventListener("popstate", function () {
  if (!dadosCarregados) return;
  aplicarEstadoUrl(lerEstadoUrl());
  renderizar();
});

function carregarEstado() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_ESTADO)) || {};
  } catch (e) {
    return {};
  }
}

function salvarEstado() {
  localStorage.setItem(CHAVE_ESTADO, JSON.stringify(estado));
}

function estadoDe(item) {
  return estado[item.url] || {};
}

function atualizarEstado(item, mudancas) {
  estado[item.url] = Object.assign({}, estadoDe(item), mudancas);
  salvarEstado();
}

function escapar(texto) {
  return String(texto || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function montarAnuncios() {
  document.querySelectorAll("[data-anuncio]").forEach(function (espaco) {
    const anuncio = ANUNCIOS[espaco.dataset.anuncio];
    if (!anuncio) { espaco.hidden = true; return; }
    const externo = /^https?:\/\//i.test(anuncio.link);
    const atributos = externo ? ' target="_blank" rel="sponsored nofollow noopener"' : "";
    espaco.innerHTML =
      '<span class="anuncio-selo">' + escapar(anuncio.selo || "Anúncio") + "</span>" +
      '<div class="anuncio-texto"><strong>' + escapar(anuncio.titulo) + "</strong>" +
      "<p>" + escapar(anuncio.texto) + "</p></div>" +
      '<a class="anuncio-botao" href="' + escapar(anuncio.link) + '"' + atributos + ">" + escapar(anuncio.botao) + "</a>";
  });
}

function proximoAnuncioToast(numeroExibicao) {
  if (numeroExibicao % (TOAST_ANUNCIO.aCada + 1) === 0) return ANUNCIO_DIVULGACAO;
  const comuns = ANUNCIOS_TOAST.filter(function (nome) { return ANUNCIOS[nome]; });
  if (!comuns.length) return ANUNCIO_DIVULGACAO;
  const numeroComum = numeroExibicao - Math.floor(numeroExibicao / (TOAST_ANUNCIO.aCada + 1));
  return comuns[(numeroComum - 1) % comuns.length];
}

function formularioPublicarEmUso() {
  const form = document.getElementById("formPublicar");
  if (!form || form.hidden) return false;
  if (form.contains(document.activeElement)) return true;
  return Array.from(form.querySelectorAll("input, select, textarea")).some(function (campo) {
    if (campo.id === "pubSite") return false;
    if (campo.type === "checkbox") return campo.checked;
    return String(campo.value || "").trim() !== "";
  });
}

function secaoPublicarVisivel() {
  const secao = document.getElementById("publicar");
  if (!secao) return false;
  const retangulo = secao.getBoundingClientRect();
  return retangulo.top < window.innerHeight && retangulo.bottom > 0;
}

function toastAnuncioBloqueado() {
  const perfil = document.getElementById("perfilFundo");
  return document.hidden ||
    document.body.classList.contains("perfil-aberto") ||
    Boolean(perfil && !perfil.hidden) ||
    formularioPublicarEmUso() ||
    secaoPublicarVisivel();
}

function iniciarToastAnuncio() {
  const toast = document.getElementById("anuncioToast");
  if (!toast) return;
  const chaveSilencio = "vivatrampo-anuncio-toast-fechado-ate";
  let exibidos = 0;
  let proximaExibicao = 1;
  let exibicaoAtual = 0;
  let visivel = false;
  let timerMostrar = null;
  let timerOcultar = null;
  let timerEsconder = null;

  try {
    if (Number(localStorage.getItem(chaveSilencio)) > Date.now()) return;
  } catch (e) {}

  function limparTimers() {
    window.clearTimeout(timerMostrar);
    window.clearTimeout(timerOcultar);
    window.clearTimeout(timerEsconder);
  }

  function agendarMostrar(espera) {
    window.clearTimeout(timerMostrar);
    if (exibidos >= TOAST_ANUNCIO.maxPorVisita) return;
    timerMostrar = window.setTimeout(mostrar, espera);
  }

  function esconder(concluirExibicao) {
    if (!visivel) return;
    visivel = false;
    window.clearTimeout(timerOcultar);
    toast.classList.remove("visivel");
    const reduzirMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    timerEsconder = window.setTimeout(function () { toast.hidden = true; }, reduzirMovimento ? 0 : 280);
    if (concluirExibicao) {
      exibidos += 1;
      proximaExibicao += 1;
      agendarMostrar(TOAST_ANUNCIO.intervaloMs);
    } else {
      agendarMostrar(15000);
    }
  }

  function agendarOcultar(espera) {
    window.clearTimeout(timerOcultar);
    timerOcultar = window.setTimeout(function () { esconder(true); }, espera);
  }

  function mostrar() {
    if (visivel || exibidos >= TOAST_ANUNCIO.maxPorVisita) return;
    if (toastAnuncioBloqueado()) {
      agendarMostrar(15000);
      return;
    }
    const anuncio = ANUNCIOS[proximoAnuncioToast(proximaExibicao)];
    if (!anuncio) return;
    exibicaoAtual = proximaExibicao;
    const externo = /^https?:\/\//i.test(anuncio.link);
    const atributos = externo ? ' target="_blank" rel="sponsored nofollow noopener"' : "";
    toast.innerHTML =
      '<div class="anuncio-toast-topo"><span class="anuncio-selo">' + escapar(anuncio.selo || "Anúncio") + "</span>" +
      '<button type="button" class="anuncio-toast-fechar" data-fechar-anuncio-toast aria-label="Fechar anúncio">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      "<strong>" + escapar(anuncio.titulo) + "</strong>" +
      "<p>" + escapar(anuncio.texto) + "</p>" +
      '<a class="anuncio-botao anuncio-toast-botao" data-acao-anuncio-toast href="' + escapar(anuncio.link) + '"' + atributos + ">" + escapar(anuncio.botao) + "</a>";
    toast.hidden = false;
    visivel = true;
    window.requestAnimationFrame(function () {
      if (visivel) toast.classList.add("visivel");
    });
    agendarOcultar(TOAST_ANUNCIO.visivelMs);
  }

  toast.addEventListener("click", function (evento) {
    if (evento.target.closest("[data-fechar-anuncio-toast]")) {
      try {
        localStorage.setItem(chaveSilencio, String(Date.now() + TOAST_ANUNCIO.silencioAposFecharMs));
      } catch (e) {}
      limparTimers();
      visivel = false;
      toast.classList.remove("visivel");
      toast.hidden = true;
      return;
    }
    if (evento.target.closest("[data-acao-anuncio-toast]")) esconder(true);
  });
  toast.addEventListener("mouseenter", function () { window.clearTimeout(timerOcultar); });
  toast.addEventListener("mouseleave", function () { if (visivel) agendarOcultar(4000); });
  toast.addEventListener("focusin", function () { window.clearTimeout(timerOcultar); });
  toast.addEventListener("focusout", function () {
    window.setTimeout(function () {
      if (visivel && !toast.contains(document.activeElement)) agendarOcultar(4000);
    }, 0);
  });

  document.addEventListener("focusin", function (evento) {
    if (!visivel) return;
    const form = document.getElementById("formPublicar");
    const perfil = document.getElementById("perfilFundo");
    if ((form && form.contains(evento.target)) || (perfil && perfil.contains(evento.target))) {
      esconder(false);
    }
  });
  document.addEventListener("visibilitychange", function () {
    if (document.hidden && visivel) esconder(false);
  });
  let checagemRolagem = false;
  window.addEventListener("scroll", function () {
    if (!visivel || checagemRolagem) return;
    checagemRolagem = true;
    window.requestAnimationFrame(function () {
      checagemRolagem = false;
      if (visivel && toastAnuncioBloqueado()) esconder(false);
    });
  }, { passive: true });

  agendarMostrar(TOAST_ANUNCIO.primeiroAposMs);
}

window.VivaTrampoAnuncios = {
  anuncios: ANUNCIOS,
  rotacaoToast: ANUNCIOS_TOAST,
  divulgacao: ANUNCIO_DIVULGACAO,
  configuracaoToast: TOAST_ANUNCIO,
  proximoAnuncioToast: proximoAnuncioToast,
  toastAnuncioBloqueado: toastAnuncioBloqueado
};

function normalizar(texto) {
  return String(texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function formatarDataBusca(dataBusca) {
  if (!dataBusca) return "";
  const data = new Date(dataBusca);
  if (isNaN(data.getTime())) return "";
  const dia = String(data.getDate()).padStart(2, "0");
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const hoje = new Date();
  const inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const inicioData = new Date(data.getFullYear(), data.getMonth(), data.getDate());
  const dias = Math.round((inicioHoje - inicioData) / 86400000);
  let relativo = "";
  if (dias === 0) relativo = "hoje";
  else if (dias === 1) relativo = "ontem";
  else if (dias > 1) relativo = "há " + dias + " dias";
  return { texto: dia + "/" + mes + (relativo ? " · " + relativo : ""), titulo: "Encontrada em " + dia + "/" + mes + "/" + data.getFullYear() };
}

function formatarPrazo(prazo) {
  if (!prazo) return "";
  const partes = prazo.split("-");
  if (partes.length !== 3) return prazo;
  return "Prazo: " + partes[2] + "/" + partes[1] + "/" + partes[0];
}

function preencherSelect(select, valores, rotulos) {
  valores.forEach(function (valor) {
    const opcao = document.createElement("option");
    opcao.value = valor;
    opcao.textContent = (rotulos && rotulos[valor]) || valor;
    select.appendChild(opcao);
  });
}

function limparFiltrosSecundarios() {
  els.busca.value = "";
  els.categoria.value = "";
  els.fonte.value = "";
  els.status.value = "";
}

function montarChips() {
  els.chips.addEventListener("click", function (evento) {
    const chip = evento.target.closest("[data-chip-tipo]");
    if (!chip) return;
    limparFiltrosSecundarios();
    tipoAtual = chip.dataset.chipTipo;
    pagina = 1;
    renderizar();
  });
}

function sincronizarChips() {
  els.chips.querySelectorAll("[data-chip-tipo]").forEach(function (chip) {
    chip.classList.toggle("ativo", chip.dataset.chipTipo === tipoAtual);
  });
  document.querySelectorAll("[data-bloco-tipo]").forEach(function (bloco) {
    bloco.classList.toggle("ativo", bloco.dataset.blocoTipo === tipoAtual && tipoAtual !== "");
  });
}

function filtrar() {
  const termo = normalizar(els.busca.value.trim());
  const tipo = tipoAtual;
  const categoria = els.categoria.value;
  const fonte = els.fonte.value;
  const status = els.status.value;

  let lista = oportunidades.filter(function (item) {
    const pessoal = estadoDe(item);
    if (status !== "descartadas" && pessoal.descartada) return false;
    if (tipo && item.tipo !== tipo) return false;
    if (categoria && item.categoria !== categoria) return false;
    if (fonte && item.fonte !== fonte) return false;
    if (status === "nao-vistas" && pessoal.vista) return false;
    if (status === "vistas" && !pessoal.vista) return false;
    if (status === "favoritas" && !pessoal.favorita) return false;
    if (status === "candidatadas" && !pessoal.candidatada) return false;
    if (status === "descartadas" && !pessoal.descartada) return false;
    if (termo) {
      const texto = normalizar([item.titulo, item.empresa, item.fonte, item.requisitos, ROTULOS_CATEGORIA[item.categoria] || item.categoria].join(" "));
      const palavras = termo.split(/\s+/);
      if (!palavras.every(function (p) { return texto.includes(p); })) return false;
    }
    return true;
  });

  const ordem = els.ordenacao.value;
  lista.sort(function (a, b) {
    if (ordem === "titulo") return a.titulo.localeCompare(b.titulo, "pt-BR");
    if (ordem === "remuneracao") {
      const diferenca = (b.remuneracao ? 1 : 0) - (a.remuneracao ? 1 : 0);
      if (diferenca !== 0) return diferenca;
    }
    if (ordem === "prazo") {
      if (a.prazo && b.prazo) return a.prazo.localeCompare(b.prazo);
      if (a.prazo) return -1;
      if (b.prazo) return 1;
    }
    const dataA = a.data_busca ? new Date(a.data_busca).getTime() : 0;
    const dataB = b.data_busca ? new Date(b.data_busca).getTime() : 0;
    return dataB !== dataA ? dataB - dataA : b.id - a.id;
  });

  return lista;
}


const LINK_DENUNCIA = "https://docs.google.com/forms/d/e/1FAIpQLSclfZPg9ef6lne1fXjzL_oa2MuVdNPctRWmhMcXGLYQVZX8PA/viewform";

function entrouHoje(item) {
  if (!item.data_busca) return false;
  const data = new Date(item.data_busca);
  const hoje = new Date();
  return data.getFullYear() === hoje.getFullYear() && data.getMonth() === hoje.getMonth() && data.getDate() === hoje.getDate();
}

function iconeFonte(fonte) {
  const f = normalizar(fonte);
  let desenho = '<path d="M10 14a5 5 0 0 0 7.1 0l2.4-2.4a5 5 0 0 0-7.1-7.1L11 5.9"/><path d="M14 10a5 5 0 0 0-7.1 0L4.5 12.4a5 5 0 0 0 7.1 7.1L13 18.1"/>';
  if (f.indexOf("instagram") !== -1) desenho = '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".8" fill="currentColor"/>';
  else if (f.indexOf("facebook") !== -1) desenho = '<path d="M15 4h-2.5A3.5 3.5 0 0 0 9 7.5V10H6.5v3.5H9V21h3.8v-7.5h2.7l.5-3.5h-3.2V7.8c0-.5.4-.8.9-.8H15Z"/>';
  else if (f.indexOf("linkedin") !== -1) desenho = '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 11v5M8 8v.1M12 16v-5m0 2.5c0-1.4 1-2.5 2.4-2.5S17 12.1 17 13.5V16"/>';
  else if (f.indexOf("threads") !== -1) desenho = '<circle cx="12" cy="12" r="4"/><path d="M16 8.5c2 .8 3 2.3 3 4.2 0 3.4-3.1 5.3-7 5.3a7.5 7.5 0 1 1 5.2-12.7"/>';
  else if (f.indexOf("gupy") !== -1 || f.indexOf("solides") !== -1) desenho = '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a3 3 0 0 1 3-3h0a3 3 0 0 1 3 3v2M3 13h18"/>';
  else if (f.indexOf("site") !== -1 || f.indexOf("pagina oficial") !== -1 || f.indexOf("programa") !== -1 || f.indexOf("oficial") !== -1) desenho = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z"/>';
  return '<span class="fonte-icone" aria-hidden="true"><svg viewBox="0 0 24 24">' + desenho + "</svg></span>";
}

function avisoIncerteza(item) {
  const texto = normalizar((item.titulo || "") + " " + (item.requisitos || "") + " " + (item.remuneracao || ""));
  const avisos = [];
  if (/confirmar se (e|eh) remoto|nao (diz|informa|confirma)[^.]{0,40}remoto|remoto a confirmar|conferir se e pago e remoto/.test(texto)) avisos.push("se é remoto");
  if (/percentual nao|divisao nao|percentual exato nao|percentual da monetizacao nao|percentual nao publicado/.test(texto)) avisos.push("o percentual");
  if (/modelo de pagamento nao|modelo nao informado|pagamento nao informado/.test(texto)) avisos.push("como paga");
  if (item.tipo !== "emprego" && /valor nao informado|valor nao informada|escopo e valor nao|nao informa[^.]{0,50}valor/.test(texto)) avisos.push("o valor");
  if (/escopo a confirmar|escopo nao informado/.test(texto)) avisos.push("o escopo");
  if (/sem salario/.test(texto)) avisos.push("que é sociedade, sem salário no começo");
  if (!avisos.length) return "";
  return "Confirmar no contato: a fonte não deixa claro " + avisos.join(", ") + ".";
}

function linkWhatsApp(item) {
  const empresa = item.empresa || item.fonte || "oportunidade";
  const texto = "Olha essa oportunidade home office que achei no VivaTrampo: " + item.titulo + ", " + empresa + ". Link: " + item.url;
  return "https://wa.me/?text=" + encodeURIComponent(texto);
}

function cardHtml(item) {
  const pessoal = estadoDe(item);
  const empresaFonte = [item.empresa, item.fonte].filter(Boolean).join(" · ");
  const meta = [item.fonte, ROTULOS_CATEGORIA[item.categoria] || item.categoria, "Home office", formatarPrazo(item.prazo)].filter(Boolean).join(" · ");
  const dataBusca = formatarDataBusca(item.data_busca);
  const incerteza = avisoIncerteza(item);
  return (
    '<article class="card' + (pessoal.vista ? " vista" : "") + '" data-url="' + escapar(item.url) + '">' +
      '<div class="card-topo"><span class="card-tipo-grupo"><span class="tipo tipo-' + escapar(item.tipo) + '">' + escapar(ROTULOS_TIPO[item.tipo] || item.tipo) + "</span>" +
      (entrouHoje(item) ? '<span class="selo-novo">Novo hoje</span>' : "") + "</span>" +
      '<span class="card-topo-direita">' +
      (dataBusca ? '<span class="selo-data" title="' + escapar(dataBusca.titulo) + '">' + escapar(dataBusca.texto) + "</span>" : "") +
      (pessoal.vista ? '<span class="selo-vista">Vista</span>' : "") + "</span></div>" +
      "<h3>" + escapar(item.titulo) + "</h3>" +
      (empresaFonte ? '<p class="card-empresa">' + escapar(empresaFonte) + "</p>" : "") +
      (item.remuneracao ? '<p class="card-remuneracao">' + escapar(item.remuneracao) + "</p>" : "") +
      (item.requisitos ? '<p class="card-requisitos">' + escapar(item.requisitos) + "</p>" : "") +
      (incerteza ? '<p class="card-incerteza">' + escapar(incerteza) + "</p>" : "") +
      '<p class="card-meta">' + iconeFonte(item.fonte) + escapar(meta) + "</p>" +
      '<div class="card-acoes">' +
        '<a class="ver" href="' + escapar(item.url) + '" target="_blank" rel="noopener noreferrer">Ver oportunidade</a>' +
        '<button type="button" class="acao' + (pessoal.favorita ? " ativa" : "") + '" data-acao="favorita">' + (pessoal.favorita ? "Favoritada" : "Favoritar") + "</button>" +
        '<button type="button" class="acao' + (pessoal.candidatada ? " ativa" : "") + '" data-acao="candidatada">' + (pessoal.candidatada ? "Candidatei" : "Já me candidatei") + "</button>" +
        '<button type="button" class="acao' + (pessoal.descartada ? " ativa" : "") + '" data-acao="descartada">' + (pessoal.descartada ? "Restaurar" : "Descartar") + "</button>" +
        '<a class="acao compartilhar" data-nao-vista href="' + escapar(linkWhatsApp(item)) + '" target="_blank" rel="noopener noreferrer" title="Compartilhar no WhatsApp">WhatsApp</a>' +
        '<a class="acao denunciar" data-nao-vista data-denunciar href="' + LINK_DENUNCIA + '" target="_blank" rel="noopener noreferrer" title="Denunciar golpe ou oportunidade fechada">Denunciar</a>' +
      "</div>" +
    "</article>"
  );
}

function renderizarPaginacao(totalPaginas) {
  if (totalPaginas <= 1) {
    els.paginacao.innerHTML = "";
    return;
  }
  let html = '<button type="button" data-pagina="anterior"' + (pagina === 1 ? " disabled" : "") + ">Anterior</button>";
  const paginas = [];
  for (let i = 1; i <= totalPaginas; i++) {
    if (i === 1 || i === totalPaginas || Math.abs(i - pagina) <= 1) paginas.push(i);
    else if (paginas[paginas.length - 1] !== "…") paginas.push("…");
  }
  paginas.forEach(function (p) {
    if (p === "…") html += '<span class="reticencias">…</span>';
    else html += '<button type="button" data-pagina="' + p + '"' + (p === pagina ? ' class="atual" aria-current="page"' : "") + ">" + p + "</button>";
  });
  html += '<button type="button" data-pagina="proxima"' + (pagina === totalPaginas ? " disabled" : "") + ">Próxima</button>";
  els.paginacao.innerHTML = html;
}

const NOMES_BUSCA_RAPIDA = {
  "flutterflow": "FlutterFlow",
  "bubble": "Bubble",
  "vibe coding": "vibe coding",
  "social media": "social media",
  "atendimento": "atendimento"
};
const TITULOS_TIPO = {
  emprego: "Vagas home office",
  projeto: "Projetos home office",
  afiliado: "Programas de afiliados",
  parceria: "Parcerias home office"
};
const BASES_TIPO = {
  emprego: "Vagas",
  projeto: "Projetos",
  afiliado: "Programas de afiliados",
  parceria: "Parcerias"
};
const TITULOS_LISTA = {
  "nao-vistas": "Oportunidades não vistas",
  "vistas": "Oportunidades já vistas",
  "favoritas": "Minhas favoritadas",
  "candidatadas": "Já me candidatei",
  "descartadas": "Oportunidades descartadas"
};

function atualizarTituloResultados() {
  if (!els.titulo) return;
  const busca = els.busca.value.trim();
  const nomeRapido = NOMES_BUSCA_RAPIDA[normalizar(busca)];
  const extras = [];
  let titulo = "Oportunidades home office";
  let tituloCompleto = titulo;

  if (busca) {
    const termo = nomeRapido || busca;
    const termoCurto = termo.length > 48 ? termo.slice(0, 47).trimEnd() + "…" : termo;
    const exibicao = nomeRapido ? termoCurto : "“" + termoCurto + "”";
    const exibicaoCompleta = nomeRapido ? termo : "“" + termo + "”";
    const base = BASES_TIPO[tipoAtual] || "Oportunidades";
    titulo = base + " para " + exibicao;
    tituloCompleto = base + " para " + exibicaoCompleta;
  } else if (tipoAtual) {
    titulo = TITULOS_TIPO[tipoAtual];
    tituloCompleto = titulo;
  } else if (els.categoria.value) {
    titulo = "Oportunidades de " + (ROTULOS_CATEGORIA[els.categoria.value] || els.categoria.value);
    tituloCompleto = titulo;
  } else if (els.fonte.value) {
    titulo = "Oportunidades via " + els.fonte.value;
    tituloCompleto = titulo;
  } else if (els.status.value) {
    titulo = TITULOS_LISTA[els.status.value] || "Minha lista";
    tituloCompleto = titulo;
  }

  if (els.categoria.value && (busca || tipoAtual)) {
    extras.push("Área: " + (ROTULOS_CATEGORIA[els.categoria.value] || els.categoria.value));
  }
  if (els.fonte.value && (busca || tipoAtual || els.categoria.value)) {
    extras.push("Fonte: " + els.fonte.value);
  }
  if (els.status.value && (busca || tipoAtual || els.categoria.value || els.fonte.value)) {
    const rotulo = els.status.options[els.status.selectedIndex].textContent;
    extras.push("Minha lista: " + rotulo.charAt(0).toLowerCase() + rotulo.slice(1));
  }

  els.titulo.textContent = titulo;
  els.titulo.title = tituloCompleto !== titulo ? tituloCompleto : "";
  if (els.subtitulo) {
    els.subtitulo.textContent = extras.join(" · ");
    els.subtitulo.hidden = extras.length === 0;
  }
}

function renderizar() {
  sincronizarChips();
  atualizarTituloResultados();
  const lista = filtrar();
  const totalPaginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  if (pagina > totalPaginas) pagina = totalPaginas;
  const inicio = (pagina - 1) * POR_PAGINA;
  const daPagina = lista.slice(inicio, inicio + POR_PAGINA);

  els.grade.innerHTML = daPagina.map(cardHtml).join("");
  els.vazio.hidden = lista.length !== 0;
  const filtrosAtivos = [];
  if (els.busca.value.trim()) filtrosAtivos.push("busca por " + els.busca.value.trim());
  if (els.categoria.value) filtrosAtivos.push("área " + (ROTULOS_CATEGORIA[els.categoria.value] || els.categoria.value));
  if (els.fonte.value) filtrosAtivos.push("fonte " + els.fonte.value);
  if (els.status.value) filtrosAtivos.push("minha lista: " + els.status.options[els.status.selectedIndex].textContent.toLowerCase());
  const botaoLimpar = document.getElementById("limparFiltros");
  if (botaoLimpar) botaoLimpar.classList.toggle("destaque", filtrosAtivos.length > 0);
  const avisoFiltro = filtrosAtivos.length ? " Filtro ativo: " + filtrosAtivos.join(", ") + ". Use Limpar filtros para ver tudo." : "";
  if (lista.length === 0) {
    els.resumo.textContent = "Nenhuma oportunidade encontrada." + avisoFiltro;
  } else {
    els.resumo.textContent = "Mostrando " + (inicio + 1) + " a " + (inicio + daPagina.length) + " de " + lista.length + (lista.length === 1 ? " oportunidade." : " oportunidades.") + avisoFiltro;
  }
  renderizarPaginacao(totalPaginas);
  document.querySelectorAll("[data-busca-rapida]").forEach(function (botao) {
    const ativa = normalizar(els.busca.value.trim()) === normalizar(botao.dataset.buscaRapida);
    botao.classList.toggle("ativo", ativa);
    botao.setAttribute("aria-pressed", ativa ? "true" : "false");
  });
  atualizarUrl();
}

function irParaResultados() {
  els.resultados.scrollIntoView({ behavior: "smooth", block: "start" });
}

function definirTipo(tipo) {
  limparFiltrosSecundarios();
  tipoAtual = tipo;
  pagina = 1;
  renderizar();
  irParaResultados();
}

function limparTudo() {
  els.busca.value = "";
  tipoAtual = "";
  els.categoria.value = "";
  els.fonte.value = "";
  els.status.value = "";
  els.ordenacao.value = "recentes";
  pagina = 1;
  renderizar();
}

document.querySelectorAll("[data-busca-rapida]").forEach(function (botao) {
  botao.addEventListener("click", function () {
    const jaAtiva = normalizar(els.busca.value.trim()) === normalizar(botao.dataset.buscaRapida);
    els.busca.value = jaAtiva ? "" : botao.dataset.buscaRapida;
    pagina = 1;
    renderizar();
    irParaResultados();
  });
});
els.formBusca.addEventListener("submit", function (evento) {
  evento.preventDefault();
  pagina = 1;
  renderizar();
  irParaResultados();
});
els.busca.addEventListener("input", function () {
  pagina = 1;
  renderizar();
});
[els.categoria, els.fonte, els.status, els.ordenacao].forEach(function (select) {
  select.addEventListener("change", function () {
    pagina = 1;
    renderizar();
  });
});
document.getElementById("limparFiltros").addEventListener("click", limparTudo);
document.getElementById("verTodas").addEventListener("click", function () {
  limparTudo();
  irParaResultados();
});
document.querySelectorAll("[data-nav-tipo]").forEach(function (botao) {
  botao.addEventListener("click", function () { definirTipo(botao.dataset.navTipo); });
});
document.getElementById("navIniciantes").addEventListener("click", function () {
  limparTudo();
  irParaResultados();
});
document.getElementById("botaoContagem").addEventListener("click", function () {
  limparTudo();
  irParaResultados();
});
document.querySelectorAll("[data-bloco-tipo]").forEach(function (bloco) {
  bloco.addEventListener("click", function () { definirTipo(bloco.dataset.blocoTipo); });
});
els.grade.addEventListener("click", function (evento) {
  const card = evento.target.closest(".card");
  if (!card) return;
  const item = oportunidades.find(function (o) { return o.url === card.dataset.url; });
  if (!item) return;
  if (evento.target.closest("[data-denunciar]")) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(item.titulo + " - " + item.url).catch(function () {});
    }
    return;
  }
  if (evento.target.closest("[data-nao-vista]")) return;
  const botaoAcao = evento.target.closest("[data-acao]");
  if (botaoAcao) {
    const campo = botaoAcao.dataset.acao;
    const mudanca = {};
    mudanca[campo] = !estadoDe(item)[campo];
    atualizarEstado(item, mudanca);
    renderizar();
    return;
  }
  if (!estadoDe(item).vista) {
    atualizarEstado(item, { vista: true });
    renderizar();
  }
});

els.paginacao.addEventListener("click", function (evento) {
  const botao = evento.target.closest("[data-pagina]");
  if (!botao || botao.disabled) return;
  const destino = botao.dataset.pagina;
  if (destino === "anterior") pagina -= 1;
  else if (destino === "proxima") pagina += 1;
  else pagina = Number(destino);
  renderizar();
  irParaResultados();
});

function preencherSelectPreservando(select, valores, rotulos) {
  const atual = select.value;
  const primeira = select.querySelector("option");
  select.innerHTML = "";
  if (primeira) select.appendChild(primeira);
  preencherSelect(select, valores, rotulos);
  if (valores.indexOf(atual) !== -1) select.value = atual;
}

function aplicarDados(dados) {
  oportunidades = dados;
  const contagens = { emprego: 0, projeto: 0, afiliado: 0, parceria: 0, total: dados.length };
  dados.forEach(function (item) { contagens[item.tipo] = (contagens[item.tipo] || 0) + 1; });
  document.getElementById("resumoHero").textContent = contagens.emprego + " vagas, " + contagens.projeto + " projetos, " + contagens.afiliado + " afiliados e " + contagens.parceria + " parcerias";
  document.querySelectorAll("[data-contagem]").forEach(function (el) {
    el.textContent = contagens[el.dataset.contagem];
  });
  const categorias = Array.from(new Set(dados.map(function (i) { return i.categoria; }).filter(Boolean))).sort();
  const fontes = Array.from(new Set(dados.map(function (i) { return i.fonte; }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, "pt-BR"); });
  preencherSelectPreservando(els.categoria, categorias, ROTULOS_CATEGORIA);
  preencherSelectPreservando(els.fonte, fontes, null);
  document.querySelectorAll("[data-busca-contagem]").forEach(function (el) {
    const termo = normalizar(el.dataset.buscaContagem);
    const total = dados.filter(function (item) {
      const texto = normalizar([item.titulo, item.empresa, item.fonte, item.requisitos, ROTULOS_CATEGORIA[item.categoria] || item.categoria].join(" "));
      return termo.split(/\s+/).every(function (p) { return texto.includes(p); });
    }).length;
    el.textContent = "(" + total + ")";
  });
  if (!dadosCarregados) {
    const estadoUrl = lerEstadoUrl();
    aplicarEstadoUrl(estadoUrl);
    dadosCarregados = true;
    renderizar();
    if (estadoUrl.temParametros && !window.location.hash) irParaResultados();
    return;
  }
  renderizar();
}

let chipsMontados = false;
function carregarDados(manual) {
  const botao = document.getElementById("botaoAtualizar");
  const texto = document.getElementById("textoAtualizar");
  if (manual && botao) {
    botao.disabled = true;
    botao.classList.remove("sucesso");
    botao.classList.add("girando");
    texto.textContent = "Atualizando...";
    els.grade.classList.add("atualizando");
  }
  const esperaMinima = manual ? new Promise(function (resolve) { setTimeout(resolve, 700); }) : Promise.resolve();
  return Promise.all([fetch("data.json?v=" + Date.now(), { cache: "no-store" }), esperaMinima])
    .then(function (resultados) { return resultados[0]; })
    .then(function (resposta) {
      if (!resposta.ok) throw new Error("Falha ao carregar data.json");
      return resposta.json();
    })
    .then(function (dados) {
      aplicarDados(dados);
      if (manual) {
        els.grade.classList.remove("entrada");
        void els.grade.offsetWidth;
        els.grade.classList.add("entrada");
        setTimeout(function () { els.grade.classList.remove("entrada"); }, 900);
      }
      if (!chipsMontados) { montarChips(); chipsMontados = true; }
      if (manual && texto) {
        const agora = new Date();
        const hora = String(agora.getHours()).padStart(2, "0") + ":" + String(agora.getMinutes()).padStart(2, "0");
        texto.textContent = "Atualizado às " + hora;
        if (botao) botao.classList.add("sucesso");
        setTimeout(function () {
          texto.textContent = "Atualizar vagas";
          if (botao) botao.classList.remove("sucesso");
        }, 4000);
      }
    })
    .catch(function () {
      if (manual && texto) {
        texto.textContent = "Não deu, tenta de novo";
        setTimeout(function () { texto.textContent = "Atualizar vagas"; }, 4000);
      } else if (!oportunidades.length) {
        els.resumo.textContent = "Não foi possível carregar a lista agora. Toque em Atualizar vagas.";
      }
    })
    .then(function () {
      if (botao) { botao.disabled = false; botao.classList.remove("girando"); }
      els.grade.classList.remove("atualizando");
    });
}

document.getElementById("botaoAtualizar").addEventListener("click", function () {
  pagina = 1;
  carregarDados(true);
});

/* Perfil simples, salvo só neste navegador */
const CHAVE_PERFIL = "vivatrampo-perfil";
let perfil = carregarPerfil();
let ultimoFocoPerfil = null;

function carregarPerfil() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_PERFIL));
    return salvo && salvo.nome ? salvo : null;
  } catch (e) {
    return null;
  }
}

function primeiroNome(nome) {
  return String(nome || "").trim().split(/\s+/)[0] || "Meu perfil";
}

function atualizarBotaoPerfil() {
  document.getElementById("textoPerfil").textContent = perfil ? primeiroNome(perfil.nome) : "Meu perfil";
}

function contagensPessoais() {
  const contagens = { favorita: 0, candidatada: 0, vista: 0, descartada: 0 };
  oportunidades.forEach(function (item) {
    const pessoal = estadoDe(item);
    Object.keys(contagens).forEach(function (campo) {
      if (pessoal[campo]) contagens[campo] += 1;
    });
  });
  return contagens;
}

function mostrarResumoPerfil() {
  document.getElementById("perfilForm").hidden = true;
  document.getElementById("perfilResumo").hidden = false;
  document.getElementById("perfilTitulo").textContent = "Meu perfil";
  document.getElementById("perfilNomeResumo").textContent = perfil.nome;
  const detalhes = [];
  if (perfil.area) detalhes.push("Área de interesse: " + (ROTULOS_CATEGORIA[perfil.area] || perfil.area));
  if (perfil.procura) detalhes.push("Procura: " + perfil.procura);
  if (perfil.email) detalhes.push(perfil.email);
  document.getElementById("perfilDetalheResumo").textContent = detalhes.join(" · ");
  const contagens = contagensPessoais();
  document.querySelectorAll("[data-perfil-contagem]").forEach(function (el) {
    el.textContent = contagens[el.dataset.perfilContagem];
  });
}

function mostrarFormularioPerfil(editando) {
  document.getElementById("perfilResumo").hidden = true;
  document.getElementById("perfilForm").hidden = false;
  document.getElementById("perfilTitulo").textContent = editando ? "Editar perfil" : "Criar meu perfil";
  document.getElementById("perfilNome").value = editando && perfil ? perfil.nome : "";
  document.getElementById("perfilEmail").value = editando && perfil ? (perfil.email || "") : "";
  document.getElementById("perfilArea").value = editando && perfil ? (perfil.area || "") : "";
  document.getElementById("perfilProcura").value = editando && perfil ? (perfil.procura || "") : "";
  document.getElementById("perfilCancelar").hidden = !editando;
  document.getElementById("perfilErro").hidden = true;
}

function abrirPerfil() {
  ultimoFocoPerfil = document.activeElement;
  document.getElementById("perfilFundo").hidden = false;
  document.body.classList.add("perfil-aberto");
  if (perfil) mostrarResumoPerfil();
  else mostrarFormularioPerfil(false);
  const alvo = perfil ? document.getElementById("perfilFechar") : document.getElementById("perfilNome");
  alvo.focus();
}

function fecharPerfil() {
  document.getElementById("perfilFundo").hidden = true;
  document.body.classList.remove("perfil-aberto");
  if (ultimoFocoPerfil && ultimoFocoPerfil.focus) ultimoFocoPerfil.focus();
}

document.getElementById("botaoPerfil").addEventListener("click", abrirPerfil);
document.getElementById("perfilFechar").addEventListener("click", fecharPerfil);
document.getElementById("perfilFundo").addEventListener("click", function (evento) {
  if (evento.target === this) fecharPerfil();
});
document.addEventListener("keydown", function (evento) {
  if (evento.key === "Escape" && !document.getElementById("perfilFundo").hidden) fecharPerfil();
});

document.getElementById("perfilForm").addEventListener("submit", function (evento) {
  evento.preventDefault();
  const nome = document.getElementById("perfilNome").value.trim();
  const email = document.getElementById("perfilEmail").value.trim();
  const erro = document.getElementById("perfilErro");
  if (!nome) {
    erro.textContent = "Coloque seu nome pra salvar o perfil.";
    erro.hidden = false;
    document.getElementById("perfilNome").focus();
    return;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    erro.textContent = "Confira o e-mail ou deixe o campo vazio.";
    erro.hidden = false;
    document.getElementById("perfilEmail").focus();
    return;
  }
  perfil = {
    nome: nome,
    email: email,
    area: document.getElementById("perfilArea").value,
    procura: document.getElementById("perfilProcura").value.trim()
  };
  localStorage.setItem(CHAVE_PERFIL, JSON.stringify(perfil));
  atualizarBotaoPerfil();
  mostrarResumoPerfil();
});

document.getElementById("perfilEditar").addEventListener("click", function () {
  mostrarFormularioPerfil(true);
  document.getElementById("perfilNome").focus();
});
document.getElementById("perfilCancelar").addEventListener("click", mostrarResumoPerfil);
document.getElementById("perfilApagar").addEventListener("click", function () {
  const confirmado = window.confirm("Apagar seu perfil deste navegador? Suas favoritadas, candidatadas, vistas e descartadas continuam salvas.");
  if (!confirmado) return;
  localStorage.removeItem(CHAVE_PERFIL);
  perfil = null;
  atualizarBotaoPerfil();
  mostrarFormularioPerfil(false);
  document.getElementById("perfilNome").focus();
});

document.querySelectorAll("[data-perfil-lista]").forEach(function (botao) {
  botao.addEventListener("click", function () {
    els.busca.value = "";
    tipoAtual = "";
    els.categoria.value = "";
    els.fonte.value = "";
    els.status.value = botao.dataset.perfilLista;
    pagina = 1;
    fecharPerfil();
    renderizar();
    irParaResultados();
  });
});

atualizarBotaoPerfil();

/* Navbar: some ao descer a página e volta ao subir. */
(function () {
  const topo = document.querySelector(".topo");
  if (!topo) return;
  let ultimoY = Math.max(0, window.scrollY);
  let aguardando = false;
  let sobreTopo = false;

  function atualizarTopo() {
    aguardando = false;
    const y = Math.max(0, window.scrollY);
    const perfilAberto = document.body.classList.contains("perfil-aberto");
    const focoNoTopo = topo.contains(document.activeElement);
    if (y <= topo.offsetHeight || perfilAberto || focoNoTopo || sobreTopo) {
      topo.classList.remove("escondido");
    } else if (y > ultimoY + 6) {
      topo.classList.add("escondido");
    } else if (y < ultimoY - 6) {
      topo.classList.remove("escondido");
    }
    if (Math.abs(y - ultimoY) > 6 || y <= topo.offsetHeight) ultimoY = y;
  }

  window.addEventListener("scroll", function () {
    if (!aguardando) {
      aguardando = true;
      window.requestAnimationFrame(atualizarTopo);
    }
  }, { passive: true });
  topo.addEventListener("focusin", function () { topo.classList.remove("escondido"); });
  topo.addEventListener("pointerenter", function (evento) {
    if (evento.pointerType !== "mouse") return;
    sobreTopo = true;
    topo.classList.remove("escondido");
  });
  topo.addEventListener("pointerleave", function () { sobreTopo = false; });
})();


/* Publicar oportunidade: envio dentro do site, sem sair da página. */
(function () {
  const form = document.getElementById("formPublicar");
  if (!form) return;
  const erro = document.getElementById("pubErro");
  const sucesso = document.getElementById("pubSucesso");
  const botao = form.querySelector('button[type="submit"]');
  function valor(id) { return document.getElementById(id).value.trim(); }
  function mostrarErro(mensagem, campo) {
    erro.textContent = mensagem;
    erro.hidden = false;
    if (campo) document.getElementById(campo).focus();
  }
  form.addEventListener("submit", function (evento) {
    evento.preventDefault();
    const campos = [
      ["pubTipo", "Escolha o tipo da oportunidade."],
      ["pubArea", "Escolha a área."],
      ["pubTitulo", "Coloque o título da oportunidade."],
      ["pubEmpresa", "Coloque a empresa ou seu nome."],
      ["pubContato", "Coloque o link, e-mail ou WhatsApp para se candidatar."],
      ["pubDescricao", "Conte a descrição e os requisitos."]
    ];
    for (let i = 0; i < campos.length; i++) {
      if (!valor(campos[i][0])) {
        mostrarErro(campos[i][1], campos[i][0]);
        return;
      }
    }
    if (!document.getElementById("pubConfirmacao").checked) {
      mostrarErro("Confirme que é home office, para iniciantes e que ninguém paga pra se candidatar.", "pubConfirmacao");
      return;
    }
    erro.hidden = true;
    botao.disabled = true;
    botao.textContent = "Enviando...";
    fetch("/api/publicar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tipo: valor("pubTipo"),
        area: valor("pubArea"),
        titulo: valor("pubTitulo"),
        empresa: valor("pubEmpresa"),
        contato: valor("pubContato"),
        remuneracao: valor("pubRemuneracao"),
        prazo: valor("pubPrazo"),
        descricao: valor("pubDescricao"),
        confirmacao: true,
        site: document.getElementById("pubSite").value
      })
    })
      .then(function (resposta) {
        return resposta.json().catch(function () { return {}; }).then(function (dados) {
          if (!resposta.ok || !dados.ok) {
            throw new Error(dados.erro || "Não deu pra enviar agora. Tenta de novo em instantes.");
          }
        });
      })
      .then(function () {
        form.hidden = true;
        sucesso.hidden = false;
        sucesso.scrollIntoView({ behavior: "smooth", block: "center" });
      })
      .catch(function (e) {
        mostrarErro(e.message || "Não deu pra enviar agora. Tenta de novo em instantes.");
      })
      .finally(function () {
        botao.disabled = false;
        botao.textContent = "Enviar para conferência";
      });
  });
  document.getElementById("pubVoltar").addEventListener("click", function () {
    irParaResultados();
  });
  document.getElementById("pubOutra").addEventListener("click", function () {
    form.reset();
    sucesso.hidden = true;
    form.hidden = false;
    document.getElementById("pubTipo").focus();
  });
})();

montarAnuncios();
iniciarToastAnuncio();
carregarDados(false);
