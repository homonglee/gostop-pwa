import React from 'react';
import {
  FREE_RECHARGE_AMOUNT,
  GRADE_TIERS,
  INSURANCE_TIERS,
  InsuranceId,
  formatWon,
  getClaimableInsurance,
  getGradeByAssets,
  getSavedInsuranceTotal,
} from '../engine/economy';

interface GradeInsuranceModalProps {
  money: number;
  naegong: number;
  insurances: InsuranceId[];
  volunteerReadyForRecharge: boolean;
  onClaimInsurance: () => void;
  onOpenVolunteer: () => void;
  onFreeRecharge: () => void;
  onClose: () => void;
}

// 한게임 머니 등급(원) 및 등급 보험 안내 모달
export const GradeInsuranceModal: React.FC<GradeInsuranceModalProps> = ({
  money,
  naegong,
  insurances,
  volunteerReadyForRecharge,
  onClaimInsurance,
  onOpenVolunteer,
  onFreeRecharge,
  onClose,
}) => {
  const currentGrade = getGradeByAssets(money, insurances);
  const savedTotal = getSavedInsuranceTotal(insurances);
  const claimable = getClaimableInsurance(money, insurances);
  const needsVolunteer = insurances.length === 0 && money < 10_000;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
        zIndex: 50,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: '#0F3828',
          border: '2px solid #F7CC48',
          borderRadius: 14,
          maxWidth: 760,
          width: '100%',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '12px 18px',
            borderBottom: '1px solid #4C8E72',
            backgroundColor: '#0A291D',
          }}
        >
          <strong style={{ fontSize: 16, color: '#F7CC48' }}>고스톱 머니 등급 · 등급 보험 안내</strong>
          <button
            onClick={onClose}
            style={{
              padding: '6px 14px',
              borderRadius: 6,
              border: 'none',
              backgroundColor: '#F7CC48',
              color: '#111827',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            닫기
          </button>
        </div>

        <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* 내 현재 자산 요약 */}
          <div
            style={{
              backgroundColor: '#134430',
              border: '1px solid #4C8E72',
              borderRadius: 10,
              padding: '12px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 }}>
              <div>
                현재 등급:{' '}
                <strong style={{ color: currentGrade.color, fontSize: 15 }}>{currentGrade.name}</strong> · 내공{' '}
                <strong style={{ color: '#FDE68A' }}>{naegong.toLocaleString()}</strong>
              </div>
              <div style={{ color: '#D1FAE5' }}>
                보유 머니: <strong>{formatWon(money)}</strong> + 적립 보험금:{' '}
                <strong>{formatWon(savedTotal)}</strong> = 총 자산{' '}
                <strong style={{ color: '#F7CC48' }}>{formatWon(money + savedTotal)}</strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              {claimable && (
                <button
                  onClick={onClaimInsurance}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: '#F7CC48',
                    color: '#111827',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {claimable.name} 수령 (+{formatWon(claimable.premium)})
                </button>
              )}
              {needsVolunteer && !volunteerReadyForRecharge && (
                <button
                  onClick={() => {
                    onClose();
                    onOpenVolunteer();
                  }}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: '#F59E0B',
                    color: '#111827',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  봉사하기 미션 (무료충전 조건)
                </button>
              )}
              {needsVolunteer && volunteerReadyForRecharge && (
                <button
                  onClick={onFreeRecharge}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: 'none',
                    backgroundColor: '#10B981',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  오링 무료충전 (+{formatWon(FREE_RECHARGE_AMOUNT)})
                </button>
              )}
            </div>
          </div>

          {/* 10단계 머니 등급표 */}
          <section>
            <h4 style={{ margin: '0 0 8px 0', color: '#FDE68A', fontSize: 14 }}>
              머니 · 내공 등급 기준 (보유 머니 + 적립 보험금 합산)
            </h4>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
                gap: 6,
              }}
            >
              {GRADE_TIERS.map((tier) => {
                const isCurrent = tier.id === currentGrade.id;
                const moneyRange = tier.maxMoney
                  ? `${formatWon(tier.minMoney)} ~ ${formatWon(tier.maxMoney)} 미만`
                  : `${formatWon(tier.minMoney)} 이상`;
                const naegongRange =
                  tier.minNaegong === 0
                    ? '1299 미만'
                    : tier.minNaegong >= 2900
                    ? '2900 이상'
                    : `${tier.minNaegong} ~ ${tier.minNaegong + 199}`;
                return (
                  <div
                    key={tier.id}
                    style={{
                      backgroundColor: isCurrent ? '#1B5E42' : '#134430',
                      border: isCurrent ? '2px solid #F7CC48' : '1px solid #356B54',
                      borderRadius: 8,
                      padding: '8px 10px',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                      <strong style={{ color: tier.color, fontSize: 13 }}>{tier.name}</strong>
                      {isCurrent && <span style={{ color: '#F7CC48', fontWeight: 700 }}>현재 등급</span>}
                    </div>
                    <div style={{ color: '#ECFDF5' }}>{moneyRange}</div>
                    <div style={{ color: '#A7F3D0', fontSize: 11 }}>내공: {naegongRange}</div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 등급 보험 테이블 */}
          <section>
            <h4 style={{ margin: '0 0 6px 0', color: '#FDE68A', fontSize: 14 }}>
              등급 보험 (승급 시 자동 적립 · 높은 등급 보험부터 차례로 수령)
            </h4>
            <p style={{ margin: '0 0 8px 0', fontSize: 12, color: '#A7F3D0' }}>
              보유 머니가 납부 기준에 도달하면 보험료가 자동 적립되며, 보유 머니가 적립금보다 작아지면
              가장 높은 보험부터 차례로 수령할 수 있습니다.
            </p>
            <div style={{ display: 'grid', gap: 6 }}>
              {INSURANCE_TIERS.map((ins) => {
                const owned = insurances.includes(ins.id);
                return (
                  <div
                    key={ins.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '90px 90px 1fr 80px',
                      alignItems: 'center',
                      gap: 8,
                      backgroundColor: '#134430',
                      border: owned ? '1px solid #F7CC48' : '1px solid #356B54',
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: 12,
                    }}
                  >
                    <strong style={{ color: '#F7CC48' }}>{ins.name}</strong>
                    <span style={{ color: '#FFFFFF', fontWeight: 700 }}>{formatWon(ins.premium)}</span>
                    <span style={{ color: '#D1FAE5' }}>
                      {formatWon(ins.triggerMoney)} 달성 시 자동 적립 ({ins.eligibleGrades})
                    </span>
                    <span
                      style={{
                        textAlign: 'right',
                        fontWeight: 700,
                        color: owned ? '#34D399' : '#9CA3AF',
                      }}
                    >
                      {owned ? '적립됨' : '미가입'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
