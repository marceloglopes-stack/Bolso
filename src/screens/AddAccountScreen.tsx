import { FormEvent, useState } from 'react';
import { Landmark, PiggyBank, Wallet } from 'lucide-react';
import {
  CurrencyHeroInput,
  FIELD_INPUT_CLASS,
  FormFooter,
} from '../components/FormPrimitives';
import { Switch } from '../components/Modal';
import type { Account, AccountType } from '../types/bolso';
import { parseBRLInput } from '../utils/format';

interface AddAccountScreenProps {
  onSave: (acc: Omit<Account, 'id'>) => void;
}

export function AddAccountScreen({ onSave }: AddAccountScreenProps) {
  const [balanceRaw, setBalanceRaw] = useState('1.250,00');
  const [type, setType] = useState<AccountType>('Conta corrente');
  const [name, setName] = useState('Conta Nubank');
  const [institution, setInstitution] = useState('Nubank');
  const [includeInDashboard, setIncludeInDashboard] = useState(true);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim() || 'Nova conta',
      institution,
      type,
      initialBalance: parseBRLInput(balanceRaw),
      includeInDashboard,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="px-5 lg:px-8 pb-32 flex flex-col gap-6">
      <CurrencyHeroInput
        id="account-balance"
        sectionLabel="Saldo inicial da conta"
        label="Saldo inicial"
        badgeText={type}
        value={balanceRaw}
        onChange={setBalanceRaw}
        inputAriaLabel="Saldo inicial em reais"
      />

      {/* Details Card */}
      <section
        aria-label="Detalhes da conta"
        className="bg-surface-container-lowest rounded-[20px] p-5 lg:p-6 shadow-bolso flex flex-col gap-5"
      >
        <div className="flex flex-col gap-2.5">
          <span className="text-xs font-semibold text-on-surface">Tipo de conta</span>
          <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="Selecionar tipo de conta">
            {(
              [
                { id: 'Conta corrente', label: 'Corrente', icon: Landmark },
                { id: 'Poupança', label: 'Poupança', icon: PiggyBank },
                { id: 'Carteira', label: 'Carteira', icon: Wallet },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = type === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setType(item.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 px-2 py-3 rounded-2xl text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-surface-variant text-primary ring-2 ring-primary'
                      : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="account-name" className="text-xs font-semibold text-on-surface">
            Nome da conta
          </label>
          <input
            id="account-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex.: Conta Principal, Reserva, Carteira..."
            className={FIELD_INPUT_CLASS}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="account-bank" className="text-xs font-semibold text-on-surface">
            Instituição
          </label>
          <select
            id="account-bank"
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            className={FIELD_INPUT_CLASS}
          >
            <option value="Nubank">Nubank</option>
            <option value="Itaú">Itaú</option>
            <option value="Banco Inter">Banco Inter</option>
            <option value="Banco do Brasil">Banco do Brasil</option>
            <option value="Dinheiro em espécie">Dinheiro em espécie / Outra</option>
          </select>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-on-surface">
              Incluir no saldo do painel
            </span>
            <span className="text-xs text-on-surface-variant">
              Somar este valor ao saldo disponível na tela inicial
            </span>
          </div>
          <Switch
            checked={includeInDashboard}
            onChange={setIncludeInDashboard}
            label="Incluir no saldo do painel"
          />
        </div>
      </section>

      <FormFooter label="Salvar conta" />
    </form>
  );
}
