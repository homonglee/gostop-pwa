import React from 'react';

interface ScoreGuideModalProps {
  onClose: () => void;
}

const BASIC_SCORES = [
  { title: '광', desc: '오광 15점 · 사광 4점 · 삼광 3점 (비광 포함 시 2점)' },
  { title: '열끗', desc: '5장부터 1점 (6장 2점...) · 고도리(2·4·8월 새) +5점 · 9월 국준(열끗/쌍피 선택)' },
  { title: '띠', desc: '5장부터 1점 · 홍단(1·2·3월)·청단(6·9·10월)·초단(4·5·7월) 각 +3점 (12월 비띠 초단 제외)' },
  { title: '피', desc: '10장부터 1점 · 쌍피=2장, 보너스 패(총 3장, 51장 덱)=2·3장 · 국준 쌍피 선택 시 2장' },
];

const SPECIAL_RULES = [
  { name: '1고 / 2고', rule: '1고는 +1점, 2고는 +2점 추가' },
  { name: '3고 이상', rule: '3고 2배, 4고 4배, 5고 8배 (2배씩 증가)' },
  { name: '흔들기 / 폭탄', rule: '각 1회마다 2배, 2회면 4배 (폭탄 시 피 1장 뺏기 + 뒤집기 2회)' },
  { name: '멍따', rule: '열끗 7장 이상으로 승리 시 최종 점수 2배' },
  { name: '독박 (고박)', rule: '고 선언 후 추가 점수 없이 다른 사람이 스톱하면 독박자가 모든 패자 몫을 부담' },
  { name: '피박 / 광박', rule: '피 10장 이상 승리 시 상대 피 5장 이하(피박 2배) / 광 3장 이상 승리 시 상대 광 0장(광박 2배)' },
  { name: '나가리', rule: '아무도 목표 점수 미달성 또는 고 이후 점수 추가 실패 시 다음 판 점수 2배' },
  { name: '총통 / 허당', rule: '총통(같은 무늬 4장 배분) 5점 즉시 승리 / 허당(5연속 무획득) 3점 즉시 승리' },
  { name: '뻑(설사)', rule: '첫뻑 +3점 · 2연뻑 +6점 · 3연뻑 +9점 · 누적 3뻑 달성 시 3점 인정 즉시 승리 (뒤집기 중 보너스 패 후 뻑 시 함께 바닥에 둠)' },
];

// 고스톱 족보 및 점수 계산법 안내 모달
export const ScoreGuideModal: React.FC<ScoreGuideModalProps> = ({ onClose }) => (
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
        maxWidth: 700,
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
        <strong style={{ fontSize: 16, color: '#F7CC48' }}>용담 고스톱 족보 및 점수 계산법</strong>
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

      <div style={{ padding: 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <section>
          <h4 style={{ margin: '0 0 8px 0', color: '#FDE68A', fontSize: 14 }}>기본 패 족보</h4>
          <div style={{ display: 'grid', gap: 6 }}>
            {BASIC_SCORES.map((item) => (
              <div
                key={item.title}
                style={{
                  display: 'flex',
                  gap: 10,
                  backgroundColor: '#134430',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                <strong style={{ minWidth: 44, color: '#F7CC48' }}>{item.title}</strong>
                <span style={{ color: '#ECFDF5' }}>{item.desc}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h4 style={{ margin: '0 0 8px 0', color: '#FDE68A', fontSize: 14 }}>점수 배수 · 특수 종료 규칙</h4>
          <div style={{ display: 'grid', gap: 6 }}>
            {SPECIAL_RULES.map((item) => (
              <div
                key={item.name}
                style={{
                  display: 'flex',
                  gap: 10,
                  backgroundColor: '#134430',
                  padding: '8px 12px',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                <strong style={{ minWidth: 96, color: '#F7CC48' }}>{item.name}</strong>
                <span style={{ color: '#ECFDF5' }}>{item.rule}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  </div>
);
