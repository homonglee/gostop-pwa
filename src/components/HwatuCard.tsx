import React from 'react';
import { Card } from '../engine/types';

interface HwatuCardProps {
  card?: Card;
  faceDown?: boolean;
  selected?: boolean;
  highlight?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  onClick?: () => void;
}

const SIZE_MAP = {
  xs: { width: 32, height: 50, pad: 2 },
  sm: { width: 42, height: 64, pad: 2.5 },
  md: { width: 64, height: 98, pad: 3.5 },
  lg: { width: 82, height: 126, pad: 4.5 },
};

export const HwatuCard: React.FC<HwatuCardProps> = ({
  card,
  faceDown = false,
  selected = false,
  highlight = false,
  size = 'md',
  onClick,
}) => {
  const { width, height, pad } = SIZE_MAP[size];
  const isBack = faceDown || !card;
  const baseUrl = import.meta.env.BASE_URL;
  const imgSrc = isBack ? `${baseUrl}cards/back.png` : `${baseUrl}cards/${card.id}.png`;

  return (
    <div
      onClick={onClick}
      title={isBack ? '화투 뒷면' : card.name}
      style={{
        width,
        height,
        padding: pad,
        boxSizing: 'border-box',
        borderRadius: 6,
        backgroundColor: '#D91E18',
        border: highlight
          ? '2.5px solid #F7CC48'
          : selected
          ? '2.5px solid #38BDF8'
          : '1px solid #7F1D1D',
        boxShadow: highlight
          ? '0 0 12px rgba(247, 204, 72, 0.85)'
          : '0 2px 6px rgba(0,0,0,0.4)',
        transform: selected || highlight ? 'translateY(-6px)' : 'none',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
        cursor: onClick ? 'pointer' : 'default',
        position: 'relative',
        overflow: 'hidden',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      <img
        src={imgSrc}
        alt={isBack ? '화투 뒷면' : card.name}
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'fill',
          borderRadius: 2,
          display: 'block',
          backgroundColor: isBack ? '#141414' : '#FFFFFF',
        }}
      />
    </div>
  );
};
