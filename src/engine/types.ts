export type CardType = 'kwang' | 'animal' | 'ribbon' | 'pi' | 'bonus';
export type RibbonKind = 'hongdan' | 'cheongdan' | 'chodan' | 'plain';
export type PlayerCount = 2 | 3;

export interface Card {
  id: string;
  month: number; // 1~12월 (보너스 패는 0)
  name: string;
  type: CardType;
  ribbonKind?: RibbonKind;
  piValue: number; // 일반피 1, 쌍피 2, 쓰리피 3
  isGodori?: boolean; // 2·4·8월 열끗
  isBiKwang?: boolean; // 12월 비광
  isGukjin?: boolean; // 9월 국진 (열끗/쌍피 선택 가능)
}

export type GamePhase =
  | 'PLAY_HAND'          // 손패 1장 내기 (또는 폭탄 뒤집기)
  | 'SHAKE_DECISION'     // 같은 월 3장 + 바닥 0장일 때 흔들기 여부 선택
  | 'CHOOSE_FIELD_MATCH' // 바닥에 같은 월 패가 2장 있을 때 1장 선택
  | 'CHOOSE_DECK_MATCH'  // 뒤집은 패가 바닥 2장과 맞을 때 1장 선택
  | 'GUKJIN_DECISION'    // 9월 국진 열끗을 쌍피로 사용할지 선택
  | 'GO_STOP_DECISION'   // 목표 점수 달성 시 고/스톱 선택
  | 'ROUND_END';         // 라운드 종료 및 정산

export interface PlayerState {
  id: string;
  name: string;
  isAI: boolean;
  hand: Card[];
  captured: Card[];
  score: number;
  lastGoScore: number;     // 직전 '고' 선언 시점의 점수
  goCount: number;
  shakeCount: number;      // 흔들기/폭탄 횟수
  ppukCount: number;       // 누적 뻑 횟수
  consecutivePpuk: number; // 연속 뻑 횟수
  consecutiveMisses: number; // 연속으로 아무 패도 못 먹은 횟수 (5회 시 허당)
  turnCount: number;       // 진행한 턴 수 (첫뻑·첫따닥 판정)
  bonusPoints: number;     // 첫뻑(3)·2연뻑(6)·3연뻑(9)·첫따닥(3) 등 보너스 점수
  bombTokens: number;      // 폭탄으로 얻은 뒤집기(공짜 패) 횟수
  shakenCards: Card[];     // 흔들기로 공개된 패 목록
  gukjinAsPi: boolean | null; // 9월 국진 사용 방식 (null: 미결정, true: 쌍피, false: 열끗)
}

export interface LoserPayoutDetail {
  playerId: string;
  playerName: string;
  amount: number;
  isPiBak: boolean;
  isKwangBak: boolean;
  isDokbak: boolean;
}

export interface PendingTurnContext {
  playedCard: Card | null;
  gained: Card[];
  isLastHandCard: boolean;
  initialMatchedCount: number;
}

export interface GameState {
  playerCount: PlayerCount;
  targetScore: number;     // 2인: 7점, 3인: 3점
  startingTurnIndex: number; // 이번 판 선 플레이어 인덱스
  nagariMultiplier: number;  // 직전 판 나가리 배수 (기본 1, 나가리 후 다음 판 2)
  players: PlayerState[];
  turnIndex: number;       // 현재 턴 플레이어 인덱스
  phase: GamePhase;
  deck: Card[];
  field: Record<number, Card[]>; // 월(1~12)별로 바닥에 깔린 패 목록
  ppukMonths: Record<number, string>; // 바닥에 뻑으로 쌓인 월 -> 싼 플레이어 ID
  pendingCard: Card | null;      // 선택 대기 중인 패
  pendingOptions: Card[];        // 선택 가능한 바닥 패 2장
  pendingContext: PendingTurnContext | null;
  events: string[];              // 최근 턴 발생 이벤트
  winnerId: string | null;
  dokbakPlayerId: string | null; // 독박(고박) 당한 플레이어 ID
  loserPayouts: LoserPayoutDetail[];
  finalMultiplier: number;
}
