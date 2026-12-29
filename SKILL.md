---
name: "personal-finance-pwa-standards"
description: >-
  Diretrizes de arquitetura, segurança local, datas dinâmicas, UX responsiva,
  PWA offline e refatoração contínua consolidadas no projeto Bolso. Use ao criar
  ou auditar aplicativos web pessoais em React + TypeScript + Vite + Tailwind CSS
  com persistência local (localStorage).
---

# Padrões e Recomendações de Engenharia — App Pessoal (Bolso)

Este guia consolida todos os ajustes, correções e decisões de refatoração aplicados no projeto **Bolso** para que novas aplicações já nasçam próximas do ideal: seguras, responsivas, offline-first, modulares e livres de dívida técnica.

---

## 1. Produto e Modelo de Uso Pessoal

- **Sem tela de login desnecessária**: para apps estritamente pessoais e locais, não crie fluxo artificial de login/cadastro/sessão. Mantenha os dados de perfil apenas para organização visual (saudação, iniciais e preferências).
- **Dados 100% fictícios e campos abertos**: nunca embuta nomes de bancos, bandeiras ou estabelecimentos reais no código-fonte ou na base de exemplo. Permita que o usuário preencha livremente instituições, bandeiras e descrições em campos de texto.
- **Onboarding imediato (2 ações de dados)**:
  - **Carregar base de exemplo** no primeiro uso para demonstrar o app funcionando.
  - **Limpar lançamentos** com confirmação explícita: zera transações, saldos iniciais, saldos anteriores/meses pagos de faturas, valores acumulados de metas, alertas lidos e assinatura diária de push — preservando contas, cartões, categorias e configurações de segurança.
  - **Restaurar base de exemplo** com confirmação explícita: regenera o estado inicial completo com datas relativas ao dispositivo e limpa o armazenamento local e o digest de push.

---

## 2. Segurança Local: PIN e Biometria

- **PIN real e criptografado**: nunca salve o PIN em texto puro. Use `PBKDF2` com `SHA-256`, salt aleatório por configuração e comparação em tempo constante (`timingSafeEqual` centralizado em um único utilitário compartilhado `crypto.ts`).
- **Tamanho real do PIN na tela de bloqueio**: persista `pinLength` (entre 4 e 6 dígitos) junto com `pinHash` e `pinSalt`. A tela de bloqueio deve exibir exatamente a quantidade de indicadores ("bolinhas") do PIN configurado pelo usuário. Para PINs legados sem `pinLength`, preencha automaticamente o valor ao desbloquear com sucesso.
- **Biometria opcional com fallback**: integre WebAuthn de plataforma apenas quando houver suporte real do dispositivo e **depois** de o PIN estar ativo, mantendo sempre o PIN como alternativa. Ao desativar o PIN, limpe também os campos de biometria (`biometricEnabled`, `biometricCredentialId`).
- **Bloqueio automático**: reative a tela de bloqueio quando a aba/app perder visibilidade (`visibilitychange` → `hidden`) sempre que houver PIN configurado.

---

## 3. Alertas de Vencimento, Leitura e Push Local

- **Pop-up na abertura (1x por sessão)**: exiba automaticamente o modal de contas vencidas/a vencer ao abrir o app (após desbloquear, se houver PIN) apenas quando existirem alertas **não lidos**.
- **Controle de leitura persistido**: gere uma chave estável por alerta (`id + status + dueDate`) e salve em `readAlertKeys` (limitado aos últimos 200 itens). Permita marcar/desmarcar um alerta como lido e marcar todos como lidos, evitando sinalizar repetidamente o que o usuário já revisou.
- **Push local deduplicado**: use Service Worker (`showNotification`) com fallback para `Notification` apenas em contexto seguro e com permissão concedida. Salve uma assinatura diária (`bolso_last_push_digest_v1`) para enviar no máximo uma notificação consolidada por dia para o mesmo conjunto de alertas, e **limpe** essa chave (`clearDailyDigest`) ao zerar ou restaurar os dados.
- **Privacidade nas notificações**: respeite a preferência de ocultar saldos ao montar o texto do resumo de push.

