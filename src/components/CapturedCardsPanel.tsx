import React from 'react';
import { Card } from '../engine/types';
import { HwatuCard } from './HwatuCard';

interface CapturedCardsPanelProps {
  cards: Card[];
  cardSize?: 'xs' | 'sm';
  gukjinAsPi?: boolean | null;
}

const CARD_DIMS = {
  xs: { width: 32, height: 50, overlap: -14 },
  sm: { width: 42, height: 64, overlap: -16 },
};

// 나와 AI가 획득한 패를 광·열끗·띠·피별로 구분해 실제 화투 이미지로 표시하는 패널
export const CapturedCardsPanel: React.FC<CapturedCardsPanelProps> = ({
  cards,
  cardSize = 'xs',
  gukjinAsPi = false,
}) => {
  const useGukjinAsPi = gukjinAsPi === true;
  const kwangs = cards.filter((c) => c.type === 'kwang');
  const animals = cards.filter((c) => c.type === 'animal' && !(useGukjinAsPi && c.isGukjin));
  const ribbons = cards.filter((c) => c.type === 'ribbon');
  const pis = cards.filter(
    (c) => c.type === 'pi' || c.type === 'bonus' || (useGukjinAsPi && c.isGukjin)
  );
  const piTotal =
    pis.reduce((sum, c) => sum + c.piValue, 0) +
    (useGukjinAsPi && pis.some((c) => c.isGukjin) ? 2 : 0);

  const groups = [
    { key: 'kwang', label: '광', short: '광', countText: `${kwangs.length}`, items: kwangs },
    { key: 'animal', label: '열끗', short: '열', countText: `${animals.length}`, items: animals },
    { key: 'ribbon', label: '띠', short: '띠', countText: `${ribbons.length}`, items: ribbons },
    { key: 'pi', label: '피', short: '피', countText: `${piTotal}`, items: pis },
  ];

  const { width, height, overlap } = CARD_DIMS[cardSize];

  return (
    <div
      style={{
        display: 'flex',
        gap: 8,
        flexWrap: 'wrap',
        alignItems: 'flex-start',
      }}
    >
      {groups.map((group) => (
        <div
          key={group.key}
          style={{
            backgroundColor: 'rgba(0, 0, 0, 0.24)',
            border: '1px solid rgba(76, 142, 114, 0.55)',
            borderRadius: 8,
            padding: cardSize === 'xs' ? '4px 6px' : '6px 8px',
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: group.items.length > 0 ? '#FDE68A' : '#A7F3D0',
              display: 'flex',
              justifyContent: 'space-between',
              gap: 6,
            }}
          >
            <span>{group.label}</span>
            <span>{group.countText}</span>
          </div>

          {group.items.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center' }}>
              {group.items.map((card, idx) => (
                <div
                  key={card.id}
                  style={{
                    marginLeft: idx === 0 ? 0 : overlap,
                    zIndex: idx,
                  }}
                >
                  <HwatuCard card={card} size={cardSize} />
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                width,
                height,
                borderRadius: 5,
                border: '1px dashed rgba(167, 243, 208, 0.28)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 11,
                color: 'rgba(167, 243, 208, 0.4)',
                userSelect: 'none',
              }}
            >
              {group.short}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};
