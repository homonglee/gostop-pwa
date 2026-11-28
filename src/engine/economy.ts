export type GradeId =
  | 'hasu'
  | 'pyeongmin'
  | 'jungsu'
  | 'gosu'
  | 'yeongung'
  | 'jijon'
  | 'choin'
  | 'paewang'
  | 'daewang'
  | 'sin';

export interface GradeTier {
  id: GradeId;
  name: string;
  minMoney: number;
  maxMoney: number | null; // null이면 상한 없음
  minNaegong: number;
  color: string;
}

export type InsuranceId =
  | 'jungsu_ins'
  | 'gosu_ins'
  | 'yeongung_ins'
  | 'jijon_ins'
  | 'choin_ins';

export interface InsuranceTier {
  id: InsuranceId;
  name: string;
  premium: number; // 적립 및 지급 보험료 (원)
  eligibleGrades: string;
  triggerMoney: number; // 납부 시점 보유 머니 (원)
}

export interface VolunteerLog {
  id: string;
  date: string; // YYYY-MM-DD HH:mm
  content: string;
}

export interface PlayerEconomy {
  nickname: string; // 플레이어 닉네임
  wins: number;
  losses: number;
  totalPoints: number;
  money: number; // 보유 고스톱 머니 (원)
  naegong: number; // 내공
  insurances: InsuranceId[]; // 현재 적립된 등급 보험 목록
  pointStake: number; // 점당 판돈 (원)
  volunteerReadyForRecharge: boolean; // 봉사 완료 후 무료충전 버튼 활성화 여부
  volunteerLogs: VolunteerLog[]; // 날짜별 봉사 기록 목록
}

export const INITIAL_MONEY = 50_000; // 최초 시작 5만원
export const INITIAL_NAEGONG = 1200; // 최초 시작 내공
export const FREE_RECHARGE_AMOUNT = 50_000; // 무료충전 금액 (5만원)

export const STAKE_OPTIONS = [
  { label: '점당 1천원', value: 1_000 },
  { label: '점당 1만원', value: 10_000 },
  { label: '점당 5만원', value: 50_000 },
  { label: '점당 10만원', value: 100_000 },
  { label: '점당 50만원', value: 500_000 },
  { label: '점당 100만원', value: 1_000_000 },
  { label: '점당 500만원', value: 5_000_000 },
];

// 한게임 머니 등급 기준 ('냥' -> '원' 환산 적용)
export const GRADE_TIERS: GradeTier[] = [
  { id: 'hasu', name: '하수', minMoney: 0, maxMoney: 100_000, minNaegong: 0, color: '#9CA3AF' },
  { id: 'pyeongmin', name: '평민', minMoney: 100_000, maxMoney: 300_000, minNaegong: 1300, color: '#60A5FA' },
  { id: 'jungsu', name: '중수', minMoney: 300_000, maxMoney: 1_000_000, minNaegong: 1500, color: '#34D399' },
  { id: 'gosu', name: '고수', minMoney: 1_000_000, maxMoney: 3_000_000, minNaegong: 1700, color: '#FBBF24' },
  { id: 'yeongung', name: '영웅', minMoney: 3_000_000, maxMoney: 10_000_000, minNaegong: 1900, color: '#F97316' },
  { id: 'jijon', name: '지존', minMoney: 10_000_000, maxMoney: 30_000_000, minNaegong: 2100, color: '#F43F5E' },
  { id: 'choin', name: '초인', minMoney: 30_000_000, maxMoney: 100_000_000, minNaegong: 2300, color: '#C084FC' },
  { id: 'paewang', name: '패왕', minMoney: 100_000_000, maxMoney: 300_000_000, minNaegong: 2500, color: '#E879F9' },
  { id: 'daewang', name: '대왕', minMoney: 300_000_000, maxMoney: 1_000_000_000, minNaegong: 2700, color: '#FACC15' },
  { id: 'sin', name: '신', minMoney: 1_000_000_000, maxMoney: null, minNaegong: 2900, color: '#EF4444' },
];

