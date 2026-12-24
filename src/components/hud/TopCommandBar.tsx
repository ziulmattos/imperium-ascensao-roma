import {
  AquilaIcon,
  CompassIcon,
  DenariusIcon,
  LaurelIcon,
  SaveIcon,
  ScrollIcon,
  ScutumIcon,
  SeasonIcon,
  SenateIcon,
  SettingsIcon,
  WheatIcon,
} from '@/components/icons/RomanIcons';
import { BALANCE, RANKS } from '@/core/dataRegistry';
import { calculateFactionEconomy } from '@/economy/economySystem';
import { countRomeTerritories } from '@/engine/victoryEngine';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

export function TopCommandBar() {
  const campaign = useGameStore((s) => s.campaign);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const setScreen = useGameStore((s) => s.setScreen);
  const endTurn = useGameStore((s) => s.endTurn);
  const issueCameraCommand = useGameStore((s) => s.issueCameraCommand);

  if (!campaign) return null;

  const eco = calculateFactionEconomy(campaign, 'rome');
  const romeCount = countRomeTerritories(campaign);
  const rank = RANKS.find((r) => r.id === campaign.politics.rankId) ?? RANKS[0];

  return (
    <header
      data-testid="top-command-bar"
      className="fixed top-0 left-0 right-0 z-30 h-16 px-4 flex items-center justify-between gap-3 surface-warroom border-b-2 border-bronze-600"
    >
      {/* Identidade e Data */}
      <div className="flex items-center gap-2 min-w-0 shrink-0">
        <button
          type="button"
          data-testid="btn-open-menu"
          onClick={() => setScreen('menu')}
          className="w-9 h-9 wax-seal rounded-full flex items-center justify-center text-gold-300 hover:brightness-110 transition shrink-0"
          title={ptBR.nav.mainMenu}
        >
          <AquilaIcon size={20} />
        </button>
        <div className="leading-tight">
          <div className="flex items-center gap-1 font-display text-xs xl:text-sm font-bold text-gold-300 whitespace-nowrap">
            <SeasonIcon season={campaign.season} size={14} />
            <span>
              {ptBR.seasons[campaign.season]} • {campaign.yearBC} {ptBR.app.yearSuffix}
            </span>
          </div>
          <div className="text-[11px] text-marble-300 whitespace-nowrap">
            {ptBR.hud.turn} {campaign.turn} • {rank.label}
          </div>
        </div>
      </div>

      {/* Recursos e Progresso de Vitória */}
      <div className="flex items-center gap-1.5 xl:gap-2.5 shrink-0">
        <ResourceBadge
          testId="hud-treasury"
          icon={<DenariusIcon size={15} className="text-gold-400" />}
          label={ptBR.hud.treasury}
          value={`${campaign.factions.rome.treasury}`}
          delta={`${eco.netBalance >= 0 ? '+' : ''}${eco.netBalance}`}
          positive={eco.netBalance >= 0}
        />
        <ResourceBadge
          testId="hud-food"
          icon={<WheatIcon size={15} className="text-olive-400" />}
          label={ptBR.hud.food}
          value={`${campaign.factions.rome.food}`}
          delta={`${eco.foodBalance >= 0 ? '+' : ''}${eco.foodBalance}`}
          positive={eco.foodBalance >= 0}
        />
        <ResourceBadge
          testId="hud-prestige"
          icon={<LaurelIcon size={15} className="text-gold-300" />}
          label={ptBR.hud.prestige}
          value={`${campaign.politics.prestigioMilitar}`}
        />
        <div
          data-testid="hud-victory-progress"
          title={`Controle ${BALANCE.victory.territoriesRequired} de ${BALANCE.victory.totalTerritories} províncias e mantenha Roma por ${BALANCE.victory.romeHoldTurnsRequired} turnos consecutivos. A contagem de Manter Roma inicia ao alcançar ${BALANCE.victory.territoriesRequired} províncias.`}
          className="px-2.5 py-1 bg-warroom-900/90 border border-bronze-700 rounded-sm flex items-center gap-2.5 shrink-0 cursor-help"
        >
          <div>
            <div className="font-display text-[9px] uppercase text-gold-400 tracking-wider leading-none">
              Meta
            </div>
            <div className="font-serif text-sm xl:text-base font-bold text-ivory-100 leading-tight whitespace-nowrap">
              {romeCount}/{BALANCE.victory.territoriesRequired}
            </div>
          </div>
          <div className="w-px h-6 bg-bronze-700/70" />
          <div>
            <div className="font-display text-[9px] uppercase text-gold-400 tracking-wider leading-none whitespace-nowrap">
              {ptBR.hud.romeHold}
            </div>
            <div className="font-serif text-sm xl:text-base font-bold text-ivory-100 leading-tight whitespace-nowrap">
              {campaign.romeHoldTurns}/{BALANCE.victory.romeHoldTurnsRequired}
            </div>
          </div>
        </div>
      </div>

      {/* Navegação dos Conselhos e Encerrar Turno */}
      <div className="flex items-center gap-1 shrink-0">
        <NavButton
          testId="btn-nav-finance"
          onClick={() => setActiveModal('finance')}
          icon={<DenariusIcon size={15} />}
          label={ptBR.nav.finance}
        />
        <NavButton
          testId="btn-nav-military"
          onClick={() => setActiveModal('military')}
          icon={<ScutumIcon size={15} />}
          label={ptBR.nav.military}
        />
        <NavButton
          testId="btn-nav-diplomacy"
          onClick={() => setActiveModal('diplomacy')}
          icon={<ScrollIcon size={15} />}
          label={ptBR.nav.diplomacy}
        />
        <NavButton
          testId="btn-nav-politics"
          onClick={() => setActiveModal('politics')}
          icon={<SenateIcon size={15} />}
          label={ptBR.nav.politics}
        />
        <NavButton
          testId="btn-nav-save"
          onClick={() => setActiveModal('save_load')}
          icon={<SaveIcon size={15} />}
          label={ptBR.nav.saveLoad}
        />
        <NavButton
          testId="btn-nav-settings"
          onClick={() => setActiveModal('settings')}
          icon={<SettingsIcon size={15} />}
          label={ptBR.nav.settings}
        />
        <button
          type="button"
          data-testid="btn-center-rome"
          onClick={() => issueCameraCommand('center_rome')}
          className="btn-bronze p-2 rounded-sm"
          title={ptBR.nav.centerRome}
          aria-label={ptBR.nav.centerRome}
        >
          <CompassIcon size={15} />
        </button>
        <button
          type="button"
          data-testid="btn-end-turn"
          onClick={endTurn}
          className="btn-imperial ml-1 px-3 py-2 rounded-sm text-[11px] xl:text-xs font-bold uppercase whitespace-nowrap"
        >
          {ptBR.nav.endTurn}
        </button>
      </div>
    </header>
  );
}

