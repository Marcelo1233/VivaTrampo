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

function montarChips() {
  els.chips.addEventListener("click", function (evento) {
    const chip = evento.target.closest("[data-chip-tipo]");
    if (!chip) return;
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

function cardHtml(item) {
  const pessoal = estadoDe(item);
  const empresaFonte = [item.empresa, item.fonte].filter(Boolean).join(" · ");
  const meta = [item.fonte, ROTULOS_CATEGORIA[item.categoria] || item.categoria, "Home office", formatarPrazo(item.prazo)].filter(Boolean).join(" · ");
  const dataBusca = formatarDataBusca(item.data_busca);
  return (
    '<article class="card' + (pessoal.vista ? " vista" : "") + '" data-url="' + escapar(item.url) + '">' +
      '<div class="card-topo"><span class="tipo tipo-' + escapar(item.tipo) + '">' + escapar(ROTULOS_TIPO[item.tipo] || item.tipo) + "</span>" +
      '<span class="card-topo-direita">' +
      (dataBusca ? '<span class="selo-data" title="' + escapar(dataBusca.titulo) + '">' + escapar(dataBusca.texto) + "</span>" : "") +
      (pessoal.vista ? '<span class="selo-vista">Vista</span>' : "") + "</span></div>" +
      "<h3>" + escapar(item.titulo) + "</h3>" +
      (empresaFonte ? '<p class="card-empresa">' + escapar(empresaFonte) + "</p>" : "") +
      (item.remuneracao ? '<p class="card-remuneracao">' + escapar(item.remuneracao) + "</p>" : "") +
      (item.requisitos ? '<p class="card-requisitos">' + escapar(item.requisitos) + "</p>" : "") +
      '<p class="card-meta">' + escapar(meta) + "</p>" +
      '<div class="card-acoes">' +
        '<a class="ver" href="' + escapar(item.url) + '" target="_blank" rel="noopener noreferrer">Ver oportunidade</a>' +
        '<button type="button" class="acao' + (pessoal.favorita ? " ativa" : "") + '" data-acao="favorita">' + (pessoal.favorita ? "Favoritada" : "Favoritar") + "</button>" +
        '<button type="button" class="acao' + (pessoal.candidatada ? " ativa" : "") + '" data-acao="candidatada">' + (pessoal.candidatada ? "Candidatei" : "Já me candidatei") + "</button>" +
        '<button type="button" class="acao' + (pessoal.descartada ? " ativa" : "") + '" data-acao="descartada">' + (pessoal.descartada ? "Restaurar" : "Descartar") + "</button>" +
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

function renderizar() {
  sincronizarChips();
  const lista = filtrar();
  const totalPaginas = Math.max(1, Math.ceil(lista.length / POR_PAGINA));
  if (pagina > totalPaginas) pagina = totalPaginas;
  const inicio = (pagina - 1) * POR_PAGINA;
  const daPagina = lista.slice(inicio, inicio + POR_PAGINA);

  els.grade.innerHTML = daPagina.map(cardHtml).join("");
  els.vazio.hidden = lista.length !== 0;
  if (lista.length === 0) {
    els.resumo.textContent = "Nenhuma oportunidade encontrada.";
  } else {
    els.resumo.textContent = "Mostrando " + (inicio + 1) + " a " + (inicio + daPagina.length) + " de " + lista.length + (lista.length === 1 ? " oportunidade." : " oportunidades.");
  }
  renderizarPaginacao(totalPaginas);
  document.querySelectorAll("[data-busca-rapida]").forEach(function (botao) {
    botao.classList.toggle("ativo", normalizar(els.busca.value.trim()) === normalizar(botao.dataset.buscaRapida));
  });
  atualizarUrl();
}

function irParaResultados() {
  els.resultados.scrollIntoView({ behavior: "smooth", block: "start" });
}

function definirTipo(tipo) {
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
    els.busca.value = botao.dataset.buscaRapida;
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

carregarDados(false);
