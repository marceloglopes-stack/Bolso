export type ScreenId =
  | 'dashboard'
  | 'statement'
  | 'budgets'
  | 'cards'
  | 'settings'
  | 'add-transaction'
  | 'add-card'
  | 'add-category'
  | 'add-account'
  | 'add-plan';

export type TransactionType = 'despesa' | 'receita' | 'transferencia';

export type CategoryIconKey =
  | 'home'
  | 'restaurant'
  | 'directions_car'
  | 'fitness_center'
  | 'movie'
  | 'payments'
  | 'pets'
  | 'school'
  | 'flight'
  | 'local_cafe'
  | 'favorite'
  | 'work'
  | 'redeem'
  | 'shopping_bag'
  | 'shopping_basket'
  | 'bakery_dining'
  | 'lunch_dining'
  | 'bolt'
  | 'local_pharmacy'
  | 'category';

export type ColorToken =
  | 'primary'
  | 'primary-container'
  | 'secondary'
  | 'secondary-container'
  | 'tertiary'
  | 'inverse';

export interface Category {
  id: string;
  name: string;
  type: 'despesa' | 'receita';
  icon: CategoryIconKey;
  colorToken: ColorToken;
  showInCharts: boolean;
  isDefault?: boolean;
}

export type AccountType = 'Conta corrente' | 'Poupança' | 'Carteira';

export interface Account {
  id: string;
  name: string;
  institution: string;
  type: AccountType;
  initialBalance: number;
  includeInDashboard: boolean;
}

export type CardBrand = string;

export interface CreditCard {
  id: string;
  name: string;
  brand: CardBrand;
  last4: string;
  limit: number;
  closingDay: number;
  dueDay: number;
  debitAccountId: string;
  closingLabel: string;
  dueLabel: string;
  previousBalance: number;
  paidInvoiceMonths: string[];
  colorVariant: 'primary' | 'dark' | 'secondary' | 'tertiary';
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  categoryId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  accountId: string; // account.id or card.id
  accountKind: 'account' | 'card';
  destinationAccountId?: string;
  paymentMethodLabel: string;
  recurring: boolean;
  installmentLabel?: string;
  iconOverride?: CategoryIconKey;
  isInvoicePayment?: boolean;
  paidCardId?: string;
  paidInvoiceMonth?: string;
  dueDate?: string; // YYYY-MM-DD
  isPaid?: boolean;
}

export interface Budget {
  id: string;
  categoryId: string;
  monthlyLimit: number;
  repeatMonthly: boolean;
  alertAt80: boolean;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadlineLabel: string;
  monthlyContribution: number;
  accountId: string;
  icon: CategoryIconKey;
}

export interface UserProfile {
  name: string;
  email: string;
  initials: string;
  closingDay: number;
  hideBalancesOnOpen: boolean;
  dueReminders: boolean;
  reminderDaysBefore: number;
  pushNotificationsEnabled: boolean;
  readAlertKeys: string[];
  pinLockEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
  pinLength?: number;
  biometricEnabled: boolean;
  biometricCredentialId?: string;
  darkMode: boolean;
  monthlyGlobalLimit: number;
}

export interface AppState {
  user: UserProfile;
  accounts: Account[];
  cards: CreditCard[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  goals: Goal[];
}

export interface MonthOption {
  key: string; // YYYY-MM
  label: string;
  shortLabel: string;
  daysLeft: number;
}
