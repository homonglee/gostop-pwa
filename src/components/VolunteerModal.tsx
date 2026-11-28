import React, { useState } from 'react';
import { FREE_RECHARGE_AMOUNT, VolunteerLog, formatWon } from '../engine/economy';

interface VolunteerModalProps {
  needsMission: boolean;
  readyForRecharge: boolean;
  logs: VolunteerLog[];
  onCompleteVolunteer: (content: string) => void;
  onFreeRecharge: () => void;
  onClose: () => void;
}

const SAMPLE_MISSIONS = [
  '주변 정리 정돈 및 청소하기',
  '가족·지인에게 따뜻한 감사 인사 전하기',
  '설거지 또는 분리수거 돕기',
  '길가 쓰레기 줍기 / 환경 지키기',
];

// 오링 시 봉사하기 미션 입력 및 날짜별 봉사 기록 목록 모달
export const VolunteerModal: React.FC<VolunteerModalProps> = ({
  needsMission,
  readyForRecharge,
  logs,
  onCompleteVolunteer,
  onFreeRecharge,
  onClose,
}) => {
  const [selectedMission, setSelectedMission] = useState(SAMPLE_MISSIONS[0]);
  const [content, setContent] = useState('');
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (!checked) {
      setError('봉사하기 완료 체크박스를 선택해 주세요.');
      return;
    }
    if (!trimmed) {
      setError('어떤 봉사를 했는지 간단히 입력해 주세요.');
      return;
    }
    onCompleteVolunteer(trimmed);
    setContent('');
    setChecked(false);
    setError('');
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.82)',
        zIndex: 55,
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
          maxWidth: 600,
          width: '100%',
          maxHeight: '88vh',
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
          <strong style={{ fontSize: 16, color: '#F7CC48' }}>봉사하기 미션 · 봉사 기록</strong>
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
          {needsMission && !readyForRecharge && (
            <form
              onSubmit={handleSubmit}
              style={{
                backgroundColor: '#134430',
                border: '1.5px solid #F7CC48',
                borderRadius: 10,
                padding: 14,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div>
                <strong style={{ color: '#F7CC48', fontSize: 15 }}>
                  오늘의 봉사 미션 (무료충전 조건)
                </strong>
                <p style={{ margin: '4px 0 0 0', fontSize: 12, color: '#D1FAE5' }}>
                  가입된 보험이 없고 보유 머니가 1만원 미만입니다. 아래 미션(또는 자유 봉사)을 완료한 뒤
                  어떤 봉사를 했는지 기록하면 <strong>오링 무료충전 (+{formatWon(FREE_RECHARGE_AMOUNT)})</strong> 버튼이
                  나타납니다.
                </p>
              </div>

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {SAMPLE_MISSIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setSelectedMission(m);
                      if (!content.trim()) setContent(m);
                    }}
                    style={{
                      padding: '4px 9px',
                      borderRadius: 999,
                      border: selectedMission === m ? '1px solid #F7CC48' : '1px solid #4C8E72',
                      backgroundColor: selectedMission === m ? '#1B5E42' : '#0A291D',
                      color: '#FEF3C7',
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: '#ECFDF5', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => {
                    setChecked(e.target.checked);
                    if (error) setError('');
                  }}
                />
                <span>봉사하기 미션을 실제로 완료했습니다.</span>
              </label>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                <label style={{ fontSize: 12, color: '#FDE68A', fontWeight: 700 }}>
                  어떤 봉사를 했는지 입력해 주세요
                </label>
                <input
                  type="text"
                  value={content}
                  maxLength={80}
                  placeholder="예: 설거지를 하고 거실을 정리했습니다"
                  onChange={(e) => {
                    setContent(e.target.value);
                    if (error) setError('');
                  }}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 8,
                    border: '1px solid #4C8E72',
                    backgroundColor: '#0A291D',
                    color: '#FFFFFF',
                    fontSize: 13,
                  }}
                />
              </div>

              {error && <div style={{ fontSize: 12, color: '#FCA5A5', fontWeight: 700 }}>{error}</div>}

              <button
                type="submit"
                style={{
                  padding: '9px 14px',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: '#F7CC48',
                  color: '#111827',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                봉사 완료 등록하기
              </button>
            </form>
          )}

          {needsMission && readyForRecharge && (
            <div
              style={{
                backgroundColor: '#064E3B',
                border: '1.5px solid #34D399',
                borderRadius: 10,
                padding: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 13, color: '#ECFDF5' }}>
                <strong style={{ color: '#34D399' }}>봉사 완료 확인됨!</strong>
                <div>아래 무료충전 버튼을 눌러 머니를 충전하세요.</div>
              </div>
              <button
                onClick={onFreeRecharge}
                style={{
                  padding: '9px 16px',
                  borderRadius: 8,
                  border: 'none',
                  backgroundColor: '#10B981',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 14,
                  cursor: 'pointer',
                }}
              >
                오링 무료충전 (+{formatWon(FREE_RECHARGE_AMOUNT)})
              </button>
            </div>
          )}

          {!needsMission && (
            <div
              style={{
                backgroundColor: '#134430',
                border: '1px solid #4C8E72',
                borderRadius: 8,
                padding: '10px 12px',
                fontSize: 12,
                color: '#A7F3D0',
              }}
            >
              봉사 미션은 가입된 보험이 없고 보유 머니가 1만원 미만으로 떨어졌을 때 열립니다.
            </div>
          )}

          {/* 날짜별 봉사 기록 목록 */}
          <section>
            <h4 style={{ margin: '0 0 8px 0', color: '#FDE68A', fontSize: 14 }}>
              내가 완료한 봉사 기록 ({logs.length}건)
            </h4>
            {logs.length === 0 ? (
              <div
                style={{
                  backgroundColor: '#134430',
                  borderRadius: 8,
                  padding: 14,
                  fontSize: 12,
                  color: '#9CA3AF',
                  textAlign: 'center',
                }}
              >
                아직 기록된 봉사 내역이 없습니다.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {logs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10,
                      backgroundColor: '#134430',
                      border: '1px solid #356B54',
                      borderRadius: 8,
                      padding: '8px 12px',
                      fontSize: 13,
                    }}
                  >
                    <span style={{ color: '#ECFDF5' }}>{log.content}</span>
                    <span style={{ color: '#A7F3D0', fontSize: 11, whiteSpace: 'nowrap' }}>
                      {log.date}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
