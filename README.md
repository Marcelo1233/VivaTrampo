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

Mulher de blusa amarela sorrindo, com caneca rosa, trabalhando no laptop em casa.
A imagem é carregada de forma remota, então o repositório fica só com arquivos de texto.
A foto vai embutida no index.html para o site nao depender de link externo.
Página de origem encontrada na busca de imagens: https://www.morgens.nl/?p=12634

## Testar local

```sh
python3 -m http.server 8000
```

Depois abra http://localhost:8000 no navegador.

## Publicar oportunidade

A seção "Publicar oportunidade" envia o formulário para `/api/publicar`, que grava no Supabase com status `pendente` para análise antes de entrar na lista. Para ativar, configure na Vercel, em Settings, Environment Variables:

- `SUPABASE_URL`: URL do projeto Supabase
- `SUPABASE_SECRET_KEY`: chave secreta do Supabase, somente no servidor, nunca no código do site

Depois de salvar as variáveis, faça um novo deploy.
