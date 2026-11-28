import React from 'react';

interface InstallGuideModalProps {
  canDirectPrompt: boolean;
  onTriggerPrompt: () => void;
  onClose: () => void;
}

// 오프라인 실행을 위한 브라우저별 용담 고스톱 PWA 앱 설치 안내 모달
export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({
  canDirectPrompt,
  onTriggerPrompt,
  onClose,
}) => (
  <div
    onClick={onClose}
    style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
      zIndex: 70,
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
        maxWidth: 520,
        width: '100%',
        padding: '20px 22px',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
        boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: 18, color: '#F7CC48' }}>용담 고스톱 앱 설치 안내</strong>
        <button
          onClick={onClose}
          style={{
            padding: '5px 12px',
            borderRadius: 6,
            border: '1px solid #4C8E72',
            backgroundColor: '#134430',
            color: '#FFFFFF',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          닫기 [Esc]
        </button>
      </div>

      <p style={{ margin: 0, fontSize: 13, color: '#D1FAE5', lineHeight: 1.55 }}>
        별도 설치 파일 없이 브라우저에서 한 번만 설치해 두면, 화투 패 52장과 게임 데이터가 기기에 저장되어{' '}
        <strong style={{ color: '#FDE68A' }}>인터넷이 없는 비행기·오프라인 환경</strong>에서도 바로 실행됩니다.
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          style={{
            backgroundColor: 'rgba(10, 41, 29, 0.85)',
            border: '1px solid #4C8E72',
            borderRadius: 10,
            padding: '10px 12px',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: '#FDE68A', marginBottom: 4 }}>
            PC (Chrome / Edge)
          </div>
          <div style={{ fontSize: 12.5, color: '#E5E7EB', lineHeight: 1.55 }}>
            주소창 오른쪽 끝 <strong>설치 아이콘(모니터+화살표)</strong>을 누르거나 우측 상단{' '}
            <strong>⋮ 메뉴 → 앱 / 전송, 저장 및 공유 → 용담 고스톱 설치</strong>를 선택하세요.
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(10, 41, 29, 0.85)',
            border: '1px solid #4C8E72',
            borderRadius: 10,
            padding: '10px 12px',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: '#FDE68A', marginBottom: 4 }}>
            안드로이드 (Chrome / 삼성 인터넷)
          </div>
          <div style={{ fontSize: 12.5, color: '#E5E7EB', lineHeight: 1.55 }}>
            우측 상단 <strong>⋮ 메뉴 → 앱 설치</strong> 또는 <strong>홈 화면에 추가</strong>를 누르세요.
          </div>
        </div>

        <div
          style={{
            backgroundColor: 'rgba(10, 41, 29, 0.85)',
            border: '1px solid #4C8E72',
            borderRadius: 10,
            padding: '10px 12px',
          }}
        >
          <div style={{ fontSize: 13, fontWeight: 800, color: '#FDE68A', marginBottom: 4 }}>
            아이폰 / 아이패드 (Safari)
          </div>
          <div style={{ fontSize: 12.5, color: '#E5E7EB', lineHeight: 1.55 }}>
            <strong>Safari</strong> 브라우저 하단 <strong>공유 버튼(□↑) → 홈 화면에 추가</strong>를 누르세요.
          </div>
        </div>
      </div>

      <div style={{ fontSize: 12, color: '#A7F3D0', lineHeight: 1.5 }}>
        * 시크릿/프라이빗 창에서는 오프라인 캐시와 전적이 유지되지 않으므로 일반 창에서 설치해 주세요.
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
        {canDirectPrompt && (
          <button
            onClick={onTriggerPrompt}
            style={{
              padding: '9px 16px',
              borderRadius: 8,
              border: 'none',
              backgroundColor: '#F7CC48',
              color: '#111827',
              fontWeight: 800,
              fontSize: 14,
              cursor: 'pointer',
            }}
          >
            바로 설치 팝업 열기
          </button>
        )}
        <button
          onClick={onClose}
          style={{
            padding: '9px 16px',
            borderRadius: 8,
            border: '1px solid #4C8E72',
            backgroundColor: '#174E38',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          확인
        </button>
      </div>
    </div>
  </div>
);
