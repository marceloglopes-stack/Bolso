# Bolso — Controle Financeiro Pessoal

Aplicação web estática (React + TypeScript + Vite + Tailwind CSS) com persistência local no navegador (`localStorage`). Não requer servidor nem chaves de API para funcionar.

## Publicação no GitHub Pages

1. Envie este projeto para um repositório no GitHub (branch `main`).
2. No repositório, acesse **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **GitHub Actions**.
4. O workflow `.github/workflows/deploy-pages.yml` executa a checagem de tipos, gera o build em `dist/` com caminhos relativos (`base: './'`) e publica automaticamente.

## Desenvolvimento local

```bash
npm install
npm run dev
```

## Build e pré-visualização

```bash
npm run lint
npm run build
npm run preview
```
