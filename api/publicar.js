const TIPOS = ["emprego", "projeto", "parceria"];
const CATEGORIAS = ["programacao", "administrativo", "atendimento", "social_media", "video", "trafego_pago", "design", "conteudo", "vendas", "outros"];

function limpar(valor, maximo) {
  return String(valor || "").trim().slice(0, maximo);
}

function contatoParaUrl(contato) {
  const texto = contato.trim();
  if (/^https?:\/\//i.test(texto)) return texto;
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto)) return "mailto:" + texto;
  const digitos = texto.replace(/\D/g, "");
  if (digitos.length >= 10 && digitos.length <= 13) {
    return "https://wa.me/" + (digitos.startsWith("55") ? digitos : "55" + digitos);
  }
  return "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ erro: "Método não permitido." });
  }
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseUrl || !supabaseKey) {
    return res.status(503).json({ erro: "A publicação ainda está sendo ativada." });
  }
  const corpo = req.body || {};
  if (corpo.site) {
    return res.status(200).json({ ok: true });
  }
  const titulo = limpar(corpo.titulo, 120);
  const empresa = limpar(corpo.empresa, 80);
  const contato = limpar(corpo.contato, 200);
  const requisitos = limpar(corpo.requisitos, 800);
  const remuneracao = limpar(corpo.remuneracao, 80);
  const prazo = /^\d{4}-\d{2}-\d{2}$/.test(corpo.prazo || "") ? corpo.prazo : null;
  const tipo = TIPOS.includes(corpo.tipo) ? corpo.tipo : "emprego";
  const categoria = CATEGORIAS.includes(corpo.categoria) ? corpo.categoria : "outros";
  const url = contatoParaUrl(contato);
  if (!titulo || !empresa || !requisitos || !url) {
    return res.status(400).json({ erro: "Confere os campos: título, empresa, descrição e um link, e-mail ou WhatsApp válido." });
  }
  const registro = {
    titulo,
    empresa,
    categoria,
    tipo,
    regime: "home office",
    fonte: "Publicado no VivaTrampo",
    url,
    requisitos: requisitos + " Contato gratuito: " + contato,
    remuneracao: remuneracao || null,
    prazo,
    status: "pendente"
  };
  const resposta = await fetch(supabaseUrl.replace(/\/$/, "") + "/rest/v1/oportunidades?on_conflict=url", {
    method: "POST",
    headers: {
      apikey: supabaseKey,
      "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates,return=minimal"
    },
    body: JSON.stringify(registro)
  });
  if (!resposta.ok) {
    return res.status(502).json({ erro: "Não deu pra salvar agora." });
  }
  return res.status(200).json({ ok: true });
}
