import { ModalFrame } from './ModalFrame';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function TurnReportModal() {
  const campaign = useGameStore((s) => s.campaign);
  const setActiveModal = useGameStore((s) => s.setActiveModal);

  const report = campaign?.lastTurnReport;
  if (!campaign || !report) return null;

  return (
    <ModalFrame
      testId="modal-turn-report"
      title={`${ptBR.turnReport.title} — Turno ${report.turn}`}
      subtitle={`${ptBR.seasons[report.season]} de ${report.yearBC} ${ptBR.app.yearSuffix}`}
      onClose={() => setActiveModal('none')}
      maxWidthClass="max-w-3xl"
      footer={
        <div className="flex justify-end">
          <button
            type="button"
            data-testid="btn-close-turn-report-cta"
            onClick={() => setActiveModal('none')}
            className="btn-imperial px-6 py-2.5 text-sm font-bold uppercase rounded-sm"
          >
            {ptBR.turnReport.close}
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div className="surface-parchment p-4 rounded-sm">
          <h3 className="font-display text-xs uppercase font-bold text-imperial-800 mb-2">
            {ptBR.turnReport.economySection}
          </h3>
          <p className="text-sm text-warroom-950">
            Tributos: <strong className="text-olive-700">+{report.economy.taxIncome}</strong> • Comércio:{' '}
            <strong className="text-olive-700">+{report.economy.tradeIncome}</strong>
          </p>
          <p className="text-sm text-warroom-950 mt-1">
            Exército: <strong className="text-imperial-800">-{report.economy.militaryExpense}</strong> • Admin.:{' '}
            <strong className="text-imperial-800">-{report.economy.adminExpense + report.economy.infraExpense}</strong>
          </p>
          <div className="roman-divider my-2" />
          <p className="font-display text-base font-bold text-warroom-950">
            Saldo: {report.economy.netBalance >= 0 ? '+' : ''}
            {report.economy.netBalance} denários
          </p>
        </div>

        <div className="surface-parchment p-4 rounded-sm">
          <h3 className="font-display text-xs uppercase font-bold text-imperial-800 mb-2">
            {ptBR.turnReport.growthSection}
          </h3>
          <p className="text-sm text-warroom-950">
            Balanço alimentar:{' '}
            <strong className={report.economy.foodBalance >= 0 ? 'text-olive-700' : 'text-imperial-800'}>
              {report.economy.foodBalance >= 0 ? '+' : ''}
              {report.economy.foodBalance}
            </strong>
          </p>
          <p className="text-sm text-warroom-950 mt-1">
            Variação populacional:{' '}
            <strong>
              {report.populationDelta >= 0 ? '+' : ''}
              {report.populationDelta.toLocaleString('pt-BR')} habitantes
            </strong>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <ReportList
          title={ptBR.turnReport.completedBuildings}
          items={report.completedBuildings.map((b) => `${b.buildingName} em ${b.territoryName}`)}
        />
        <ReportList
          title={ptBR.turnReport.completedRecruits}
          items={report.completedRecruits.map((r) => `${r.unitName} em ${r.territoryName}`)}
        />
        <ReportList
          title={ptBR.turnReport.enemyActions}
          items={report.enemyActions}
        />
        <ReportList
          title={ptBR.turnReport.eventsAndDiplomacy}
          items={[...report.missionsCompleted, ...report.eventsAndDiplomacy, ...report.revolts]}
        />
      </div>
    </ModalFrame>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="surface-parchment p-3.5 rounded-sm">
      <h4 className="font-display text-xs uppercase font-bold text-bronze-900 mb-1.5">
        {title}
      </h4>
      {items.length === 0 ? (
        <p className="text-xs italic text-bronze-700">{ptBR.turnReport.none}</p>
      ) : (
        <ul className="text-xs text-warroom-950 list-disc pl-4 space-y-1">
          {items.map((item, i) => (
            <li key={`${i}_${item.slice(0, 12)}`}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
