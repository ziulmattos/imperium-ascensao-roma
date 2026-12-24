import { FACTION_BY_ID } from '@/core/dataRegistry';
import { clamp } from '@/core/rng';
import { getFactionTotalPower } from '@/military/militarySystem';
import type { CampaignState, FactionId } from '@/core/types';

export type DiplomaticActionType =
  | 'declareWar'
  | 'proposePeace'
  | 'formAlliance'
  | 'tradeAgreement'
  | 'militaryAccess'
  | 'sendGift'
  | 'demandTribute'
  | 'proposeVassal';

export interface DiplomaticActionResult {
  state: CampaignState;
  accepted: boolean;
  message: string;
}

function updatePairRelation(
  state: CampaignState,
  sourceId: FactionId,
  targetId: FactionId,
  patch: Partial<CampaignState['factions'][FactionId]['relations'][string]>,
  reversePatch?: Partial<CampaignState['factions'][FactionId]['relations'][string]>,
): CampaignState {
  const sFac = state.factions[sourceId];
  const tFac = state.factions[targetId];
  const sRel = sFac.relations[targetId];
  const tRel = tFac.relations[sourceId];

  return {
    ...state,
    factions: {
      ...state.factions,
      [sourceId]: {
        ...sFac,
        relations: {
          ...sFac.relations,
          [targetId]: {
            ...sRel,
            ...patch,
            score: patch.score !== undefined ? clamp(patch.score, -100, 100) : sRel.score,
          },
        },
      },
      [targetId]: {
        ...tFac,
        relations: {
          ...tFac.relations,
          [sourceId]: {
            ...tRel,
            ...(reversePatch ?? patch),
            score:
              (reversePatch?.score ?? patch.score) !== undefined
                ? clamp((reversePatch?.score ?? patch.score)!, -100, 100)
                : tRel.score,
          },
        },
      },
    },
  };
}

