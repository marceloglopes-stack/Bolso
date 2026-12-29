# Bolso — Controle Financeiro Pessoal

Aplicação web estática (React + TypeScript + Vite + Tailwind CSS) e PWA offline-first com persistência local no navegador (`localStorage`). Não requer servidor, login nem chaves de API para funcionar.

## Documentação

- [Documentação funcional e técnica completa (`docs/DOCUMENTACAO.md`)](./docs/DOCUMENTACAO.md) — visão geral, telas, regras de negócio, arquitetura, modelo de dados, segurança (PIN/biometria), notificações, PWA e tokens de tema.
- [Padrões e checklist de engenharia (`SKILL.md`)](./SKILL.md) — boas práticas e recomendações de refatoração consolidadas no projeto.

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
