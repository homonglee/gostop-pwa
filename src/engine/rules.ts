import { Card, LoserPayoutDetail, PlayerCount, PlayerState } from './types';

export function getAllCardDefinitions(includeBonus = true): Card[] {
  const raw: Omit<Card, 'id'>[] = [
    // 1월 송학
    { month: 1, name: '1월 광', type: 'kwang', piValue: 0 },
    { month: 1, name: '1월 홍단', type: 'ribbon', ribbonKind: 'hongdan', piValue: 0 },
    { month: 1, name: '1월 피1', type: 'pi', piValue: 1 },
    { month: 1, name: '1월 피2', type: 'pi', piValue: 1 },
    // 2월 매조
    { month: 2, name: '2월 고도리', type: 'animal', isGodori: true, piValue: 0 },
    { month: 2, name: '2월 홍단', type: 'ribbon', ribbonKind: 'hongdan', piValue: 0 },
    { month: 2, name: '2월 피1', type: 'pi', piValue: 1 },
    { month: 2, name: '2월 피2', type: 'pi', piValue: 1 },
    // 3월 벚꽃
    { month: 3, name: '3월 광', type: 'kwang', piValue: 0 },
    { month: 3, name: '3월 홍단', type: 'ribbon', ribbonKind: 'hongdan', piValue: 0 },
    { month: 3, name: '3월 피1', type: 'pi', piValue: 1 },
    { month: 3, name: '3월 피2', type: 'pi', piValue: 1 },
    // 4월 흑싸리
    { month: 4, name: '4월 고도리', type: 'animal', isGodori: true, piValue: 0 },
    { month: 4, name: '4월 초단', type: 'ribbon', ribbonKind: 'chodan', piValue: 0 },
    { month: 4, name: '4월 피1', type: 'pi', piValue: 1 },
    { month: 4, name: '4월 피2', type: 'pi', piValue: 1 },
    // 5월 난초
    { month: 5, name: '5월 열끗', type: 'animal', piValue: 0 },
    { month: 5, name: '5월 초단', type: 'ribbon', ribbonKind: 'chodan', piValue: 0 },
    { month: 5, name: '5월 피1', type: 'pi', piValue: 1 },
    { month: 5, name: '5월 피2', type: 'pi', piValue: 1 },
    // 6월 모란
    { month: 6, name: '6월 열끗', type: 'animal', piValue: 0 },
    { month: 6, name: '6월 청단', type: 'ribbon', ribbonKind: 'cheongdan', piValue: 0 },
    { month: 6, name: '6월 피1', type: 'pi', piValue: 1 },
    { month: 6, name: '6월 피2', type: 'pi', piValue: 1 },
    // 7월 홍싸리
    { month: 7, name: '7월 열끗', type: 'animal', piValue: 0 },
    { month: 7, name: '7월 초단', type: 'ribbon', ribbonKind: 'chodan', piValue: 0 },
    { month: 7, name: '7월 피1', type: 'pi', piValue: 1 },
    { month: 7, name: '7월 피2', type: 'pi', piValue: 1 },
    // 8월 공산
    { month: 8, name: '8월 광', type: 'kwang', piValue: 0 },
    { month: 8, name: '8월 고도리', type: 'animal', isGodori: true, piValue: 0 },
    { month: 8, name: '8월 피1', type: 'pi', piValue: 1 },
    { month: 8, name: '8월 피2', type: 'pi', piValue: 1 },
    // 9월 국준 (기본 열끗, 쌍피 선택 가능)
    { month: 9, name: '9월 국준', type: 'animal', piValue: 0, isGukjin: true },
    { month: 9, name: '9월 청단', type: 'ribbon', ribbonKind: 'cheongdan', piValue: 0 },
    { month: 9, name: '9월 피1', type: 'pi', piValue: 1 },
    { month: 9, name: '9월 피2', type: 'pi', piValue: 1 },
    // 10월 단풍
    { month: 10, name: '10월 열끗', type: 'animal', piValue: 0 },
    { month: 10, name: '10월 청단', type: 'ribbon', ribbonKind: 'cheongdan', piValue: 0 },
    { month: 10, name: '10월 피1', type: 'pi', piValue: 1 },
    { month: 10, name: '10월 피2', type: 'pi', piValue: 1 },
    // 11월 오동
    { month: 11, name: '11월 광', type: 'kwang', piValue: 0 },
    { month: 11, name: '11월 쌍피', type: 'pi', piValue: 2 },
    { month: 11, name: '11월 피1', type: 'pi', piValue: 1 },
    { month: 11, name: '11월 피2', type: 'pi', piValue: 1 },
    // 12월 비
    { month: 12, name: '12월 비광', type: 'kwang', isBiKwang: true, piValue: 0 },
    { month: 12, name: '12월 열끗', type: 'animal', piValue: 0 },
    { month: 12, name: '12월 비띠', type: 'ribbon', ribbonKind: 'plain', piValue: 0 },
    { month: 12, name: '12월 쌍피', type: 'pi', piValue: 2 },
  ];

  if (includeBonus) {
    raw.push(
      { month: 0, name: '보너스 쌍피', type: 'bonus', piValue: 2 },
      { month: 0, name: '보너스 쓰리피', type: 'bonus', piValue: 3 },
      { month: 0, name: '보너스 플러스피', type: 'bonus', piValue: 2 }
    );
  }

  return raw.map((card, idx) => ({ ...card, id: `card-${idx}` }));
}

