import { useState } from 'react';
import { ModalFrame } from './ModalFrame';
import { PortraitImage } from '@/components/icons/PortraitImage';
import { UnitIcon } from '@/components/icons/RomanIcons';
import { TERRITORY_BY_ID, UNIT_BY_ID } from '@/core/dataRegistry';
import { getArmyTotalSoldiers } from '@/military/militarySystem';
import type { ArmyPosture } from '@/core/types';
import { ptBR } from '@/localization/pt-BR';
import { useGameStore } from '@/store/gameStore';

const POSTURES: ArmyPosture[] = ['ofensiva', 'equilibrada', 'defensiva'];

export function MilitaryModal() {
  const campaign = useGameStore((s) => s.campaign);
  const setActiveModal = useGameStore((s) => s.setActiveModal);
  const selectArmy = useGameStore((s) => s.selectArmy);
  const issueCameraCommand = useGameStore((s) => s.issueCameraCommand);
  const changeArmyPosture = useGameStore((s) => s.changeArmyPosture);
  const renameGeneral = useGameStore((s) => s.renameGeneral);

  const [draftNames, setDraftNames] = useState<Record<string, string>>({});

  if (!campaign) return null;
  const romeArmies = Object.values(campaign.armies).filter((a) => a.factionId === 'rome');
  const totalSoldiers = romeArmies.reduce((sum, a) => sum + getArmyTotalSoldiers(a), 0);
  const totalUpkeep = romeArmies.reduce(
    (sum, a) => sum + a.units.reduce((s, u) => s + UNIT_BY_ID[u.typeId].upkeep, 0),
    0,
  );

  return (
    <ModalFrame
      testId="modal-military"
      title={ptBR.military.title}
      subtitle={ptBR.military.subtitle}
      onClose={() => setActiveModal('none')}
    >
      <div className="grid grid-cols-3 gap-3 mb-5">
        <SummaryTile label={ptBR.military.armiesCount} value={String(romeArmies.length)} />
        <SummaryTile label={ptBR.military.totalSoldiers} value={totalSoldiers.toLocaleString('pt-BR')} />
        <SummaryTile label={ptBR.military.totalUpkeep} value={`${totalUpkeep} den.`} />
      </div>

      <p className="text-sm text-bronze-800 italic mb-4">{ptBR.military.recruitGuide}</p>

      <div className="flex flex-col gap-4">
        {romeArmies.map((army) => {
          const upkeep = army.units.reduce((s, u) => s + UNIT_BY_ID[u.typeId].upkeep, 0);
          const draft = draftNames[army.id] ?? army.general.name;
          return (
            <div key={army.id} className="surface-parchment p-4 rounded-sm flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <PortraitImage
                    src={army.general.portrait}
                    alt={army.general.name}
                    className="w-16 h-16 object-cover rounded-sm border-2 border-gold-600 shadow-md shrink-0"
                  />
                  <div>
                    <h3 className="font-display text-lg font-bold text-imperial-800">
                      {army.name}
                    </h3>
                    <div className="text-xs text-bronze-800">
                      Posição: <strong>{TERRITORY_BY_ID[army.territoryId]?.name ?? army.territoryId}</strong> • {getArmyTotalSoldiers(army)} soldados • Soldo: {upkeep} den.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    selectArmy(army.id);
                    issueCameraCommand('focus_territory', army.territoryId);
                    setActiveModal('none');
                  }}
                  className="btn-bronze px-3 py-1.5 text-xs uppercase rounded-sm"
                >
                  {ptBR.military.locateOnMap}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="text-xs font-display uppercase font-bold text-bronze-900">
                  {ptBR.army.general}:
                </label>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraftNames((d) => ({ ...d, [army.id]: e.target.value }))}
                  className="roman-input px-2.5 py-1 rounded-sm text-sm"
                />
                <button
                  type="button"
                  onClick={() => renameGeneral(army.id, draft)}
                  className="btn-bronze px-3 py-1 text-[11px] uppercase rounded-sm"
                >
                  {ptBR.military.applyName}
                </button>

                <div className="ml-auto flex items-center gap-1">
                  {POSTURES.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => changeArmyPosture(army.id, p)}
                      className={`px-2.5 py-1 text-[11px] font-display font-bold rounded-sm border ${
                        army.posture === p
                          ? 'bg-imperial-800 text-gold-300 border-gold-400'
                          : 'bg-ivory-100 text-bronze-900 border-bronze-500'
                      }`}
                    >
                      {ptBR.army.postures[p]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {army.units.map((u) => {
                  const def = UNIT_BY_ID[u.typeId];
                  const hpPct = u.maxSoldiers > 0 ? Math.min(100, (u.soldiers / u.maxSoldiers) * 100) : 0;
                  const morPct = Math.min(100, Math.max(0, u.morale));
                  return (
                    <div
                      key={u.id}
                      className="p-2.5 bg-ivory-100/90 border border-bronze-500/80 rounded-sm flex items-start gap-2.5 text-xs"
                    >
                      <span className="w-7 h-7 rounded-sm bg-warroom-900 text-gold-300 border border-gold-600/60 flex items-center justify-center shrink-0 mt-0.5">
                        <UnitIcon typeId={u.typeId} size={15} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex justify-between gap-1">
                          <span className="font-display font-bold text-warroom-950 truncate">{def.name}</span>
                          <span className="text-[10px] font-bold text-bronze-800 shrink-0">XP {u.experience}</span>
                        </div>
                        <div className="h-1.5 w-full bg-marble-300 rounded-full overflow-hidden mt-1">
                          <div className="h-full bg-imperial-700" style={{ width: `${hpPct}%` }} />
                        </div>
                        <div className="h-1 w-full bg-marble-300 rounded-full overflow-hidden mt-0.5">
                          <div className="h-full bg-gold-500" style={{ width: `${morPct}%` }} />
                        </div>
                        <div className="text-[10px] text-bronze-800 flex justify-between mt-1">
                          <span>{u.soldiers}/{u.maxSoldiers}</span>
                          <span>Moral {u.morale}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

function SummaryTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gradient-to-b from-warroom-800 to-warroom-950 text-ivory-100 border border-bronze-600 rounded-sm p-3 text-center shadow-md">
      <div className="font-display text-[10px] uppercase text-gold-400 tracking-wider">{label}</div>
      <div className="font-serif text-2xl font-bold mt-0.5">{value}</div>
    </div>
  );
}
