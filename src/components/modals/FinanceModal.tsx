import { ModalFrame } from './ModalFrame';
import { TAX_POLICY_BY_ID, TERRITORY_BY_ID } from '@/core/dataRegistry';
import { calculateFactionEconomy, getTerritoryEconomy } from '@/economy/economySystem';
import type { TaxLevel } from '@/core/types';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

const TAX_LEVELS: TaxLevel[] = ['baixa', 'normal', 'alta', 'extorsiva'];

export function FinanceModal() {
  const campaign = useGameStore((s) => s.campaign);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const changeTaxLevel = useGameStore((s) => s.changeTaxLevel);

  if (!campaign) return null;
  const eco = calculateFactionEconomy(campaign, 'rome');
  const romeTerritories = Object.values(campaign.territories).filter((t) => t.ownerId === 'rome');

  return (
    <ModalFrame
      testId="modal-finance"
      title={ptBR.finance.title}
      subtitle={ptBR.finance.subtitle}
      onClose={() => setActiveModal('none')}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="surface-parchment p-4 rounded-sm flex flex-col gap-2">
          <LedgerRow label={ptBR.finance.taxIncome} value={`+${eco.taxIncome}`} positive />
          <LedgerRow label={ptBR.finance.tradeIncome} value={`+${eco.tradeIncome}`} positive />
          <LedgerRow label={ptBR.finance.tributeNet} value={`${eco.tributeIncome - eco.tributeExpense >= 0 ? '+' : ''}${eco.tributeIncome - eco.tributeExpense}`} positive={eco.tributeIncome >= eco.tributeExpense} />
          <div className="roman-divider my-1" />
          <LedgerRow label={ptBR.finance.militaryExpense} value={`-${eco.militaryExpense}`} />
          <LedgerRow label={ptBR.finance.adminExpense} value={`-${eco.adminExpense}`} />
          <LedgerRow label={ptBR.finance.infraExpense} value={`-${eco.infraExpense}`} />
          <LedgerRow label={ptBR.finance.occupationExpense} value={`-${eco.occupationExpense}`} />
        </div>

        <div className="bg-warroom-900 text-ivory-100 border-2 border-gold-500/70 p-5 rounded-sm flex flex-col justify-center gap-3">
          <div className="font-display text-xs uppercase tracking-widest text-gold-400">
            {ptBR.hud.treasury}
          </div>
          <div className="font-serif text-4xl font-bold text-ivory-100">
            {campaign.factions.rome.treasury.toLocaleString('pt-BR')} {ptBR.hud.denarii}
          </div>
          <div className="roman-divider" />
          <div className="flex items-baseline justify-between">
            <span className="font-display text-sm uppercase text-marble-300">
              {ptBR.finance.netBalance}
            </span>
            <span
              className={`font-serif text-2xl font-bold ${
                eco.netBalance >= 0 ? 'text-olive-400' : 'text-imperial-500'
              }`}
            >
              {eco.netBalance >= 0 ? '+' : ''}
              {eco.netBalance} {ptBR.hud.denariiShort}
            </span>
          </div>
          <div className="text-xs text-marble-300">
            Alimentos: +{eco.foodProduction} prod. / -{eco.foodConsumption} cons. (Saldo {eco.foodBalance >= 0 ? '+' : ''}{eco.foodBalance})
          </div>
        </div>
      </div>

      <h3 className="font-display text-sm uppercase font-bold text-bronze-900 mb-3">
        {ptBR.finance.provincesTable}
      </h3>
      <div className="overflow-x-auto surface-parchment rounded-sm">
        <table className="w-full text-sm text-left">
          <thead className="border-b border-bronze-600/60 font-display text-[11px] uppercase text-bronze-800">
            <tr>
              <th className="py-2.5 px-3">Província</th>
              <th className="py-2.5 px-3">Tributos</th>
              <th className="py-2.5 px-3">Comércio</th>
              <th className="py-2.5 px-3">Manut.</th>
              <th className="py-2.5 px-3">Felicidade</th>
              <th className="py-2.5 px-3">Revolta</th>
              <th className="py-2.5 px-3">Política</th>
            </tr>
          </thead>
          <tbody>
            {romeTerritories.map((t) => {
              const tEco = getTerritoryEconomy(campaign, t);
              return (
                <tr key={t.id} className="border-b border-bronze-400/40 last:border-none">
                  <td className="py-2.5 px-3 font-display font-bold text-warroom-950">
                    {TERRITORY_BY_ID[t.id]?.name ?? t.id}
                  </td>
                  <td className="py-2.5 px-3 text-olive-700 font-semibold">+{tEco.taxIncome}</td>
                  <td className="py-2.5 px-3 text-olive-700 font-semibold">+{tEco.tradeIncome}</td>
                  <td className="py-2.5 px-3 text-imperial-800">-{tEco.buildingUpkeep + tEco.occupationCost}</td>
                  <td className="py-2.5 px-3">{t.happiness}%</td>
                  <td className={`py-2.5 px-3 font-semibold ${t.revoltRisk >= 60 ? 'text-imperial-800' : ''}`}>
                    {t.revoltRisk}%
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex gap-1">
                      {TAX_LEVELS.map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => changeTaxLevel(t.id, lvl)}
                          className={`px-2 py-1 text-[10px] font-display font-bold rounded-sm border ${
                            t.taxLevel === lvl
                              ? 'bg-imperial-800 text-gold-300 border-gold-400'
                              : 'bg-ivory-100 text-bronze-900 border-bronze-400'
                          }`}
                        >
                          {TAX_POLICY_BY_ID[lvl].label}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </ModalFrame>
  );
}

function LedgerRow({ label, value, positive = false }: { label: string; value: string; positive?: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-warroom-900">{label}</span>
      <span className={`font-bold ${positive ? 'text-olive-700' : 'text-imperial-800'}`}>
        {value} den.
      </span>
    </div>
  );
}
