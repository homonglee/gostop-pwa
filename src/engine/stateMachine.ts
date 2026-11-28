import { decideAIGukjin } from './aiBot';
import { calculateBaseScore, calculatePayout, createDeck, getDealRule } from './rules';
import { Card, GameState, PendingTurnContext, PlayerCount, PlayerState } from './types';

function cloneState(state: GameState): GameState {
  return structuredClone(state);
}

export function initGame(
  playerCount: PlayerCount,
  playerNames: string[],
  startingTurnIndex = 0,
  nagariMultiplier = 1
): GameState {
  const deck = createDeck(true);
  const { handCount, fieldCount, targetScore } = getDealRule(playerCount);
  const safeStarter = startingTurnIndex % playerCount;

  const players: PlayerState[] = Array.from({ length: playerCount }, (_, idx) => ({
    id: `player-${idx}`,
    name: playerNames[idx] || (idx === 0 ? '나' : `AI ${idx}`),
    isAI: idx !== 0,
    hand: deck.splice(0, handCount),
    captured: [],
    score: 0,
    lastGoScore: 0,
    goCount: 0,
    shakeCount: 0,
    ppukCount: 0,
    consecutivePpuk: 0,
    consecutiveMisses: 0,
    turnCount: 0,
    bonusPoints: 0,
    bombTokens: 0,
    shakenCards: [],
    gukjinAsPi: null,
  }));

  const field: Record<number, Card[]> = {};
  for (let i = 0; i < fieldCount; i++) {
    const card = deck.pop()!;
    if (card.type === 'bonus') {
      // 바닥 보너스 패는 선 플레이어가 획득
      players[safeStarter].captured.push(card);
      i--;
      continue;
    }
    field[card.month] = [...(field[card.month] || []), card];
  }

  const state: GameState = {
    playerCount,
    targetScore,
    startingTurnIndex: safeStarter,
    nagariMultiplier,
    players,
    turnIndex: safeStarter,
    phase: 'PLAY_HAND',
    deck,
    field,
    ppukMonths: {},
    pendingCard: null,
    pendingOptions: [],
    pendingContext: null,
    events: [
      `${players[safeStarter].name}님이 선입니다.${nagariMultiplier > 1 ? ` (나가리 ${nagariMultiplier}배 적용)` : ''}`,
    ],
    winnerId: null,
    dokbakPlayerId: null,
    loserPayouts: [],
    finalMultiplier: nagariMultiplier,
  };

  // 총통 검사: 선 플레이어부터 순서대로 손패에 같은 무늬 4장이 모두 들어왔는지 확인
  for (let offset = 0; offset < playerCount; offset++) {
    const idx = (safeStarter + offset) % playerCount;
    const p = state.players[idx];
    const counts: Record<number, number> = {};
    for (const c of p.hand) {
      if (c.month > 0) counts[c.month] = (counts[c.month] || 0) + 1;
    }
    const chongtongMonth = Object.entries(counts).find(([, cnt]) => cnt === 4)?.[0];
    if (chongtongMonth) {
      p.score = 5 * nagariMultiplier;
      state.winnerId = p.id;
      state.phase = 'ROUND_END';
      state.events = [`${p.name} 총통! (${chongtongMonth}월 4장 · ${p.score}점 즉시 승리)`];
      break;
    }
  }

  return state;
}