export function performDiplomaticAction(
  state: CampaignState,
  targetId: FactionId,
  action: DiplomaticActionType,
): DiplomaticActionResult {
  const rome = state.factions.rome;
  const target = state.factions[targetId];
  const targetDef = FACTION_BY_ID[targetId];
  const rel = rome.relations[targetId];
  if (!rel || targetId === 'rome') {
    return { state, accepted: false, message: 'Facção inválida.' };
  }

  const romePower = Math.max(1, getFactionTotalPower(state, 'rome'));
  const targetPower = Math.max(1, getFactionTotalPower(state, targetId));
  const powerRatio = romePower / targetPower;
  const repBonus = (state.politics.reputacaoDiplomatica - 50) * 0.4;
  const commercialBonus = targetDef.aiProfile === 'commercial' ? 14 : 0;

  switch (action) {
    case 'declareWar': {
      const msg = `${targetDef.ruler.name} recebeu sua declaração de guerra. As armas decidirão!`;
      const next = updatePairRelation(state, 'rome', targetId, {
        status: 'guerra',
        score: rel.score - 55,
        tradeAgreement: false,
        militaryAccess: false,
        tributeFromTarget: 0,
        vassalOf: null,
        lastResponse: msg,
      });
      return {
        accepted: true,
        message: msg,
        state: {
          ...next,
          politics: {
            ...next.politics,
            reputacaoDiplomatica: clamp(next.politics.reputacaoDiplomatica - 6, 0, 100),
          },
        },
      };
    }

    case 'sendGift': {
      if (rome.treasury < 200) {
        return { state, accepted: false, message: 'Tesouro insuficiente para enviar presentes (200 den.).' };
      }
      const msg = `${targetDef.ruler.name} aceitou os presentes romanos com satisfação.`;
      let next = updatePairRelation(state, 'rome', targetId, {
        score: rel.score + 22,
        lastResponse: msg,
      });
      next = {
        ...next,
        factions: {
          ...next.factions,
          rome: { ...next.factions.rome, treasury: next.factions.rome.treasury - 200 },
          [targetId]: { ...next.factions[targetId], treasury: target.treasury + 200 },
        },
        politics: {
          ...next.politics,
          reputacaoDiplomatica: clamp(next.politics.reputacaoDiplomatica + 3, 0, 100),
        },
      };
      return { state: next, accepted: true, message: msg };
    }

    case 'proposePeace': {
      if (rel.status !== 'guerra') {
        return { state, accepted: false, message: 'Não há guerra ativa com esta facção.' };
      }
      const willingness = rel.score * 0.4 + (powerRatio - 1) * 35 + repBonus + commercialBonus;
      if (willingness >= -12) {
        const msg = `${targetDef.ruler.name} aceita selar a paz entre nossas repúblicas.`;
        return {
          accepted: true,
          message: msg,
          state: updatePairRelation(state, 'rome', targetId, {
            status: 'paz',
            score: Math.max(-10, rel.score + 38),
            lastResponse: msg,
          }),
        };
      }
      const msg = `${targetDef.ruler.name} recusou a paz: acredita que ainda pode vencer nos campos de batalha.`;
      return {
        accepted: false,
        message: msg,
        state: updatePairRelation(state, 'rome', targetId, { lastResponse: msg }),
      };
    }

    case 'tradeAgreement': {
      if (rel.status === 'guerra') {
        return { state, accepted: false, message: 'Encerre a guerra antes de negociar comércio.' };
      }
      if (rel.tradeAgreement) {
        return { state, accepted: false, message: 'Já existe um acordo comercial ativo.' };
      }
      const willingness = rel.score + commercialBonus + repBonus;
      if (willingness >= -5) {
        const msg = `${targetDef.ruler.name} assinou o tratado comercial. Novas rotas marítimas e terrestres foram abertas!`;
        return {
          accepted: true,
          message: msg,
          state: updatePairRelation(state, 'rome', targetId, {
            tradeAgreement: true,
            score: rel.score + 12,
            lastResponse: msg,
          }),
        };
      }
      const msg = `${targetDef.ruler.name} desconfia de Roma e rejeitou o acordo comercial.`;
      return {
        accepted: false,
        message: msg,
        state: updatePairRelation(state, 'rome', targetId, { lastResponse: msg }),
      };
    }

    case 'militaryAccess': {
      if (rel.status === 'guerra') {
        return { state, accepted: false, message: 'Indisponível em tempo de guerra.' };
      }
      if (rel.militaryAccess) {
        return { state, accepted: false, message: 'Passagem militar já concedida.' };
      }
      const willingness = rel.score + (powerRatio - 1) * 20 + repBonus;
      if (willingness >= 18) {
        const msg = `${targetDef.ruler.name} concedeu salvo-conduto às legiões romanas.`;
        return {
          accepted: true,
          message: msg,
          state: updatePairRelation(state, 'rome', targetId, {
            militaryAccess: true,
            score: rel.score + 6,
            lastResponse: msg,
          }),
        };
      }
      const msg = `${targetDef.ruler.name} não permitirá tropas romanas em suas terras agora.`;
      return {
        accepted: false,
        message: msg,
        state: updatePairRelation(state, 'rome', targetId, { lastResponse: msg }),
      };
    }

    case 'formAlliance': {
      if (rel.status === 'guerra') {
        return { state, accepted: false, message: 'Impossível aliar-se durante uma guerra.' };
      }
      if (rel.status === 'alianca') {
        return { state, accepted: false, message: 'Vocês já são aliados.' };
      }
      const willingness = rel.score + repBonus + (powerRatio > 1.1 ? 8 : 0);
      if (willingness >= 35) {
        const msg = `${targetDef.ruler.name} jurou aliança solene sob as águias de Roma!`;
        return {
          accepted: true,
          message: msg,
          state: updatePairRelation(state, 'rome', targetId, {
            status: 'alianca',
            militaryAccess: true,
            tradeAgreement: true,
            score: rel.score + 25,
            lastResponse: msg,
          }),
        };
      }
      const msg = `${targetDef.ruler.name} exige relações mais próximas antes de firmar aliança.`;
      return {
        accepted: false,
        message: msg,
        state: updatePairRelation(state, 'rome', targetId, { lastResponse: msg }),
      };
    }

    case 'demandTribute': {
      if (powerRatio >= 1.25 || (rel.status === 'guerra' && powerRatio >= 1.1)) {
        const msg = `${targetDef.ruler.name} curvou-se à força das legiões e pagará 80 denários por turno.`;
        return {
          accepted: true,
          message: msg,
          state: updatePairRelation(
            state,
            'rome',
            targetId,
            {
              tributeFromTarget: 80,
              score: rel.score - 14,
              lastResponse: msg,
            },
            {
              tributeToTarget: 80,
              score: rel.score - 14,
              lastResponse: 'Tributo imposto por Roma.',
            },
          ),
        };
      }
      const msg = `${targetDef.ruler.name} riu de sua exigência. Roma ainda não intimida seus exércitos.`;
      return {
        accepted: false,
        message: msg,
        state: updatePairRelation(state, 'rome', targetId, {
          score: rel.score - 10,
          lastResponse: msg,
        }),
      };
    }

    case 'proposeVassal': {
      const targetTerritories = Object.values(state.territories).filter((t) => t.ownerId === targetId).length;
      if (powerRatio >= 1.75 && targetTerritories <= 2) {
        const msg = `${targetDef.ruler.name} aceitou tornar-se Estado Vassalo de Roma!`;
        return {
          accepted: true,
          message: msg,
          state: updatePairRelation(
            state,
            'rome',
            targetId,
            {
              status: 'alianca',
              vassalOf: null,
              militaryAccess: true,
              tradeAgreement: true,
              tributeFromTarget: 120,
              lastResponse: msg,
            },
            {
              status: 'alianca',
              vassalOf: 'rome',
              militaryAccess: true,
              tradeAgreement: true,
              tributeToTarget: 120,
              lastResponse: 'Estado vassalo da República de Roma.',
            },
          ),
        };
      }
      const msg = `${targetDef.ruler.name} rejeitou a vassalagem: exige independência plena.`;
      return {
        accepted: false,
        message: msg,
        state: updatePairRelation(state, 'rome', targetId, {
          score: rel.score - 15,
          lastResponse: msg,
        }),
      };
    }
  }
}
