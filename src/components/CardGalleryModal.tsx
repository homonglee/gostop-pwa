import React from 'react';
import { getAllCardDefinitions } from '../engine/rules';
import { HwatuCard } from './HwatuCard';

interface CardGalleryModalProps {
  onClose: () => void;
}

const MONTH_TITLES: Record<number, string> = {
  1: '1월 송학',
  2: '2월 매조',
  3: '3월 벚꽃',
  4: '4월 흑싸리',
  5: '5월 난초',
  6: '6월 모란',
  7: '7월 홍싸리',
  8: '8월 공산',
  9: '9월 국준',
  10: '10월 단풍',
  11: '11월 오동',
  12: '12월 비',
  0: '보너스 패',
};

// 전체 50장 화투패와 뒷면 디자인을 한눈에 확인하는 도감 모달
export const CardGalleryModal: React.FC<CardGalleryModalProps> = ({ onClose }) => {
  const allCards = getAllCardDefinitions(true);
  const groups = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0];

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
          maxWidth: 1060,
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
          <strong style={{ fontSize: 16, color: '#F7CC48' }}>
            전체 화투패 도감 (48장 + 보너스 3장 + 뒷면)
          </strong>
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

        <div
          style={{
            padding: 16,
            overflowY: 'auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: 12,
          }}
        >
          {groups.map((month) => {
            const cards = allCards.filter((c) => c.month === month);
            return (
              <div
                key={month}
                style={{
                  backgroundColor: '#134430',
                  border: '1px solid #4C8E72',
                  borderRadius: 10,
                  padding: 10,
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 700, color: '#FDE68A', marginBottom: 8 }}>
                  {MONTH_TITLES[month]}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  {cards.map((card) => (
                    <HwatuCard key={card.id} card={card} size="md" />
                  ))}
                  {month === 0 && <HwatuCard faceDown size="md" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