// 손패 1장 내기
export function playHandCard(state: GameState, cardId: string): GameState {
  const next = cloneState(state);
  if (next.phase !== 'PLAY_HAND') return next;

  const player = next.players[next.turnIndex];
  const cardIdx = player.hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return next;

  const [playedCard] = player.hand.splice(cardIdx, 1);
  next.events = [];

  // 보너스 패: 즉시 먹고 덱에서 1장 보충 (턴 유지)
  if (playedCard.type === 'bonus') {
    player.captured.push(playedCard);
    if (next.deck.length > 0) player.hand.push(next.deck.pop()!);
    next.events.push(`${player.name} 보너스 피 획득!`);
    return next;
  }

  player.turnCount += 1;
  const sameMonthInHand = player.hand.filter((c) => c.month === playedCard.month);
  const matched = next.field[playedCard.month] || [];

  // 같은 월 3장 보유 시: 바닥에 1장 있으면 폭탄, 0장 있으면 흔들기 선택
  if (sameMonthInHand.length === 2) {
    if (matched.length === 1) {
      // 폭탄: 3장을 한 번에 내고 바닥 1장 포함 4장 먹기 + 상대 피 1장 + 뒤집기 토큰 2개
      player.hand = player.hand.filter((c) => c.month !== playedCard.month);
      player.shakeCount += 1;
      player.bombTokens += 2;
      player.shakenCards.push(playedCard, ...sameMonthInHand);
      next.field[playedCard.month] = [];
      stealPiFromOthers(next, 1);
      next.events.push(`${player.name} 폭탄! (2배 · 피 1장 뺏기)`);

      const isLast = player.hand.length === 0 && player.bombTokens === 0;
      return proceedDeckFlip(next, {
        playedCard,
        gained: [playedCard, ...sameMonthInHand, ...matched],
        isLastHandCard: isLast,
        initialMatchedCount: 1,
      });
    }

    if (matched.length === 0) {
      // AI는 바로 흔들기 결정, 사람은 흔들기/그냥내기 선택 모달 표시
      if (player.isAI) {
        return executeShakeOrPlain(next, playedCard, true);
      }
      next.pendingCard = playedCard;
      next.phase = 'SHAKE_DECISION';
      return next;
    }
  }

  return resolveHandMatch(next, playedCard);
}

// 폭탄으로 얻은 공짜 뒤집기(빈 패) 사용
export function playBombFlip(state: GameState): GameState {
  const next = cloneState(state);
  if (next.phase !== 'PLAY_HAND') return next;

  const player = next.players[next.turnIndex];
  if (player.bombTokens <= 0) return next;

  player.bombTokens -= 1;
  player.turnCount += 1;
  next.events = [`${player.name} 폭탄 뒤집기!`];

  const isLast = player.hand.length === 0 && player.bombTokens === 0;
  return proceedDeckFlip(next, {
    playedCard: null,
    gained: [],
    isLastHandCard: isLast,
    initialMatchedCount: 0,
  });
}

// 흔들기 / 그냥 내기 결정
export function decideShake(state: GameState, shake: boolean): GameState {
  const next = cloneState(state);
  if (next.phase !== 'SHAKE_DECISION' || !next.pendingCard) return next;

  const playedCard = next.pendingCard;
  next.pendingCard = null;
  next.phase = 'PLAY_HAND';
  return executeShakeOrPlain(next, playedCard, shake);
}

function executeShakeOrPlain(state: GameState, playedCard: Card, shake: boolean): GameState {
  const player = state.players[state.turnIndex];
  if (shake) {
    const sameMonthInHand = player.hand.filter((c) => c.month === playedCard.month);
    player.shakeCount += 1;
    player.shakenCards.push(playedCard, ...sameMonthInHand);
    state.events.push(`${player.name} 흔들기! (2배)`);
  }
  return resolveHandMatch(state, playedCard);
}

function resolveHandMatch(state: GameState, playedCard: Card): GameState {
  const player = state.players[state.turnIndex];
  const matched = state.field[playedCard.month] || [];
  const isLast = player.hand.length === 0 && player.bombTokens === 0;

  if (matched.length === 2) {
    state.pendingCard = playedCard;
    state.pendingOptions = matched;
    state.pendingContext = {
      playedCard,
      gained: [],
      isLastHandCard: isLast,
      initialMatchedCount: 2,
    };
    state.phase = 'CHOOSE_FIELD_MATCH';
    return state;
  }

  let gained: Card[] = [];
  if (matched.length === 0) {
    state.field[playedCard.month] = [playedCard];
  } else if (matched.length === 1) {
    gained = [playedCard, ...matched];
    state.field[playedCard.month] = [];
  } else {
    // 3장(싸놓은 뻑 패 포함)을 1장으로 한꺼번에 먹는 경우
    gained = [playedCard, ...matched];
    state.field[playedCard.month] = [];
    handleEatThreeStack(state, playedCard.month);
  }

  return proceedDeckFlip(state, {
    playedCard,
    gained,
    isLastHandCard: isLast,
    initialMatchedCount: matched.length,
  });
}