export function createDeck(includeBonus = true): Card[] {
  // Fisher-Yates 셔플
  const deck = getAllCardDefinitions(includeBonus);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function getDealRule(playerCount: PlayerCount) {
  if (playerCount === 2) return { handCount: 10, fieldCount: 8, targetScore: 7 };
  return { handCount: 7, fieldCount: 6, targetScore: 3 };
}

export function calculateBaseScore(
  captured: Card[],
  gukjinAsPi = false
): {
  total: number;
  kwangScore: number;
  kwangCount: number;
  animalCount: number;
  piCount: number;
} {
  const kwangs = captured.filter((c) => c.type === 'kwang');
  const animals = captured.filter(
    (c) => c.type === 'animal' && !(gukjinAsPi && c.isGukjin)
  );
  const ribbons = captured.filter((c) => c.type === 'ribbon');
  const hasGukjinAsPi = gukjinAsPi && captured.some((c) => c.isGukjin);
  const piCount =
    captured.reduce((sum, c) => sum + c.piValue, 0) + (hasGukjinAsPi ? 2 : 0);

  // 1. 광 점수
  let kwangScore = 0;
  if (kwangs.length === 5) kwangScore = 15;
  else if (kwangs.length === 4) kwangScore = 4;
  else if (kwangs.length === 3) {
    const hasBi = kwangs.some((c) => c.isBiKwang);
    kwangScore = hasBi ? 2 : 3;
  }

  // 2. 열끗 및 고도리
  let animalScore = animals.length >= 5 ? animals.length - 4 : 0;
  const godoriCount = animals.filter((c) => c.isGodori).length;
  if (godoriCount === 3) animalScore += 5;

  // 3. 띠 및 홍단·청단·초단
  let ribbonScore = ribbons.length >= 5 ? ribbons.length - 4 : 0;
  const hong = ribbons.filter((c) => c.ribbonKind === 'hongdan').length === 3 ? 3 : 0;
  const cheong = ribbons.filter((c) => c.ribbonKind === 'cheongdan').length === 3 ? 3 : 0;
  const cho = ribbons.filter((c) => c.ribbonKind === 'chodan').length === 3 ? 3 : 0;
  ribbonScore += hong + cheong + cho;

  // 4. 피 점수
  const piScore = piCount >= 10 ? piCount - 9 : 0;

  return {
    total: kwangScore + animalScore + ribbonScore + piScore,
    kwangScore,
    kwangCount: kwangs.length,
    animalCount: animals.length,
    piCount,
  };
}

export function calculatePayout(
  winner: PlayerState,
  losers: PlayerState[],
  nagariMultiplier = 1
): {
  finalScore: number;
  multiplier: number;
  dokbakPlayerId: string | null;
  loserPayouts: LoserPayoutDetail[];
} {
  const winStat = calculateBaseScore(winner.captured, winner.gukjinAsPi === true);
  let score = winStat.total;

  // 1고 +1점, 2고 +2점, 3고 이상 +goCount점 + 배율 적용
  if (winner.goCount === 1) score += 1;
  else if (winner.goCount === 2) score += 2;
  else if (winner.goCount >= 3) score += winner.goCount;

  let baseMultiplier = nagariMultiplier;
  if (winner.goCount >= 3) baseMultiplier *= Math.pow(2, winner.goCount - 2);
  if (winner.shakeCount > 0) baseMultiplier *= Math.pow(2, winner.shakeCount);
  if (winStat.animalCount >= 7) baseMultiplier *= 2; // 멍따

  // 독박(고박) 판정: 고를 선언한 상태(goCount > 0)에서 다른 플레이어가 스톱한 경우
  const dokbakLoser = losers.find((l) => l.goCount > 0) || null;

  // 각 패자별 피박(피 5장 이하)·광박(광 3장 이상 승리 시 상대 광 0장) 계산
  const rawShares = losers.map((loser) => {
    const loserStat = calculateBaseScore(loser.captured, loser.gukjinAsPi === true);
    const isPiBak = winStat.piCount >= 10 && loserStat.piCount <= 5;
    const isKwangBak = winStat.kwangScore > 0 && loserStat.kwangCount === 0;
    let loserMult = baseMultiplier;
    if (isPiBak) loserMult *= 2;
    if (isKwangBak) loserMult *= 2;
    return {
      playerId: loser.id,
      playerName: loser.name,
      amount: score * loserMult,
      isPiBak,
      isKwangBak,
      isDokbak: dokbakLoser?.id === loser.id,
    };
  });

  // 독박 발생 시 독박자가 다른 패자 몫까지 합산해 지불 (2인이면 독박자 몫 그대로 1명분/표시)
  let loserPayouts = rawShares;
  if (dokbakLoser) {
    const totalOwed = rawShares.reduce((sum, item) => sum + item.amount, 0);
    loserPayouts = rawShares.map((item) =>
      item.playerId === dokbakLoser.id
        ? { ...item, amount: totalOwed }
        : { ...item, amount: 0 }
    );
  }

  const totalCollected = loserPayouts.reduce((sum, item) => sum + item.amount, 0);
  const maxMultiplier = rawShares.reduce(
    (max, item) => Math.max(max, Math.round(item.amount / Math.max(1, score))),
    baseMultiplier
  );

  return {
    finalScore: totalCollected,
    multiplier: maxMultiplier,
    dokbakPlayerId: dokbakLoser ? dokbakLoser.id : null,
    loserPayouts,
  };
}
