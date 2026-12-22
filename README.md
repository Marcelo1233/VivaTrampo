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
empresa, contato, remuneração, prazo, descrição e confirmação. O envio acontece sem
sair da página: o site manda os dados para a função `api/publicar.js` na Vercel, que
valida os campos e envia por trás para o formulário oficial do Google Forms do usuário:
https://docs.google.com/forms/d/e/1FAIpQLSdi-xKLP-l9-2UlarNrgEFdHjsGx77PcRgqpHJ1vbeeeleYag/viewform
(formId 1iZPEzlQciu_Br9WJgeIsZEQ_IUnge7Bvr6h9z9ajXYc). A função lê os identificadores
de cada pergunta na página pública do formulário na hora do envio, então não precisa
de chave, variável de ambiente nem login. A confirmação na página só aparece depois
que o Google aceita o envio. Se falhar, o site mostra o erro e mantém os dados no
formulário para tentar de novo. Depois do envio, a rodada diária confere as respostas,
aprova as dentro das regras e cadastra no site.

## Denúncias

Botão Denunciar em cada card abre o formulário "Denunciar oportunidade no VivaTrampo":
https://docs.google.com/forms/d/e/1FAIpQLSclfZPg9ef6lne1fXjzL_oa2MuVdNPctRWmhMcXGLYQVZX8PA/viewform
(formId 13HZQRfw-jhrozxrSnIdNzoaIB-UAg9vbilk2nDlimhA). O clique copia título e link do card
para a pessoa colar no formulário. Quem lê é o dono do formulário no Google Forms.
A rodada diária ainda não lê denúncias automaticamente.

## Anúncios

O site tem dois espaços de anúncio, fora da lista de oportunidades: um entre os
resultados e a seção Publicar, e outro no fim da página, antes do rodapé. Todo
anúncio mostra o selo "Anúncio" bem visível, para não misturar com oportunidade
de verdade. Por enquanto os dois são anúncio da casa: publicar oportunidade de
graça e chamar empresa para anunciar.

Para trocar um anúncio da casa por link de afiliado ou patrocinador, edite a
lista `ANUNCIOS` no começo do `app.js`. Cada anúncio tem `selo`, `titulo`,
`texto`, `botao` e `link`. Troque título, texto, botão e link pelo do afiliado
ou patrocinador. Link externo ganha `rel="sponsored nofollow"` e abre em nova
aba sozinho. Mantenha o selo "Anúncio" e não coloque promessa de ganho.