---

## 4. Datas Reais, Calendário e Regras de Fatura

- **Nunca fixar datas ou listas de meses**: elimine constantes como `REFERENCE_TODAY`, `REFERENCE_YESTERDAY` ou `AVAILABLE_MONTHS`. Sempre derive:
  - data de hoje/ontem e hora atual (`HH:mm`) do relógio local do dispositivo;
  - janela móvel de meses (ex.: mês atual + 2 anteriores) combinada com todo mês `YYYY-MM` presente nos lançamentos salvos.
- **Opção "Todos" nos filtros mensais**: disponibilize sempre `ALL_MONTHS_KEY = 'todos'` nos seletores de mês do painel, extrato, orçamentos e cartões, ajustando rótulos e desabilitando ações que exigem competência única (como pagar fatura específica).
- **Base de exemplo sempre relativa**: implemente `createInitialState(ref = new Date())` para gerar lançamentos dos últimos 3 meses, parcela de cartão, rótulos de fechamento/vencimento e prazos de metas relativos ao mês atual.
- **Cálculos de calendário em fonte única**:
  - centralize `getDaysInMonth`, `buildDateInMonth` (limitando o dia ao último dia válido do mês) e `daysDiffFromToday` em `utils/format.ts`;
  - evite aliases redundantes ou fórmulas duplicadas de diferença de dias em outros módulos.
- **Competência explícita em faturas**:
  - ao pagar uma fatura, grave `paidInvoiceMonth: monthKey`, data real (ou dia equivalente limitado ao mês da competência) e hora real local (`HH:mm`);
  - ao excluir um lançamento de pagamento de fatura, reabra usando `target.paidInvoiceMonth ?? target.date.slice(0, 7)` para nunca dessincronizar competência e data.

---

## 5. Persistência Segura e Recuperação de Erros

- **Validação estrutural na leitura do `localStorage`**: nunca confie diretamente em `JSON.parse`. Centralize helpers (`isRecord`, `isFiniteNumber`, `isNonEmptyString`, `filterValidEntities`) e valide campos essenciais de cada entidade (contas, cartões, categorias, lançamentos, orçamentos e metas), descartando apenas registros corrompidos.
- **Consistência das credenciais de segurança**: centralize a checagem de `pinHash` + `pinSalt` + `pinLockEnabled` em uma única expressão (`hasValidPinCreds`) e só habilite `biometricEnabled` se o PIN e o `biometricCredentialId` válido estiverem presentes.
- **Feedback de erro de armazenamento**: trate falhas de escrita (`localStorage` cheio ou modo restrito) exibindo aviso discreto via toast sem quebrar a execução.
- **Error Boundary na raiz**: envolva `<App />` com um `ErrorBoundary` usando os tokens visuais do app, oferecendo ações diretas de **Recarregar aplicativo** e **Restaurar base de exemplo** (que limpa estado e digest de push antes de recarregar).

---

## 6. UI Responsiva, Tokens e Acessibilidade

- **Cabeçalho responsivo sem duplicar DOM**: em telas pequenas, organize o `ScreenHeader` em duas linhas com `flex-wrap` e `order-*` (título e ações na linha 1; seletor de mês na linha 2) para evitar corte de título no celular **sem** renderizar os mesmos botões duas vezes.
- **Tokens semânticos em vez de cores literais**: use exclusivamente os tokens do tema Tailwind CSS v4 (por exemplo, `bg-inverse-surface/45` no fundo de modais em vez de `bg-black/45`). Zero `style={{}}` inline.
- **Modais reutilizáveis**: extraia padrões repetidos em componentes genéricos:
  - `ConfirmDialogModal` para ações destrutivas ou de confirmação;
  - `CurrencyValueModal` para edição rápida de valores monetários (aporte de meta, limite global, etc.).
- **Sem diálogos nativos do navegador**: nunca use `window.alert`, `window.confirm` ou `window.open`; utilize modais acessíveis (`role="dialog"`, `aria-modal="true"`, fechamento com `Escape` e bloqueio de rolagem com contador de modais abertos) e toasts (`role="status"`, `aria-live="polite"`).

