// Publicar oportunidade sem sair do site.
// Recebe os dados do formulário do VivaTrampo, valida e envia por trás
// para o formulário oficial do Google Forms do usuário, que é onde a
// rodada diária lê as respostas. Nenhuma chave fica no código: o
// formulário é público, sem login e sem coletar e-mail.

const FORM_BASE =
  "https://docs.google.com/forms/d/e/1FAIpQLSdi-xKLP-l9-2UlarNrgEFdHjsGx77PcRgqpHJ1vbeeeleYag";

const TIPOS = ["Vaga de emprego", "Projeto", "Programa de afiliados", "Parceria"];
const AREAS = [
  "Programação",
  "Administrativo",
  "Atendimento",
  "Social media",
  "Vídeo",
  "Tráfego pago",
  "Design",
  "Conteúdo",
  "Vendas",
  "Outros"
];
const CONFIRMACAO =
  "Confirmo que é home office, para iniciantes e que ninguém paga pra se candidatar ou conseguir o cliente.";

// Título exato de cada pergunta no formulário oficial.
const PERGUNTAS = {
  tipo: "Tipo",
  area: "Área",
  titulo: "Título da oportunidade",
  empresa: "Empresa ou seu nome",
  contato: "Link, e-mail ou WhatsApp para se candidatar",
  remuneracao: "Remuneração, se tiver",
  prazo: "Prazo, se tiver",
  descricao: "Descrição e requisitos",
  confirmacao: "Confirmação"
};

function limpar(valor, maximo) {
  return String(valor == null ? "" : valor).trim().slice(0, maximo);
}

function contatoValido(contato) {
  if (/^https?:\/\/\S+$/i.test(contato)) return true;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contato)) return true;
  const digitos = contato.replace(/\D/g, "");
  return digitos.length >= 10 && digitos.length <= 13;
}

// Lê a página pública do formulário e mapeia cada pergunta ao seu
// identificador entry, usando os dados embutidos na página.
function mapearEntrys(html) {
  const marcador = "FB_PUBLIC_LOAD_DATA_";
  const inicio = html.indexOf(marcador);
  if (inicio < 0) return null;
  const abre = html.indexOf("[", inicio);
  if (abre < 0) return null;
  let profundidade = 0;
  let dentroTexto = false;
  let escape = false;
  let fim = -1;
  for (let i = abre; i < html.length; i++) {
    const c = html[i];
    if (dentroTexto) {
      if (escape) escape = false;
      else if (c === "\\") escape = true;
      else if (c === '"') dentroTexto = false;
      continue;
    }
    if (c === '"') dentroTexto = true;
    else if (c === "[") profundidade++;
    else if (c === "]") {
      profundidade--;
      if (profundidade === 0) {
        fim = i;
        break;
      }
    }
  }
  if (fim < 0) return null;
  let dados;
  try {
    dados = JSON.parse(html.slice(abre, fim + 1));
  } catch (e) {
    return null;
  }
  const titulos = {};
  Object.keys(PERGUNTAS).forEach(function (chave) {
    titulos[PERGUNTAS[chave]] = chave;
  });
  const entrys = {};
  function andar(no) {
    if (!Array.isArray(no)) return;
    // Item de pergunta: [id, título, descrição, tipo, [[entryId, ...]]]
    if (
      typeof no[1] === "string" &&
      titulos[no[1]] &&
      Array.isArray(no[4]) &&
      Array.isArray(no[4][0]) &&
      typeof no[4][0][0] === "number"
    ) {
      entrys[titulos[no[1]]] = no[4][0][0];
    }
    no.forEach(andar);
  }
  andar(dados);
  return entrys;
}