function ResourceBadge({
  testId,
  icon,
  label,
  value,
  delta,
  positive = true,
}: {
  testId: string;
  icon: React.ReactNode;
  label: string;
  value: string;
  delta?: string;
  positive?: boolean;
}) {
  return (
    <div
      data-testid={testId}
      className="px-2 py-1 bg-warroom-900/90 border border-bronze-700/80 rounded-sm flex items-center gap-1.5 shrink-0"
    >
      {icon}
      <div className="leading-none">
        <div className="font-display text-[9px] uppercase text-marble-400 tracking-wider whitespace-nowrap">
          {label}
        </div>
        <div className="flex items-baseline gap-1 mt-0.5 whitespace-nowrap">
          <span className="font-serif text-sm xl:text-base font-bold text-ivory-100">{value}</span>
          {delta && (
            <span
              className={`font-serif text-[11px] font-semibold ${
                positive ? 'text-olive-400' : 'text-imperial-500'
              }`}
            >
              ({delta})
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function NavButton({
  testId,
  onClick,
  icon,
  label,
}: {
  testId: string;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      title={label}
      aria-label={label}
      className="btn-bronze px-2 py-2 rounded-sm flex items-center gap-1.5 text-[11px] font-semibold uppercase whitespace-nowrap"
    >
      {icon}
      <span className="hidden 2xl:inline">{label}</span>
    </button>
  );
}