// 바닥 패 2장 중 1장 선택 (손패 낸 후 또는 뒤집은 패 낸 후)
export function chooseFieldMatch(state: GameState, chosenFieldCardId: string): GameState {
  const next = cloneState(state);
  if (!next.pendingCard || !next.pendingContext) return next;

  const chosen = next.pendingOptions.find((c) => c.id === chosenFieldCardId);
  if (!chosen) return next;

  const targetCard = next.pendingCard;
  const ctx = next.pendingContext;
  next.pendingCard = null;
  next.pendingOptions = [];
  next.pendingContext = null;

  // 선택한 1장만 바닥에서 제거하고 획득 목록에 추가
  const remaining = (next.field[targetCard.month] || []).filter((c) => c.id !== chosen.id);
  next.field[targetCard.month] = remaining;
  ctx.gained.push(targetCard, chosen);

  if (next.phase === 'CHOOSE_FIELD_MATCH') {
    next.phase = 'PLAY_HAND';
    return proceedDeckFlip(next, ctx);
  }

  if (next.phase === 'CHOOSE_DECK_MATCH') {
    next.phase = 'PLAY_HAND';
    return finalizeTurnAfterFlip(next, ctx);
  }

  return next;
}

// 덱에서 1장을 뒤집고 바닥과 매칭 처리
function proceedDeckFlip(state: GameState, ctx: PendingTurnContext): GameState {
  const player = state.players[state.turnIndex];

  // 뒤집은 패가 보너스 패이면 임시 보관 후 다음 일반 패가 나올 때까지 다시 뒤집기
  const bonusFlipped: Card[] = [];
  let flipped = state.deck.pop();
  while (flipped && flipped.type === 'bonus') {
    bonusFlipped.push(flipped);
    state.events.push(`${player.name} 뒤집기 보너스 피!`);
    flipped = state.deck.pop();
  }

  if (!flipped) {
    ctx.gained.push(...bonusFlipped);
    return finalizeTurnAfterFlip(state, ctx);
  }

  const played = ctx.playedCard;
  const flipField = state.field[flipped.month] || [];
  const isSameMonthAsPlayed = played !== null && flipped.month === played.month;

  // 1. 뻑(설사): 바닥 1장을 먹으려다 뒤집은 패도 같은 월인 경우 (마지막 패 제외)
  if (isSameMonthAsPlayed && ctx.initialMatchedCount === 1 && !ctx.isLastHandCard) {
    // 낸 패+바닥 1장+뒤집기 도중 나온 보너스 패+뒤집은 패를 모두 바닥에 둠
    const removedMonthCards = ctx.gained.filter((c) => c.month === flipped!.month);
    ctx.gained = ctx.gained.filter((c) => c.month !== flipped!.month);
    state.field[flipped.month] = [...removedMonthCards, ...bonusFlipped, flipped];
    state.ppukMonths[flipped.month] = player.id;

    player.ppukCount += 1;
    player.consecutivePpuk += 1;

    if (player.turnCount === 1) {
      player.bonusPoints += 3;
      state.events.push(`${player.name} 첫뻑! (+3점)`);
    } else if (player.consecutivePpuk === 2) {
      player.bonusPoints += 6;
      state.events.push(`${player.name} 2연뻑! (+6점)`);
    } else if (player.consecutivePpuk === 3) {
      player.bonusPoints += 9;
      state.events.push(`${player.name} 3연뻑! (+9점)`);
    } else {
      state.events.push(`${player.name} 뻑!`);
    }

    // 한 판에서 뻑 3번 달성 시 3점 인정 후 즉시 게임 승리 종료
    if (player.ppukCount >= 3) {
      player.captured.push(...ctx.gained);
      player.score = (3 + player.bonusPoints) * state.nagariMultiplier;
      state.winnerId = player.id;
      state.finalMultiplier = state.nagariMultiplier;
      state.phase = 'ROUND_END';
      state.events.push(`${player.name} 3뻑 달성 승리! (${player.score}점)`);
      return state;
    }

    return finalizeTurnAfterFlip(state, ctx);
  }

  // 뻑이 나지 않았으면 뒤집기 중 나온 보너스 패를 획득 목록에 추가
  ctx.gained.push(...bonusFlipped);

  // 2. 따닥: 바닥에 같은 월 2장이 있을 때 1장 내고 뒤집은 패까지 같은 월 (4장 모두 먹기 + 피 1장)
  if (isSameMonthAsPlayed && ctx.initialMatchedCount === 2) {
    player.consecutivePpuk = 0;
    const leftover = state.field[flipped.month] || [];
    ctx.gained.push(...leftover, flipped);
    state.field[flipped.month] = [];
    stealPiFromOthers(state, 1);

    if (player.turnCount === 1) {
      player.bonusPoints += 3;
      state.events.push(`${player.name} 첫따닥! (+3점 · 피 1장 뺏기)`);
    } else {
      state.events.push(`${player.name} 따닥! (피 1장 뺏기)`);
    }
    return finalizeTurnAfterFlip(state, ctx);
  }

  // 3. 쪽: 바닥에 맞지 않아 버린 패를 뒤집은 패로 바로 먹은 경우 (마지막 패 제외)
  if (isSameMonthAsPlayed && ctx.initialMatchedCount === 0 && !ctx.isLastHandCard) {
    player.consecutivePpuk = 0;
    const leftover = state.field[flipped.month] || [];
    ctx.gained.push(...leftover, flipped);
    state.field[flipped.month] = [];
    stealPiFromOthers(state, 1);
    state.events.push(`${player.name} 쪽! (피 1장 뺏기)`);
    return finalizeTurnAfterFlip(state, ctx);
  }

  // 뻑/따닥/쪽이 아닌 일반 뒤집기
  player.consecutivePpuk = 0;

  // 바닥에 뻑(보너스 패 포함 가능)이 쌓여있거나 3장 이상인 경우 한꺼번에 먹기
  if (flipField.length >= 3 || state.ppukMonths[flipped.month]) {
    ctx.gained.push(flipped, ...flipField);
    state.field[flipped.month] = [];
    handleEatThreeStack(state, flipped.month);
    return finalizeTurnAfterFlip(state, ctx);
  }

  if (flipField.length === 2) {
    // 뒤집은 패가 바닥 2장과 맞으면 1장 선택 단계로 이동
    if (player.isAI) {
      const chosen = flipField[0];
      state.field[flipped.month] = flipField.filter((c) => c.id !== chosen.id);
      ctx.gained.push(flipped, chosen);
      return finalizeTurnAfterFlip(state, ctx);
    }
    state.pendingCard = flipped;
    state.pendingOptions = flipField;
    state.pendingContext = ctx;
    state.phase = 'CHOOSE_DECK_MATCH';
    return state;
  }

  if (flipField.length === 1) {
    ctx.gained.push(flipped, ...flipField);
    state.field[flipped.month] = [];
  } else {
    state.field[flipped.month] = [flipped];
  }

  return finalizeTurnAfterFlip(state, ctx);
}