function pegarToken(html, nome) {
  const padrao = new RegExp('name="' + nome + '"[^>]*value="([^"]*)"');
  const achado = html.match(padrao);
  return achado ? achado[1] : "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ erro: "Método não permitido." });
  }
  let corpo = req.body || {};
  if (typeof corpo === "string") {
    try {
      corpo = JSON.parse(corpo);
    } catch (e) {
      corpo = {};
    }
  }
  // Campo oculto anti-spam: robô preenche, pessoa não vê.
  if (corpo.site) {
    return res.status(200).json({ ok: true });
  }

  const tipo = limpar(corpo.tipo, 40);
  const area = limpar(corpo.area, 40);
  const titulo = limpar(corpo.titulo, 120);
  const empresa = limpar(corpo.empresa, 80);
  const contato = limpar(corpo.contato, 200);
  const remuneracao = limpar(corpo.remuneracao, 80);
  const prazo = /^\d{4}-\d{2}-\d{2}$/.test(corpo.prazo || "") ? corpo.prazo : "";
  const descricao = limpar(corpo.descricao, 1500);
  const confirmacao = corpo.confirmacao === true;

  if (!TIPOS.includes(tipo)) {
    return res.status(400).json({ erro: "Escolha o tipo da oportunidade." });
  }
  if (!AREAS.includes(area)) {
    return res.status(400).json({ erro: "Escolha a área." });
  }
  if (!titulo || !empresa || !descricao) {
    return res
      .status(400)
      .json({ erro: "Confere os campos: título, empresa e descrição são obrigatórios." });
  }
  if (!contatoValido(contato)) {
    return res
      .status(400)
      .json({ erro: "Coloque um link, e-mail ou WhatsApp válido para se candidatar." });
  }
  if (!confirmacao) {
    return res.status(400).json({
      erro: "Confirme que é home office, para iniciantes e que ninguém paga pra se candidatar."
    });
  }

  try {
    const pagina = await fetch(FORM_BASE + "/viewform", {
      headers: { "User-Agent": "Mozilla/5.0 VivaTrampo" }
    });
    if (!pagina.ok) throw new Error("formulario indisponivel");
    const html = await pagina.text();
    const entrys = mapearEntrys(html);
    const obrigatorios = ["tipo", "area", "titulo", "empresa", "contato", "descricao", "confirmacao"];
    if (!entrys || obrigatorios.some(function (c) { return !entrys[c]; })) {
      throw new Error("campos nao mapeados");
    }
    const cookies = (pagina.headers.get("set-cookie") || "")
      .split(/,(?=[^;]+?=)/)
      .map(function (c) { return c.split(";")[0].trim(); })
      .filter(Boolean)
      .join("; ");

    const envio = new URLSearchParams();
    envio.set("entry." + entrys.tipo, tipo);
    envio.set("entry." + entrys.area, area);
    envio.set("entry." + entrys.titulo, titulo);
    envio.set("entry." + entrys.empresa, empresa);
    envio.set("entry." + entrys.contato, contato);
    if (remuneracao && entrys.remuneracao) {
      envio.set("entry." + entrys.remuneracao, remuneracao);
    }
    if (prazo && entrys.prazo) {
      const partes = prazo.split("-");
      envio.set("entry." + entrys.prazo + "_year", partes[0]);
      envio.set("entry." + entrys.prazo + "_month", String(Number(partes[1])));
      envio.set("entry." + entrys.prazo + "_day", String(Number(partes[2])));
    }
    envio.set("entry." + entrys.descricao, descricao);
    envio.set("entry." + entrys.confirmacao, CONFIRMACAO);
    envio.set("fvv", "1");
    envio.set("pageHistory", "0");
    const fbzx = pegarToken(html, "fbzx");
    if (fbzx) envio.set("fbzx", fbzx);

    const resposta = await fetch(FORM_BASE + "/formResponse", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "Mozilla/5.0 VivaTrampo",
        Referer: FORM_BASE + "/viewform",
        Cookie: cookies
      },
      body: envio.toString(),
      redirect: "follow"
    });
    const texto = await resposta.text();
    const aceitou =
      resposta.ok &&
      (/resposta foi registrada/i.test(texto) ||
        /response has been recorded/i.test(texto) ||
        /freebirdFormviewerViewResponseConfirmationMessage/i.test(texto));
    if (!aceitou) {
      return res.status(502).json({
        erro: "Não deu pra enviar agora. Confere os campos e tenta de novo em instantes."
      });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(502).json({
      erro: "Não deu pra enviar agora. Tenta de novo em instantes."
    });
  }
}
