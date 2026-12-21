# VivaTrampo, versão estática para a Vercel

Site estático, sem build: `index.html`, `styles.css`, `app.js` e `data.json`.
É só importar esta pasta na Vercel como projeto novo, sem comando de build e sem variáveis de ambiente.

## O que tem aqui

- 105 oportunidades em `data.json`: 78 vagas, 7 projetos e 20 parcerias.
- Busca, filtros por tipo, área, fonte e lista pessoal, ordenação e paginação de 12 por página.
- Favorito, candidatura, descarte e marcação de vista salvos no `localStorage` do navegador de cada visitante.
- Nenhuma chave de API no código. A lista é um retrato fixo: para atualizar, gere um novo `data.json` e faça um novo deploy.

## Foto do hero

Foto remota do Pexels: mulher de blusa amarela trabalhando no laptop em casa.
Fonte: Pexels, foto 7595270, de cottonbro studio.
Página da foto: https://www.pexels.com/es-es/foto/trabajando-sentado-espacio-de-trabajo-mueble-7595270/
A imagem é carregada de images.pexels.com, então o repositório fica só com arquivos de texto.

## Testar local

```sh
python3 -m http.server 8000
```

Depois abra http://localhost:8000 no navegador.