// 3장 뭉치(뻑 패 등)를 먹을 때 자뻑/남의 뻑 피 1장 뺏기 처리
function handleEatThreeStack(state: GameState, month: number) {
  const player = state.players[state.turnIndex];
  const ppukOwnerId = state.ppukMonths[month];
  stealPiFromOthers(state, 1);

  if (ppukOwnerId === player.id) {
    state.events.push(`${player.name} 자뻑! (피 1장 뺏기)`);
  } else if (ppukOwnerId) {
    state.events.push(`${player.name} 뻑 패 먹기! (피 1장 뺏기)`);
  } else {
    state.events.push(`${player.name} 4장 먹기! (피 1장 뺏기)`);
  }
  delete state.ppukMonths[month];
}

// 턴 마무리: 획득 패 반영, 허당 검사, 판쓸이 검사, 점수 및 고/스톱 검사
function finalizeTurnAfterFlip(state: GameState, ctx: PendingTurnContext): GameState {
  const player = state.players[state.turnIndex];
  const gainedCountBeforeSteal = ctx.gained.length;
  player.captured.push(...ctx.gained);

  // 판쓸이(쓸): 바닥 패가 모두 비워졌고 마지막 턴이 아닐 때
  const remainingFieldCards = Object.values(state.field).reduce((sum, arr) => sum + arr.length, 0);
  if (gainedCountBeforeSteal > 0 && remainingFieldCards === 0 && !ctx.isLastHandCard && state.deck.length > 0) {
    stealPiFromOthers(state, 1);
    state.events.push(`${player.name} 판쓸이! (피 1장 뺏기)`);
  }

  // 허당 검사: 연속으로 5번 아무 패도 못 먹으면 3점으로 즉시 게임 종료
  if (gainedCountBeforeSteal === 0) {
    player.consecutiveMisses += 1;
    if (player.consecutiveMisses >= 5) {
      player.score = 3 * state.nagariMultiplier;
      state.winnerId = player.id;
      state.finalMultiplier = state.nagariMultiplier;
      state.phase = 'ROUND_END';
      state.events.push(`${player.name} 허당! (5연속 무획득 · ${player.score}점 승리)`);
      return state;
    }
  } else {
    player.consecutiveMisses = 0;
  }

  const hasGukjin = player.captured.some((c) => c.isGukjin);
  if (hasGukjin && player.gukjinAsPi === null) {
    if (player.isAI) {
      player.gukjinAsPi = decideAIGukjin(player);
    } else {
      state.phase = 'GUKJIN_DECISION';
      return state;
    }
  }

  return evaluateScoreAndAdvance(state);
}

