# VivaTrampo, versão estática para a Vercel

Site estático, sem build: `index.html`, `styles.css`, `app.js` e `data.json`.
É só importar esta pasta na Vercel como projeto novo, sem comando de build e sem variáveis de ambiente.

## O que tem aqui

- 105 oportunidades em `data.json`: 78 vagas, 7 projetos e 20 parcerias.
- Busca, chips por tipo com contagens, filtros por área, fonte e lista pessoal, ordenação e paginação de 12 por página.
- Favorito, candidatura, descarte e marcação de vista ao clicar, salvos no `localStorage` do navegador de cada visitante.
- Perfil simples no botão do topo, com nome, e-mail opcional, área de interesse e contadores das marcações. Fica salvo só no `localStorage` do navegador, sem senha e sem servidor.
- Logo em SVG inline no topo, no rodapé e no favicon: quadrado verde arredondado com V branco e verde-lima formando telhado de casa.
- Nenhuma chave de API no código. A lista é um retrato fixo: para atualizar, gere um novo `data.json` e faça um novo deploy.

## Foto do hero

Mulher sorrindo trabalhando no laptop em casa, foto de Andrea Piacquadio no Pexels,
com licença gratuita do Pexels: https://www.pexels.com/pt-br/foto/mulher-copo-taca-caneca-3915870/
A foto vai embutida no index.html, otimizada para web, para o site não depender de link externo.

## Testar local

```sh
python3 -m http.server 8000
```

Depois abra http://localhost:8000 no navegador.

## Publicar oportunidade

A seção "Publicar oportunidade" tem formulário dentro do site com tipo, área, título,
empresa, contato, remuneração, prazo, descrição e confirmação. Ao enviar, o site copia
os dados e abre o formulário oficial do Google Forms para a pessoa colar, conferir e
confirmar o envio lá: https://docs.google.com/forms/d/e/1FAIpQLSdi-xKLP-l9-2UlarNrgEFdHjsGx77PcRgqpHJ1vbeeeleYag/viewform
(formId 1iZPEzlQciu_Br9WJgeIsZEQ_IUnge7Bvr6h9z9ajXYc). Isso é assim porque a API do
Google Forms não expõe os campos de envio direto e a rota antiga api/publicar.js depende
de variáveis na Vercel que não foram configuradas. O site não mostra sucesso falso: a
confirmação explica que falta confirmar no formulário oficial. Depois do envio, a
rodada diária confere as respostas, aprova as dentro das regras e cadastra no site.

## Denúncias

Botão Denunciar em cada card abre o formulário "Denunciar oportunidade no VivaTrampo":
https://docs.google.com/forms/d/e/1FAIpQLSclfZPg9ef6lne1fXjzL_oa2MuVdNPctRWmhMcXGLYQVZX8PA/viewform
(formId 13HZQRfw-jhrozxrSnIdNzoaIB-UAg9vbilk2nDlimhA). O clique copia título e link do card
para a pessoa colar no formulário. Quem lê é o dono do formulário no Google Forms.
A rodada diária ainda não lê denúncias automaticamente.
