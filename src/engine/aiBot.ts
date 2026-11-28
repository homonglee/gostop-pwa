import { GameState, PlayerState } from './types';

export function chooseAICard(state: GameState): string {
  const ai = state.players[state.turnIndex];
  let bestCard = ai.hand[0];
  let bestWeight = -999;

  for (const card of ai.hand) {
    let weight = 0;
    const fieldMatches = state.field[card.month] || [];
    const sameInHand = ai.hand.filter((c) => c.month === card.month).length;

    // 폭탄 가능 시 최우선
    if (sameInHand === 3 && fieldMatches.length === 1) {
      weight += 200;
    }

    if (fieldMatches.length >= 1) {
      weight += 50;
      if (card.type === 'kwang' || fieldMatches.some((c) => c.type === 'kwang')) weight += 40;
      if (card.isGodori || fieldMatches.some((c) => c.isGodori)) weight += 30;
      if (card.piValue >= 2 || fieldMatches.some((c) => c.piValue >= 2)) weight += 25;
    } else {
      weight += card.type === 'pi' && card.piValue === 1 ? 10 : -20;
    }

    if (weight > bestWeight) {
      bestWeight = weight;
      bestCard = card;
    }
  }

  return bestCard.id;
}

export function decideAIGoOrStop(state: GameState): 'GO' | 'STOP' {
  const ai = state.players[state.turnIndex];
  const opponents = state.players.filter((p) => p.id !== ai.id);
  const dangerOpponent = opponents.some((p) => p.score >= state.targetScore - 1);

  if (dangerOpponent || ai.goCount >= 2 || (ai.hand.length + ai.bombTokens) <= 2) {
    return 'STOP';
  }
  return 'GO';
}

// AI가 9월 국진을 쌍피로 쓸지(true) 열끗으로 쓸지(false) 판단
export function decideAIGukjin(ai: PlayerState): boolean {
  const otherAnimals = ai.captured.filter((c) => c.type === 'animal' && !c.isGukjin).length;
  // 열끗이 이미 4장 이상이면 열끗(5장 1점·멍따) 유리, 그 외에는 쌍피(피 2장)가 유리
  return otherAnimals < 4;
}
