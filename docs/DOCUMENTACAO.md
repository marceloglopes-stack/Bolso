# Bolso — Documentação Funcional e Técnica

Documentação completa do **Bolso**, aplicativo web estático (PWA offline-first) de controle financeiro pessoal, sem servidor, sem tela de login e com persistência 100% local no navegador.

---

## Sumário

1. [Visão Geral](#1-visão-geral)
2. [Documentação Funcional](#2-documentação-funcional)
   - [2.1 Modelo de Uso e Navegação](#21-modelo-de-uso-e-navegação)
   - [2.2 Telas Principais](#22-telas-principais)
   - [2.3 Telas de Cadastro e Edição](#23-telas-de-cadastro-e-edição)
   - [2.4 Alertas de Vencimento e Notificações](#24-alertas-de-vencimento-e-notificações)
   - [2.5 Segurança Local (PIN e Biometria)](#25-segurança-local-pin-e-biometria)
   - [2.6 Gerenciamento de Dados (Limpar e Restaurar)](#26-gerenciamento-de-dados-limpar-e-restaurar)
   - [2.7 Regras de Negócio](#27-regras-de-negócio)
3. [Documentação Técnica](#3-documentação-técnica)
   - [3.1 Stack e Requisitos](#31-stack-e-requisitos)
   - [3.2 Arquitetura da Aplicação](#32-arquitetura-da-aplicação)
   - [3.3 Estrutura de Pastas](#33-estrutura-de-pastas)
   - [3.4 Modelo de Dados (`AppState`)](#34-modelo-de-dados-appstate)
   - [3.5 Persistência e Validação (`localStorage`)](#35-persistência-e-validação-localstorage)
   - [3.6 Datas Dinâmicas e Base de Exemplo](#36-datas-dinâmicas-e-base-de-exemplo)
   - [3.7 Segurança: PIN (PBKDF2) e Biometria (WebAuthn)](#37-segurança-pin-pbkdf2-e-biometria-webauthn)
   - [3.8 Notificações Push Locais e Deduplicação](#38-notificações-push-locais-e-deduplicação)
   - [3.9 Exportação CSV e Resiliência (Error Boundary)](#39-exportação-csv-e-resiliência-error-boundary)
   - [3.10 PWA e Funcionamento Offline](#310-pwa-e-funcionamento-offline)
   - [3.11 Sistema de Design e Tokens de Tema](#311-sistema-de-design-e-tokens-de-tema)
4. [Desenvolvimento, Build e Publicação](#4-desenvolvimento-build-e-publicação)
5. [Referências Complementares](#5-referências-complementares)

---

## 1. Visão Geral

O **Bolso** foi projetado para controle financeiro pessoal rápido e privado, permitindo acompanhar:

- Saldo disponível e acumulado;
- Entradas, saídas e transferências entre contas;
- Extrato completo com busca, filtros avançados e exportação CSV;
- Limites mensais (global e por categoria) e metas de economia;
- Cartões de crédito, faturas mensais, pagamento e reabertura automática ao excluir o pagamento;
- Alertas de contas/faturas vencidas ou próximas do vencimento com pop-up, controle de leitura e notificação push local;
- Proteção opcional por PIN criptografado (4 a 6 dígitos) e biometria de plataforma (Face ID, Touch ID ou digital).

| Característica | Detalhe |
| :--- | :--- |
| **Tipo** | SPA estática e Progressive Web App (PWA) |
| **Autenticação** | Sem login; uso pessoal direto no dispositivo |
| **Persistência** | Exclusivamente `localStorage` do navegador |
| **Backend / APIs** | Nenhum (0 chaves de API, 0 servidor) |
| **Idioma** | Português do Brasil (`pt-BR`) |
| **Temas** | Claro e escuro |
| **Instituições e marcas** | 100% fictícias na base de exemplo; preenchimento livre pelo usuário |

---

## 2. Documentação Funcional

### 2.1 Modelo de Uso e Navegação

- **Abertura direta**: não existe tela de login. Se o bloqueio por PIN estiver ativado, apenas a tela de desbloqueio é exibida antes do conteúdo.
- **Cabeçalho responsivo (`ScreenHeader`)**:
  - Exibe saudação/subtítulo, título da tela, seletor de mês (incluindo a opção **`Todos`**) e botões de ação (alertas com contador de não lidos, ocultar/mostrar saldos e configurações).
  - No celular, organiza automaticamente em duas linhas para evitar corte de título sem duplicar controles na interface.
- **Navegação principal**:
  - **Início** (`dashboard`)
  - **Extrato** (`statement`)
  - **Orçamentos** (`budgets`)
  - **Cartões** (`cards`)
  - **Ação rápida (+)** para registrar nova transação
  - **Configurações** (`settings`) acessível pelo cabeçalho

### 2.2 Telas Principais

| Tela | Funcionalidades |
| :--- | :--- |
| **Início (`dashboard`)** | Card de saldo (disponível no mês ou acumulado em `Todos`), totais de entradas e saídas, barra de progresso do limite global mensal com status (`No ritmo`, `Atenção` >= 80%, `Acima do limite` >= 100%), atalhos rápidos (`Receita`, `Despesa`, `Transferir`), resumo de gastos por categoria (alternância `Semana`/`Mês` e clique duplo para abrir o extrato filtrado) e lista das 5 últimas movimentações. |
| **Extrato (`statement`)** | Resumo de entradas e saídas do período selecionado, busca textual (descrição, categoria e meio de pagamento), modal de filtros por período (`7 dias`, mês atual/selecionado, `Mês passado`, `90 dias`, `Todos os meses`) e categoria (incluindo `Receitas`, `Transferências` e `Saúde e Lazer`), chips removíveis de filtros ativos, agrupamento por data com rótulos `Hoje`/`Ontem`, edição ao tocar no lançamento e exportação **CSV**. |
| **Orçamentos (`budgets`)** | Card do limite mensal global com edição rápida em modal monetário, lista de limites por categoria (alternância `Semana`/`Mês`, alertas visuais aos 80% e 100%, criação/edição/exclusão) e lista de metas de economia (barra de progresso, prazo, registro rápido de aporte em modal, edição e exclusão). |
| **Cartões (`cards`)** | Grade de seleção de cartões ativos com final e fatura do período, detalhes da fatura (valor total, status `Aberta`/`Paga`, uso do limite, disponível, fechamento e vencimento), botão **Pagar fatura** escolhendo a conta de débito (desabilitado em `Todos`), edição do cartão e lista de compras da fatura. |
| **Configurações (`settings`)** | Edição de perfil local (nome/e-mail), fechamento do mês, ocultar saldos ao abrir, lembretes de vencimento (com escolha de antecedência: 1, 2, 3, 5 ou 7 dias), notificações push locais (com botão de teste), tema escuro, status offline e instalação do PWA, gerenciador de contas e cartões, gerenciador de categorias, bloqueio por PIN, desbloqueio por biometria, **Limpar lançamentos** e **Restaurar base de exemplo**. |

### 2.3 Telas de Cadastro e Edição

- **Nova / Editar Transação (`add-transaction`)**:
  - Tipos: `Despesa`, `Receita` e `Transferir`.
  - Valor monetário com validação (`> 0`).
  - Descrição (com fallback padrão se deixada em branco), grade de categorias compatíveis com o tipo, escolha de data (`Hoje`, `Ontem` ou data específica) e origem/destino (contas ou cartões para despesas; validação impedindo conta de origem igual à conta de destino em transferências).
  - Opção de transação fixa mensal (`recurring`).
  - Para despesas que não sejam pagamento de fatura: agendamento de **data de vencimento** e status **pendente/paga** para integração com os alertas.
  - Em modo edição, permite excluir o lançamento.
- **Nova / Editar Conta (`add-account`)**: nome, instituição financeira (campo de texto livre), tipo (`Conta corrente`, `Poupança`, `Carteira`), saldo inicial e opção de incluir no saldo do painel. Impede excluir a última conta restante.
- **Novo / Editar Cartão (`add-card`)**: nome, bandeira/rede (campo de texto livre), últimos 4 dígitos, limite, dia de fechamento, dia de vencimento, conta de débito padrão, saldo anterior da fatura e cor do cartão. Impede excluir o último cartão restante.
- **Nova / Editar Categoria (`add-category`)**: nome, tipo (`despesa`/`receita`), ícone, cor semântica e exibição nos gráficos. Categorias padrão não podem ser excluídas.
- **Novo / Editar Planejamento (`add-plan`)**: alternância entre criar/editar **Orçamento** (categoria, teto mensal, repetição mensal, alerta em 80%) ou **Meta** (nome, valor alvo, valor atual, prazo, aporte mensal, conta vinculada e ícone).

### 2.4 Alertas de Vencimento e Notificações

- **Fontes de alerta**:
  1. Faturas de cartão em aberto com valor `> 0` cuja data de vencimento está atrasada, é hoje ou está dentro do limite de dias configurado (`reminderDaysBefore`).
  2. Despesas agendadas com `dueDate` e `isPaid === false` no mesmo critério.
- **Classificação**: `overdue` (em atraso), `due-today` (vence hoje) e `upcoming` (a vencer).
- **Pop-up automático**: exibido uma vez por sessão ao abrir o app (após desbloquear, se houver PIN) apenas se houver alertas **não lidos**.
- **Controle de leitura**: cada alerta possui chave única (`id:status:dueDate`). O usuário pode marcar/desmarcar alertas individualmente ou clicar em marcar todos como lidos; alertas lidos deixam de contar no selo do cabeçalho e não reabrem o pop-up automaticamente.
- **Ações rápidas no modal**: marcar conta agendada como paga, abrir diretamente a fatura no cartão/mês correspondente e ativar notificações push locais caso a permissão ainda esteja em `default`.

### 2.5 Segurança Local (PIN e Biometria)

- **PIN (4 a 6 dígitos)**: ativação, alteração e desativação via modal dedicado em Configurações.
- **Tela de bloqueio (`PinLockOverlay`)**: exibe exatamente a quantidade de bolinhas correspondente ao tamanho real do PIN cadastrado pelo usuário (4, 5 ou 6 dígitos). Para PINs legados sem tamanho registrado, atualiza automaticamente o `pinLength` no primeiro desbloqueio.
- **Biometria opcional**: utiliza autenticador de plataforma do dispositivo (WebAuthn). Só pode ser ativada após configurar um PIN, mantendo o PIN como método de contingência.
- **Bloqueio automático**: ao minimizar ou trocar de aba (`visibilitychange` → `hidden`), o app bloqueia novamente se houver PIN ativo.
- **Recuperação**: na tela de bloqueio existe opção de restaurar a base de exemplo (caso o usuário esqueça o PIN).

### 2.6 Gerenciamento de Dados (Limpar e Restaurar)

| Ação | O que zera / remove | O que preserva |
| :--- | :--- | :--- |
| **Limpar lançamentos** | Todas as transações, `initialBalance` das contas, `previousBalance` e `paidInvoiceMonths` dos cartões, `currentAmount` das metas, `readAlertKeys` e digest diário de push. | Perfil, contas, cartões, categorias, orçamentos, estrutura de metas, tema, PIN e biometria. |
| **Restaurar base de exemplo** | Remove a chave do `localStorage` e o digest diário de push, recarregando `createInitialState()` com datas relativas ao mês atual. | Nada do estado anterior (também desativa o bloqueio ativo na sessão). |

### 2.7 Regras de Negócio

1. **Cálculo de saldo mensal**: `soma(initialBalance das contas com includeInDashboard) + entradas - saídas`. Lançamentos com `isInvoicePayment = true` são ignorados nos totais de entradas/saídas do painel e extrato para evitar dupla contagem com as compras do cartão.
2. **Cálculo de saldo por conta**: `initialBalance` da conta + receitas/transferências recebidas − despesas/transferências enviadas no período selecionado.
3. **Cálculo de fatura do cartão**:
   - Mês específico: soma das compras do cartão com `paidInvoiceMonth === selectedMonth` ou data no mês selecionado (+ `previousBalance` apenas quando for o mês atual real). Se o mês estiver em `paidInvoiceMonths`, o total exibido é `0` e o status é `Paga`.
   - Modo `Todos`: soma todas as compras cujo mês da fatura ainda não está pago (+ `previousBalance` se o mês atual não estiver pago).
4. **Pagamento de fatura**: registra uma despesa de pagamento com `isInvoicePayment: true`, `paidCardId`, **`paidInvoiceMonth` explícito**, data real (ou dia equivalente limitado ao fim do mês da competência) e hora real local (`HH:mm`).
5. **Exclusão de pagamento de fatura**: remove o mês `target.paidInvoiceMonth ?? target.date.slice(0, 7)` de `paidInvoiceMonths` do cartão, reabrindo exatamente a fatura correta.
6. **Exclusão de conta**: redireciona cartões e metas vinculados para a primeira conta restante (nunca permite excluir a última conta).
7. **Exclusão de categoria**: remove orçamentos associados e move lançamentos dessa categoria para `outros`.
8. **Registro em outro mês**: ao criar ou editar um lançamento com data de outro mês (quando o filtro não está em `Todos`), o seletor muda automaticamente para o mês do lançamento.

---

## 3. Documentação Técnica

### 3.1 Stack e Requisitos

- **React 19** + **TypeScript** (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`)
- **Vite 8** (`base: './'`)
- **Tailwind CSS v4** (`@tailwindcss/vite`, tema customizado via `@theme` e variáveis CSS)
- **lucide-react** (ícones vetoriais)
- **vite-plugin-pwa** (Workbox + Web App Manifest)

Não há backend nem variáveis de ambiente obrigatórias para rodar ou publicar o aplicativo.

### 3.2 Arquitetura da Aplicação

```text
┌──────────────────────────────────────────────────────────────────────┐
│ src/main.tsx                                                         │
│  ├── registerSW({ immediate: true })  (Service Worker PWA)           │
│  └── <ErrorBoundary>                  (Recuperação de falhas)        │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ src/App.tsx                                                          │
│  ├── PinLockOverlay (quando bloqueado por PIN / WebAuthn)            │
│  ├── useAppNavigation          → rota, histórico e item em edição    │
│  ├── useDueAlertsController    → alertas, leitura e push diário      │
│  └── useBolsoStore             → estado unificado + localStorage     │
│        ├── createInitialState()  (src/data/seed.ts)                  │
│        ├── loadInitialState()    (validação estrutural)              │
│        ├── saveStateToStorage() / removeStoredState()                │
│        └── clearDailyDigest()    (limpeza de assinatura de push)     │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ AppShell + Telas (src/screens/*) + Modais (src/components/*)         │
│  Dashboard · Statement · Budgets · Cards · Settings · Add*           │
│  useSecurityAndPushPreferences → biometria & permissão de push       │
└───────────────────────────────┬──────────────────────────────────────┘
                                │
                                ▼
┌──────────────────────────────────────────────────────────────────────┐
│ Utilitários (src/utils/*)                                            │
│  format.ts (puro) · exportCsv.ts · finance.ts · dueAlerts.ts         │
│  notifications.ts · crypto.ts · pin.ts · biometric.ts · storage.ts   │
└──────────────────────────────────────────────────────────────────────┘
```

### 3.3 Estrutura de Pastas

```text
├── .github/workflows/
│   └── deploy-pages.yml          # Pipeline CI/CD para GitHub Pages
├── design/                       # Protótipos e referências visuais (não usados no bundle)
├── docs/
│   └── DOCUMENTACAO.md           # Esta documentação
├── public/                       # Ícones PWA e favicon
├── src/
│   ├── components/
│   │   ├── AppShell.tsx
│   │   ├── ConfirmDialogModal.tsx
│   │   ├── CurrencyValueModal.tsx
│   │   ├── DueAlertsModal.tsx
│   │   ├── EntityManagerModals.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── FormPrimitives.tsx
│   │   ├── Icons.tsx
│   │   ├── Modal.tsx
│   │   ├── MonthAndPrivacyControls.tsx
│   │   ├── PeriodToggle.tsx
│   │   ├── PinLockOverlay.tsx
│   │   ├── PinModals.tsx
│   │   ├── ProfileAndPreferencesModals.tsx
│   │   ├── ProgressBar.tsx
│   │   ├── PWAInstallControl.tsx
│   │   ├── ScreenHeader.tsx
│   │   ├── StatementFilterModal.tsx
│   │   ├── TransactionRow.tsx
│   │   └── TransactionScheduleAndSource.tsx
│   ├── data/
│   │   └── seed.ts               # createInitialState(ref) com datas relativas
│   ├── hooks/
│   │   ├── useAppNavigation.ts
│   │   ├── useBolsoStore.ts
│   │   ├── useDueAlertsController.ts
│   │   ├── useOnlineStatus.ts
│   │   ├── usePWAInstall.ts
│   │   └── useSecurityAndPushPreferences.ts
│   ├── screens/
│   │   ├── AddAccountScreen.tsx
│   │   ├── AddCardScreen.tsx
│   │   ├── AddCategoryScreen.tsx
│   │   ├── AddPlanScreen.tsx
│   │   ├── AddTransactionScreen.tsx
│   │   ├── BudgetsScreen.tsx
│   │   ├── CardsScreen.tsx
│   │   ├── DashboardScreen.tsx
│   │   ├── SettingsScreen.tsx
│   │   └── StatementScreen.tsx
│   ├── types/
│   │   └── bolso.ts              # Contratos TypeScript do domínio
│   ├── utils/
│   │   ├── biometric.ts          # WebAuthn plataforma
│   │   ├── crypto.ts             # timingSafeEqual compartilhado
│   │   ├── dueAlerts.ts          # Cálculo e resumo de vencimentos
│   │   ├── exportCsv.ts          # Download CSV isolado do DOM
│   │   ├── finance.ts            # Saldos, faturas e filtros de extrato
│   │   ├── format.ts             # Datas, moeda, máscaras e tokens de cor
│   │   ├── notifications.ts      # Notification API + digest diário
│   │   ├── pin.ts                # PBKDF2-SHA256 e validação de PIN
│   │   └── storage.ts            # Persistência e validação do localStorage
│   ├── App.tsx
│   ├── index.css                 # Tailwind v4 + tokens claro/escuro
│   └── main.tsx                  # Bootstrap PWA + ErrorBoundary
├── index.html
├── metadata.json
├── package.json
├── README.md
├── SKILL.md                      # Padrões e checklist reutilizáveis
├── tsconfig.json
└── vite.config.ts
```

### 3.4 Modelo de Dados (`AppState`)

Definido em `src/types/bolso.ts`:

```ts
interface AppState {
  user: UserProfile;
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
}
```

#### `UserProfile`

| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `name`, `email`, `initials` | `string` | Identificação local do perfil e saudação |
| `closingDay` | `number` | Dia de fechamento mensal (1–31) |
| `hideBalancesOnOpen` | `boolean` | Inicia o app ocultando valores |
| `dueReminders` | `boolean` | Liga/desliga alertas de vencimento |
| `reminderDaysBefore` | `number` | Antecedência dos alertas (1, 2, 3, 5 ou 7 dias) |
| `pushNotificationsEnabled` | `boolean` | Preferência de push local |
| `readAlertKeys` | `string[]` | Chaves de alertas já marcados como lidos (máx. 200) |
| `pinLockEnabled` | `boolean` | Ativa o bloqueio por PIN |
| `pinHash`, `pinSalt` | `string?` | Hash PBKDF2-SHA256 e salt aleatório em hexadecimal |
| `pinLength` | `number?` | Quantidade real de dígitos do PIN (4–6) |
| `biometricEnabled` | `boolean` | Ativa desbloqueio via WebAuthn |
| `biometricCredentialId` | `string?` | ID Base64URL da credencial registrada |
| `darkMode` | `boolean` | Tema escuro ativo |
| `monthlyGlobalLimit` | `number` | Teto global mensal de despesas |

#### `Account`

| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `string` | Identificador único |
| `name`, `institution` | `string` | Nome e instituição preenchida pelo usuário |
| `type` | `'Conta corrente' \| 'Poupança' \| 'Carteira'` | Tipo da conta |
| `initialBalance` | `number` | Saldo inicial |
| `includeInDashboard` | `boolean` | Se entra na composição do saldo do painel |

#### `CreditCard`

| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id`, `name`, `brand`, `last4` | `string` | Identificação e bandeira em texto livre |
| `limit`, `previousBalance` | `number` | Limite total e saldo anterior do mês atual |
| `closingDay`, `dueDay` | `number` | Dias numéricos de fechamento e vencimento |
| `closingLabel`, `dueLabel` | `string` | Rótulos formatados para exibição |
| `debitAccountId` | `string` | Conta padrão para débito da fatura |
| `paidInvoiceMonths` | `string[]` | Competências pagas (`YYYY-MM`) |
| `colorVariant` | `'primary' \| 'dark' \| 'secondary' \| 'tertiary'` | Variante visual |

#### `Transaction`

| Campo | Tipo | Descrição |
| :--- | :--- | :--- |
| `id` | `string` | Identificador único |
| `type` | `'despesa' \| 'receita' \| 'transferencia'` | Natureza da movimentação |
| `amount` | `number` | Valor em reais |
| `description`, `paymentMethodLabel` | `string` | Descrição e meio de pagamento |
| `categoryId` | `string` | Categoria vinculada |
| `date` | `string` | Data no formato `YYYY-MM-DD` |
| `time` | `string` | Hora local no formato `HH:MM` |
| `accountId`, `accountKind` | `string`, `'account' \| 'card'` | Conta ou cartão de origem |
| `destinationAccountId` | `string?` | Conta de destino (em transferências) |
| `recurring` | `boolean` | Indica lançamento fixo mensal |
| `installmentLabel` | `string?` | Ex.: `Parcela 2 de 4` |
| `iconOverride` | `CategoryIconKey?` | Ícone opcional específico do lançamento |
| `isInvoicePayment` | `boolean?` | Identifica pagamento de fatura de cartão |
| `paidCardId`, `paidInvoiceMonth` | `string?` | Cartão e competência (`YYYY-MM`) quitados |
| `dueDate`, `isPaid` | `string?`, `boolean?` | Controle de contas agendadas/a pagar |

#### `Category`, `Budget` e `Goal`

- **`Category`**: `id`, `name`, `type` (`'despesa' | 'receita'`), `icon`, `colorToken`, `showInCharts`, `isDefault?`.
- **`Budget`**: `id`, `categoryId`, `monthlyLimit`, `repeatMonthly`, `alertAt80`.
- **`Goal`**: `id`, `name`, `targetAmount`, `currentAmount`, `deadlineLabel`, `monthlyContribution`, `accountId`, `icon`.

### 3.5 Persistência e Validação (`localStorage`)

Chaves utilizadas no navegador:

| Chave | Módulo | Conteúdo |
| :--- | :--- | :--- |
| `bolso_app_state_v1` | `src/utils/storage.ts` | Snapshot JSON completo de `AppState` |
| `bolso_last_push_digest_v1` | `src/utils/notifications.ts` | Assinatura diária (`YYYY-MM-DD::chaves`) para deduplicação de push |

Na leitura de `bolso_app_state_v1`:
- Campos inválidos ou não finitos são descartados/corrigidos com valores padrão seguros de `createInitialState()`.
- Arrays de entidades passam por `filterValidEntities` com validadores específicos (`isValidAccount`, `isValidCard`, `isValidCategory`, `isValidTransaction`, `isValidBudget`, `isValidGoal`).
- `pinLockEnabled` só permanece `true` quando existem `pinHash` e `pinSalt` válidos; `biometricEnabled` exige adicionalmente um `biometricCredentialId` válido em Base64URL.
- Se a escrita falhar (cota excedida ou armazenamento bloqueado), o usuário recebe aviso via toast.

### 3.6 Datas Dinâmicas e Base de Exemplo

- `src/utils/format.ts` fornece a fonte única para calendário local:
  - `getTodayIsoDate`, `getYesterdayIsoDate`, `getCurrentMonthKey`, `getCurrentTimeHHMM`;
  - `getDaysInMonth`, `buildDateInMonth` (clampa o dia ao máximo válido do mês, evitando datas como `2027-02-31`);
  - `getAvailableMonths(transactions)` gera os 3 meses mais recentes a partir do relógio do dispositivo **mais** qualquer competência `YYYY-MM` presente em `transactions`;
  - `daysDiffFromToday` unifica o cálculo de diferença de dias (reaproveitado por `dueAlerts.ts` em `daysUntilDate`).
- `src/data/seed.ts` exporta `createInitialState(ref = new Date())`, criando todos os lançamentos de demonstração no mês atual, M-1 e M-2, além de parcela de cartão com `paidInvoiceMonth` dinâmico e prazos futuros das metas.

### 3.7 Segurança: PIN (PBKDF2) e Biometria (WebAuthn)

- **Derivação do PIN** (`src/utils/pin.ts`):
  - Algoritmo: `PBKDF2` com `SHA-256`, `100_000` iterações, salt aleatório de `16 bytes` e saída de `256 bits`.
  - Verificação: comparação em tempo constante via `timingSafeEqual` (`src/utils/crypto.ts`).
- **Biometria** (`src/utils/biometric.ts`):
  - Usa `PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()` para checar disponibilidade.
  - Credencial salva localmente (`biometricCredentialId`); em caso de cancelamento ou indisponibilidade, exibe erro inline acessível e mantém o PIN disponível.
- **Limitação esperada**: por ser uma aplicação 100% local no navegador, a proteção por PIN/biometria atua como barreira de privacidade no dispositivo (não substitui criptografia de disco nem sincronização segura em nuvem).

### 3.8 Notificações Push Locais e Deduplicação

- `src/utils/notifications.ts` verifica contexto seguro (`window.isSecureContext`) e suporte à API `Notification`.
- Envio preferencial via `ServiceWorkerRegistration.showNotification` (timeout de 1,5s para `serviceWorker.ready`) com fallback para `new Notification(...)`.
- O hook `useDueAlertsController` calcula uma assinatura diária com a data local e as chaves ordenadas dos alertas não lidos, evitando spam de notificações ao recarregar o app no mesmo dia.

### 3.9 Exportação CSV e Resiliência (Error Boundary)

- **CSV (`src/utils/exportCsv.ts`)**: gera arquivo `bolso-extrato.csv` com BOM UTF-8 (`\uFEFF`) para abertura correta de acentos no Excel/Planilhas, colunas `Data`, `Hora`, `Tipo`, `Descrição`, `Categoria`, `Meio`, `Valor (BRL)` e escape de aspas. Isolado de `format.ts` para manter os formatadores puros.
- **Error Boundary (`src/components/ErrorBoundary.tsx`)**: envolve `<App />` em `src/main.tsx` e captura exceções inesperadas de renderização, exibindo tela de recuperação com **Recarregar aplicativo** e **Restaurar base de exemplo**.

### 3.10 PWA e Funcionamento Offline

Configurado em `vite.config.ts` via `vite-plugin-pwa`:

- `base: './'`, `start_url: './'`, `scope: './'` (compatível com subdiretórios como GitHub Pages).
- `registerType: 'autoUpdate'` com `cleanupOutdatedCaches: true`.
- Cache de execução `CacheFirst` para fontes do Google Fonts.
- Ícones `192x192`, `512x512` (`any`), `512x512` (`maskable`), `apple-touch-icon.png` e `favicon.svg` em `public/`.
- `OfflineIndicator` e `PWAInstallControl` (`useOnlineStatus` + `usePWAInstall`) informam modo offline e facilitam a instalação no dispositivo.

### 3.11 Sistema de Design e Tokens de Tema

Definido em `src/index.css` com Tailwind CSS v4 (`@custom-variant dark (&:where(.dark, .dark *));`):

- **Tipografia**: `Space Grotesk` (display/títulos), `Instrument Sans` (interface/corpo) e `Space Mono` (dígitos/cartões).
- **Tokens semânticos principais**:

| Token | Modo Claro | Modo Escuro | Uso principal |
| :--- | :--- | :--- | :--- |
| `--bolso-primary` | `#005230` | `#86D8A5` | Ações principais, receitas, foco e progresso saudável |
| `--bolso-secondary` | `#974800` | `#FFB689` | Despesas, alertas de atenção (80%) |
| `--bolso-tertiary` | `#782E35` | `#FFB3B5` | Destaque de categoria / variação visual |
| `--bolso-error` | `#BA1A1A` | `#FFB4AB` | Erros, exclusões e atrasos/estouro de limite |
| `--bolso-surface` | `#F8FAF7` | `#111413` | Fundo geral da aplicação |
| `--bolso-surface-container-lowest` | `#FFFFFF` | `#161A18` | Cards e modais |
| `--bolso-on-surface` | `#191C1B` | `#E6E8E5` | Texto principal |
| `--bolso-inverse-surface` | `#2E312F` | `#E1E3E0` | Toast e backdrop translúcido de modais |

---

## 4. Desenvolvimento, Build e Publicação

### Comandos disponíveis (`package.json`)

```bash
# Instalar dependências
npm install

# Ambiente de desenvolvimento (porta 3000)
npm run dev

# Checagem estrita de tipos TypeScript
npm run lint

# Build de produção em dist/
npm run build

# Pré-visualizar build de produção
npm run preview

# Limpar saída de build
npm run clean
```

### Publicação no GitHub Pages

O repositório já possui o workflow `.github/workflows/deploy-pages.yml`:

1. Envie o código para a branch `main` no GitHub.
2. No repositório, acesse **Settings → Pages**.
3. Em **Build and deployment → Source**, selecione **GitHub Actions**.
4. O workflow executa a validação de tipos, gera `dist/` com caminhos relativos (`base: './'`) e publica automaticamente.

### Padrões de Qualidade Mantidos

- TypeScript estrito (`strict`, `noUnusedLocals`, `noUnusedParameters`).
- Zero uso de `any`, `console.*`, `window.alert`/`confirm`/`open`, `@ts-ignore` ou estilos inline (`style={{}}`).
- Zero referências a marcas reais ou datas fixas no código-fonte.
- Verificação final sempre combinando `npm run lint` e `npm run build`.

---

## 5. Referências Complementares

- [`README.md`](../README.md) — guia rápido de uso e publicação.
- [`SKILL.md`](../SKILL.md) — padrões de engenharia, decisões de refatoração e checklist reutilizável para novos projetos.
