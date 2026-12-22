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

O site tem dois espaços fixos de anúncio, fora da lista de oportunidades: um
entre os resultados e a seção Publicar, e outro no fim da página, antes do
rodapé. O segundo espaço é o anúncio de divulgação paga do próprio VivaTrampo,
chamando empresa ou pessoa para aparecer no site. Todo anúncio mostra o selo
"Anúncio" bem visível, para não misturar com oportunidade de verdade.

Também tem um toast de anúncio, aquele card pequeno no canto de baixo da tela
que aparece depois de um tempo, fica alguns segundos e some sozinho. Ele mostra
os anúncios comuns da rotação e, depois de cada 3 anúncios mostrados, o próximo
é o banner de divulgação paga, o mesmo do segundo espaço fixo. O toast tem botão
de fechar bem visível. Fechar cala o toast por 7 dias naquele navegador. Ele não
aparece logo ao abrir a página, nem com o perfil aberto, nem enquanto a pessoa
está na seção Publicar ou preenchendo o formulário. São no máximo 4 toasts por
visita, com intervalo longo entre um e outro.

Para trocar um anúncio da casa por link de afiliado ou anunciante pagante, edite
a lista `ANUNCIOS` no começo do `app.js`. Cada anúncio tem `selo`, `titulo`,
`texto`, `botao` e `link`. Para o anunciante entrar também no toast, adicione o
nome dele na lista `ANUNCIOS_TOAST`, logo abaixo de `ANUNCIOS`. O banner de
divulgação paga é a entrada `divulgacao` de `ANUNCIOS` e fica fora de
`ANUNCIOS_TOAST`, porque ele entra sozinho na rotação. Para mudar a frequência
de 3 em 3, altere `aCada` em `TOAST_ANUNCIO`, também no começo do `app.js`. Lá
também ficam o tempo até o primeiro toast, quanto tempo ele fica na tela, o
intervalo entre um e outro e o limite por visita. Link externo ganha
`rel="sponsored nofollow"` e abre em nova aba sozinho. Mantenha o selo
"Anúncio" e não coloque promessa de ganho.
