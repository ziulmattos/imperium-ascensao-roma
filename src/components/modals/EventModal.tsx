import { ModalFrame } from './ModalFrame';
import { useGameStore } from '@/store/gameStore';

export function EventModal() {
  const campaign = useGameStore((s) => s.campaign);
  const chooseEventOption = useGameStore((s) => s.chooseEventOption);

  const event = campaign?.pendingEvent;
  if (!event) return null;

  return (
    <ModalFrame
      testId="modal-event"
      title={event.title}
      subtitle={`Despacho da República • ${event.category.toUpperCase()}`}
      onClose={() => chooseEventOption(event.choices[0].id)}
      maxWidthClass="max-w-2xl"
    >
      <div className="surface-parchment p-5 rounded-sm mb-5">
        <p className="text-lg leading-relaxed text-warroom-950">{event.description}</p>
      </div>

      <div className="flex flex-col gap-3">
        {event.choices.map((choice) => (
          <button
            key={choice.id}
            type="button"
            data-testid={`btn-event-choice-${choice.id}`}
            onClick={() => chooseEventOption(choice.id)}
            className="text-left p-4 surface-parchment border-2 border-bronze-700 hover:bg-imperial-900 hover:text-ivory-100 hover:border-gold-400 rounded-sm transition group"
          >
            <div className="font-display text-sm font-bold uppercase tracking-wider">
              {choice.label}
            </div>
            <div className="text-xs text-imperial-800 group-hover:text-gold-300 mt-1 font-semibold">
              {choice.effectSummary}
            </div>
          </button>
        ))}
      </div>
    </ModalFrame>
  );
}