---

## 7. Arquitetura Modular e Higiene do Repositório

Estrutura recomendada para apps deste porte:

```text
src/
  components/
    AppShell, ScreenHeader, Modal, ErrorBoundary, PinLockOverlay, ...
    ConfirmDialogModal, CurrencyValueModal
    ProfileAndPreferencesModals, EntityManagerModals
  data/
    seed.ts            → createInitialState(ref) dinâmico
  hooks/
    useBolsoStore.ts   → estado financeiro unificado + efeitos de persistência/tema/toast
    useAppNavigation.ts
    useDueAlertsController.ts
    useSecurityAndPushPreferences.ts
    usePWAInstall.ts, useOnlineStatus.ts
  screens/
    Dashboard, Statement, Budgets, Cards, Settings, Add*
  types/
    bolso.ts
  utils/
    crypto.ts          → timingSafeEqual compartilhado
    pin.ts, biometric.ts
    format.ts          → funções puras (datas, moeda, tokens, máscara)
    exportCsv.ts       → efeito colateral de download CSV isolado
    finance.ts         → regras de saldo, fatura e filtros
    dueAlerts.ts       → cálculo puro de alertas e resumos
    notifications.ts   → API de push local e digest diário
    storage.ts         → leitura/validação/gravação/remoção no localStorage
```

- **Equilíbrio na modularização**: mantenha a loja principal de estado unificada quando os fluxos compartilham muitas relações entre si; extraia **controladores de UI/efeitos** (`useAppNavigation`, `useDueAlertsController`, `useSecurityAndPushPreferences`) e divida modais grandes por domínio.
- **Separação entre funções puras e efeitos colaterais**: mantenha `format.ts` puro; isole downloads, `localStorage`, WebAuthn e `Notification` em módulos próprios.
- **Higiene de dependências e scripts**: remova pacotes não importados (`package.json`) e limpe referências a arquivos inexistentes nos scripts (ex.: remover `server.js` de `"clean"` em apps estáticos). Preserve pastas de protótipos (`design/`) e metadados/ganchos exigidos pela plataforma de build.

---

## 8. PWA Offline e Publicação Estática

- Configure `vite-plugin-pwa` com `base: './'`, `start_url: './'`, `scope: './'`, `lang: 'pt-BR'`, `display: 'standalone'` e ícones `any` + `maskable`.
- Registre o Service Worker na inicialização (`registerSW({ immediate: true })`).
- Exiba indicador sutil de modo offline e ofereça controle de instalação in-app (incluindo orientação para dispositivos sem `beforeinstallprompt`).
- Faça cache de fontes com `CacheFirst` e `cleanupOutdatedCaches: true`.

---

## 9. Checklist de Auditoria Antes de Concluir Qualquer Alteração

1. **Busca de resíduos e violações** (executar em `src/` e config):
   - Zero `console.*`, `any`, `@ts-ignore`, `@ts-expect-error`, `TODO`/`FIXME`, `style={{}}`.
   - Zero `window.alert`, `window.confirm`, `window.open`.
   - Zero datas fixas em código ou na base de exemplo (`2025-`, `2026-`, etc.) e zero marcas reais não solicitadas.
   - Zero cores literais (`bg-black`, `bg-white`) quando existir token semântico.
   - Zero imports/exports/dependências ociosas após refatorações.
2. **TypeScript estrito**: manter `strict: true`, `noUnusedLocals: true` e `noUnusedParameters: true`.
3. **Verificação combinada**: rodar checagem de tipos (`tsc --noEmit`) **e** build de produção (`vite build`) juntos ao final de cada rodada.
4. **Fluxo seguro de refatoração**:
   - Auditar primeiro em modo somente leitura.
   - Confirmar escopo, política de datas e profundidade de modularização antes de editar arquivos.
   - Preservar integralmente funcionalidades já aprovadas (nenhuma regressão silenciosa).