// 9월 국준 열끗을 쌍피로 사용할지 결정
export function decideGukjin(state: GameState, useAsPi: boolean): GameState {
  const next = cloneState(state);
  if (next.phase !== 'GUKJIN_DECISION') return next;

  const player = next.players[next.turnIndex];
  player.gukjinAsPi = useAsPi;
  next.events.push(
    useAsPi ? `${player.name} 국준을 쌍피로 사용!` : `${player.name} 국준을 열끗으로 사용!`
  );
  next.phase = 'PLAY_HAND';
  return evaluateScoreAndAdvance(next);
}

function evaluateScoreAndAdvance(state: GameState): GameState {
  const player = state.players[state.turnIndex];
  const baseScore = calculateBaseScore(player.captured, player.gukjinAsPi === true).total;
  player.score = baseScore;

  if (baseScore >= state.targetScore && baseScore > player.lastGoScore) {
    // 낼 패(또는 폭탄 토큰)가 남아있지 않으면 고 불가 -> 자동 스톱 승리 처리
    const hasMovesLeft = state.players.some((p) => p.hand.length > 0 || p.bombTokens > 0);
    if (!hasMovesLeft || (player.hand.length === 0 && player.bombTokens === 0)) {
      return finishWithWin(state, player);
    }
    state.phase = 'GO_STOP_DECISION';
    return state;
  }

  return advanceTurn(state);
}

export function decideGoOrStop(state: GameState, decision: 'GO' | 'STOP'): GameState {
  const next = cloneState(state);
  if (next.phase !== 'GO_STOP_DECISION') return next;

  const player = next.players[next.turnIndex];

  if (decision === 'GO') {
    player.goCount += 1;
    player.lastGoScore = player.score;
    next.events.push(`${player.name} ${player.goCount}고!`);
    return advanceTurn(next);
  }

  return finishWithWin(next, player);
}

function finishWithWin(state: GameState, player: PlayerState): GameState {
  const activeLosers = state.players.filter((p) => p.id !== player.id);
  const { finalScore, multiplier, dokbakPlayerId, loserPayouts } = calculatePayout(
    player,
    activeLosers,
    state.nagariMultiplier
  );
  player.score = finalScore + player.bonusPoints * state.nagariMultiplier;
  state.winnerId = player.id;
  state.dokbakPlayerId = dokbakPlayerId;
  state.loserPayouts = loserPayouts;
  state.finalMultiplier = multiplier;
  state.phase = 'ROUND_END';
  return state;
}

function advanceTurn(state: GameState): GameState {
  const allHandsEmpty = state.players.every((p) => p.hand.length === 0 && p.bombTokens === 0);

  if (allHandsEmpty) {
    state.phase = 'ROUND_END';
    state.events.push('나가리! (다음 판 점수 2배 적용)');
    return state;
  }

  state.turnIndex = (state.turnIndex + 1) % state.players.length;
  state.phase = 'PLAY_HAND';
  return state;
}

function stealPiFromOthers(state: GameState, count: number) {
  const thief = state.players[state.turnIndex];
  for (const target of state.players) {
    if (target.id === thief.id) continue;
    // 일반피 우선, 없으면 쌍피/쓰리피라도 뺏기
    let piIdx = target.captured.findIndex((c) => (c.type === 'pi' || c.type === 'bonus') && c.piValue === 1);
    if (piIdx === -1) {
      piIdx = target.captured.findIndex((c) => c.type === 'pi' || c.type === 'bonus');
    }
    if (piIdx !== -1) {
      thief.captured.push(...target.captured.splice(piIdx, count));
    }
  }
}
