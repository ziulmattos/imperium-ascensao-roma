import { useEffect, useRef } from 'react';
import { FACTION_BY_ID } from '@/core/dataRegistry';
import { ptBR } from '@/localization/pt-BR';
import { battleCameraViewRef } from '@/scenes/BattleScene';
import { useGameStore } from '@/store/gameStore';

export function BattleMinimap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const draggingRef = useRef(false);

  const battle = useGameStore((s) => s.battle);
  const focusBattleCamera = useGameStore((s) => s.focusBattleCamera);

  useEffect(() => {
    if (!battle) return;
    let rafId = 0;

    const render = () => {
      const canvas = canvasRef.current;
      const state = useGameStore.getState();
      const b = state.battle;
      if (canvas && b) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const w = canvas.width;
          const h = canvas.height;
          const sx = w / b.fieldWidth;
          const sy = h / b.fieldHeight;
          const biome = b.biome ?? 'mediterranean';

          // Fundo topográfico pelo bioma
          ctx.fillStyle =
            biome === 'arid' ? '#7b5e36' : biome === 'forest' ? '#2d3b22' : '#4a4c2e';
          ctx.fillRect(0, 0, w, h);

          // Zona de posicionamento oeste na pré-batalha
          if (b.phase === 'deployment') {
            ctx.fillStyle = 'rgba(231, 201, 110, 0.16)';
            ctx.strokeStyle = 'rgba(231, 201, 110, 0.65)';
            ctx.lineWidth = 1;
            ctx.fillRect(60 * sx, 95 * sy, 520 * sx, (b.fieldHeight - 285) * sy);
            ctx.strokeRect(60 * sx, 95 * sy, 520 * sx, (b.fieldHeight - 285) * sy);
          }

          // Feições de terreno
          for (const f of b.features) {
            ctx.beginPath();
            ctx.ellipse(f.x * sx, f.y * sy, Math.max(2, f.radiusX * sx), Math.max(2, f.radiusY * sy), 0, 0, Math.PI * 2);
            if (f.type === 'rio') {
              ctx.fillStyle = biome === 'arid' ? '#268899' : '#2f6c96';
            } else if (f.type === 'vau') {
              ctx.fillStyle = '#c5ae78';
            } else if (f.type === 'colina') {
              ctx.fillStyle = biome === 'arid' ? 'rgba(224, 189, 126, 0.55)' : 'rgba(196, 178, 122, 0.45)';
            } else if (f.type === 'floresta') {
              ctx.fillStyle = biome === 'arid' ? '#3d6332' : '#21331a';
            } else {
              ctx.fillStyle = '#736c61';
            }
            ctx.fill();
          }

          // Unidades (blocos orientados pelo facing na cor real da facção)
          const selectedSet = new Set(state.selectedBattleUnitIds);
          for (const u of b.units) {
            if (u.isDestroyed || u.isRetreated) continue;
            const ux = u.x * sx;
            const uy = u.y * sy;
            const color = FACTION_BY_ID[u.factionId]?.color ?? '#b83227';
            const isSel = selectedSet.has(u.id);
            const bw = u.typeId === 'maquinas_cerco' || u.typeId === 'elefantes_guerra' ? 6 : 8;
            const bh = u.typeId === 'cavalaria' ? 4 : 5;

            ctx.save();
            ctx.translate(ux, uy);
            ctx.rotate(u.facing);
            ctx.fillStyle = u.isRouting ? '#9e9e9e' : color;
            ctx.fillRect(-bh / 2, -bw / 2, bh, bw);
            ctx.strokeStyle = isSel ? '#f4d97a' : '#160f0a';
            ctx.lineWidth = isSel ? 1.4 : 0.7;
            ctx.strokeRect(-bh / 2, -bw / 2, bh, bw);
            ctx.restore();
          }

          // Quadro da câmera atual
          if (battleCameraViewRef.ready) {
            ctx.strokeStyle = 'rgba(244, 217, 122, 0.92)';
            ctx.lineWidth = 1.25;
            ctx.strokeRect(
              Math.max(1, battleCameraViewRef.x * sx),
              Math.max(1, battleCameraViewRef.y * sy),
              Math.min(w - 2, battleCameraViewRef.width * sx),
              Math.min(h - 2, battleCameraViewRef.height * sy),
            );
          }

          // Borda interna sutil
          ctx.strokeStyle = 'rgba(201, 162, 39, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(0.5, 0.5, w - 1, h - 1);
        }
      }
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [battle]);

  if (!battle) return null;

  const moveCameraToEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    focusBattleCamera(nx * battle.fieldWidth, ny * battle.fieldHeight);
  };

  return (
    <div
      data-testid="battle-minimap"
      className="fixed top-[74px] right-3 z-20 surface-warroom border-2 border-bronze-500 rounded-sm shadow-2xl p-1 select-none"
    >
      <div className="font-display text-[9px] uppercase tracking-wider text-gold-300 text-center leading-tight mb-0.5">
        {ptBR.battle.minimapTitle}
      </div>
      <canvas
        ref={canvasRef}
        width={196}
        height={118}
        onPointerDown={(e) => {
          e.stopPropagation();
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveCameraToEvent(e);
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          e.stopPropagation();
          moveCameraToEvent(e);
        }}
        onPointerUp={(e) => {
          draggingRef.current = false;
          e.stopPropagation();
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
        className="w-[164px] h-[98px] xl:w-[196px] xl:h-[118px] block cursor-crosshair rounded-[1px]"
      />
    </div>
  );
}