// 등급 보험 테이블 (고수 도달 시점 100만원부터 자동 적립)
export const INSURANCE_TIERS: InsuranceTier[] = [
  {
    id: 'jungsu_ins',
    name: '중수보험',
    premium: 300_000,
    eligibleGrades: '고수, 영웅',
    triggerMoney: 1_000_000,
  },
  {
    id: 'gosu_ins',
    name: '고수보험',
    premium: 1_000_000,
    eligibleGrades: '영웅, 지존',
    triggerMoney: 3_000_000,
  },
  {
    id: 'yeongung_ins',
    name: '영웅보험',
    premium: 3_000_000,
    eligibleGrades: '지존, 초인',
    triggerMoney: 10_000_000,
  },
  {
    id: 'jijon_ins',
    name: '지존보험',
    premium: 10_000_000,
    eligibleGrades: '초인, 패왕',
    triggerMoney: 30_000_000,
  },
  {
    id: 'choin_ins',
    name: '초인보험',
    premium: 30_000_000,
    eligibleGrades: '패왕, 대왕, 신',
    triggerMoney: 100_000_000,
  },
];

// 금액을 한국어 원 단위로 읽기 쉽게 포맷 (예: 1억 3,000만원, 50만원, 12,000원)
export function formatWon(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(Math.floor(amount));
  if (abs === 0) return '0원';

  const eok = Math.floor(abs / 100_000_000);
  const man = Math.floor((abs % 100_000_000) / 10_000);
  const rest = abs % 10_000;

  if (eok > 0) {
    return `${sign}${eok}억${man > 0 ? ` ${man.toLocaleString()}만` : ''}원`;
  }
  if (man > 0 && rest === 0) {
    return `${sign}${man.toLocaleString()}만원`;
  }
  return `${sign}${abs.toLocaleString()}원`;
}

// 적립된 보험금 합계 계산
export function getSavedInsuranceTotal(insurances: InsuranceId[]): number {
  return insurances.reduce((sum, id) => {
    const tier = INSURANCE_TIERS.find((t) => t.id === id);
    return sum + (tier ? tier.premium : 0);
  }, 0);
}

// 머니 + 적립 보험금 합산 기준으로 현재 등급 반환
export function getGradeByAssets(money: number, insurances: InsuranceId[]): GradeTier {
  const totalAssets = money + getSavedInsuranceTotal(insurances);
  for (let i = GRADE_TIERS.length - 1; i >= 0; i--) {
    if (totalAssets >= GRADE_TIERS[i].minMoney) {
      return GRADE_TIERS[i];
    }
  }
  return GRADE_TIERS[0];
}

// 내공 기준 등급 참고용 반환
export function getGradeByNaegong(naegong: number): GradeTier {
  for (let i = GRADE_TIERS.length - 1; i >= 0; i--) {
    if (naegong >= GRADE_TIERS[i].minNaegong) {
      return GRADE_TIERS[i];
    }
  }
  return GRADE_TIERS[0];
}

// 보유 머니가 보험 납부 시점에 도달했을 때 자동 보험 적립 (가장 낮은 미가입 보험부터 순차 적립)
export function applyAutoInsurance(
  money: number,
  insurances: InsuranceId[]
): { money: number; insurances: InsuranceId[]; newlyAdded: InsuranceTier[] } {
  let nextMoney = money;
  const nextInsurances = [...insurances];
  const newlyAdded: InsuranceTier[] = [];

  for (const tier of INSURANCE_TIERS) {
    if (!nextInsurances.includes(tier.id) && nextMoney >= tier.triggerMoney) {
      nextMoney -= tier.premium;
      nextInsurances.push(tier.id);
      newlyAdded.push(tier);
    }
  }

  return { money: nextMoney, insurances: nextInsurances, newlyAdded };
}

// 수령 가능한 가장 높은 등급의 보험 확인 (보유 머니가 가입된 적립금보다 작을 때)
export function getClaimableInsurance(
  money: number,
  insurances: InsuranceId[]
): InsuranceTier | null {
  for (let i = INSURANCE_TIERS.length - 1; i >= 0; i--) {
    const tier = INSURANCE_TIERS[i];
    if (insurances.includes(tier.id)) {
      return money < tier.premium ? tier : null;
    }
  }
  return null;
}

export function formatVolunteerDate(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

// 가장 높은 등급의 보험금 1건 수령
export function claimHighestInsurance(
  money: number,
  insurances: InsuranceId[]
): { money: number; insurances: InsuranceId[]; claimed: InsuranceTier | null } {
  const target = getClaimableInsurance(money, insurances);
  if (!target) {
    return { money, insurances, claimed: null };
  }
  return {
    money: money + target.premium,
    insurances: insurances.filter((id) => id !== target.id),
    claimed: target,
  };
}
