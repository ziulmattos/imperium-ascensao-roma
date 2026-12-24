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
      <div className="flex items-center gap-3 min-w-0 shrink-0">
        <button
          type="button"
          data-testid="btn-open-menu"
          onClick={() => setScreen('menu')}
          className="w-10 h-10 wax-seal rounded-full flex items-center justify-center text-gold-300 hover:brightness-110 transition shrink-0"
          title={ptBR.nav.mainMenu}
        >
          <AquilaIcon size={22} />
        </button>
        <div className="leading-tight">
          <div className="flex items-center gap-1.5 font-display text-sm font-bold text-gold-300 whitespace-nowrap">
            <SeasonIcon season={campaign.season} size={15} />
            <span>
              {ptBR.seasons[campaign.season]} • {campaign.yearBC} {ptBR.app.yearSuffix}
            </span>
          </div>
          <div className="text-xs text-marble-300 whitespace-nowrap">
            {ptBR.hud.turn} {campaign.turn} • {rank.label}
          </div>
        </div>
      </div>

      {/* Recursos e Progresso de Vitória */}
      <div className="flex items-center gap-2 lg:gap-4 overflow-x-auto no-scrollbar">
        <ResourceBadge
          testId="hud-treasury"
          icon={<DenariusIcon size={16} className="text-gold-400" />}
          label={ptBR.hud.treasury}
          value={`${campaign.factions.rome.treasury}`}
          delta={`${eco.netBalance >= 0 ? '+' : ''}${eco.netBalance}`}
          positive={eco.netBalance >= 0}
        />
        <ResourceBadge
          testId="hud-food"
          icon={<WheatIcon size={16} className="text-olive-400" />}
          label={ptBR.hud.food}
          value={`${campaign.factions.rome.food}`}
          delta={`${eco.foodBalance >= 0 ? '+' : ''}${eco.foodBalance}`}
          positive={eco.foodBalance >= 0}
        />
        <ResourceBadge
          testId="hud-prestige"
          icon={<LaurelIcon size={16} className="text-gold-300" />}
          label={ptBR.hud.prestige}
          value={`${campaign.politics.prestigioMilitar}`}
        />
        <div
          data-testid="hud-victory-progress"
          className="px-3 py-1 bg-warroom-900/90 border border-bronze-700 rounded-sm flex items-center gap-3 shrink-0"
        >
          <div>
            <div className="font-display text-[10px] uppercase text-gold-400 tracking-wider leading-none">
              {ptBR.hud.territories}
            </div>
            <div className="font-serif text-base font-bold text-ivory-100 leading-tight">
              {romeCount}/{BALANCE.victory.territoriesRequired}
            </div>
          </div>
          <div className="w-px h-7 bg-bronze-700/70" />
          <div>
            <div className="font-display text-[10px] uppercase text-gold-400 tracking-wider leading-none">
              {ptBR.hud.romeHold}
            </div>
            <div className="font-serif text-base font-bold text-ivory-100 leading-tight">
              {campaign.romeHoldTurns}/{BALANCE.victory.romeHoldTurnsRequired}
            </div>
          </div>
        </div>
      </div>

      {/* Navegação dos Conselhos e Encerrar Turno */}
      <div className="flex items-center gap-1.5 shrink-0">
        <NavButton
          testId="btn-nav-finance"
          onClick={() => setActiveModal('finance')}
          icon={<DenariusIcon size={16} />}
          label={ptBR.nav.finance}
        />
        <NavButton
          testId="btn-nav-military"
          onClick={() => setActiveModal('military')}
          icon={<ScutumIcon size={16} />}
          label={ptBR.nav.military}
        />
        <NavButton
          testId="btn-nav-diplomacy"
          onClick={() => setActiveModal('diplomacy')}
          icon={<ScrollIcon size={16} />}
          label={ptBR.nav.diplomacy}
        />
        <NavButton
          testId="btn-nav-politics"
          onClick={() => setActiveModal('politics')}
          icon={<SenateIcon size={16} />}
          label={ptBR.nav.politics}
        />
        <NavButton
          testId="btn-nav-save"
          onClick={() => setActiveModal('save_load')}
          icon={<SaveIcon size={16} />}
          label={ptBR.nav.saveLoad}
        />
        <NavButton
          testId="btn-nav-settings"
          onClick={() => setActiveModal('settings')}
          icon={<SettingsIcon size={16} />}
          label={ptBR.nav.settings}
        />
        <button
          type="button"
          data-testid="btn-center-rome"
          onClick={() => issueCameraCommand('center_rome')}
          className="btn-bronze p-2 rounded-sm"
          title={ptBR.nav.centerRome}
        >
          <CompassIcon size={16} />
        </button>
        <button
          type="button"
          data-testid="btn-end-turn"
          onClick={endTurn}
          className="btn-imperial ml-1 px-4 py-2 rounded-sm text-xs font-bold uppercase whitespace-nowrap"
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
      className="px-2.5 py-1 bg-warroom-900/90 border border-bronze-700/80 rounded-sm flex items-center gap-2 shrink-0"
    >
      {icon}
      <div className="leading-none">
        <div className="font-display text-[10px] uppercase text-marble-400 tracking-wider">
          {label}
        </div>
        <div className="flex items-baseline gap-1.5 mt-0.5">
          <span className="font-serif text-base font-bold text-ivory-100">{value}</span>
          {delta && (
            <span
              className={`font-serif text-xs font-semibold ${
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
      className="btn-bronze px-2.5 py-2 rounded-sm flex items-center gap-1.5 text-[11px] font-semibold uppercase whitespace-nowrap"
    >
      {icon}
      <span className="hidden xl:inline">{label}</span>
    </button>
  );
}
