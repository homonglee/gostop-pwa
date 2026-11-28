import React, { useEffect, useRef, useState } from 'react';

interface NicknameModalProps {
  initialNickname: string;
  isFirstSetup: boolean;
  showInstallAction?: boolean;
  onInstallApp?: () => void;
  onConfirm: (nickname: string) => void;
  onClose?: () => void;
}

// 초기 접속 시 또는 변경 시 플레이어 닉네임을 입력받는 모달
export const NicknameModal: React.FC<NicknameModalProps> = ({
  initialNickname,
  isFirstSetup,
  showInstallAction = false,
  onInstallApp,
  onConfirm,
  onClose,
}) => {
  const [value, setValue] = useState(initialNickname);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      setError('사용할 닉네임을 입력해 주세요.');
      return;
    }
    if (trimmed.length > 12) {
      setError('닉네임은 12자 이하로 입력해 주세요.');
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(0, 0, 0, 0.82)',
        zIndex: 60,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <form
        onSubmit={handleSubmit}
        style={{
          backgroundColor: '#0F3828',
          border: '2px solid #F7CC48',
          borderRadius: 14,
          maxWidth: 400,
          width: '100%',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong style={{ fontSize: 18, color: '#F7CC48' }}>
            {isFirstSetup ? '용담 고스톱 시작하기' : '닉네임 변경'}
          </strong>
          {!isFirstSetup && onClose && (
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '4px 10px',
                borderRadius: 6,
                border: '1px solid #4C8E72',
                backgroundColor: '#134430',
                color: '#D1FAE5',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              취소
            </button>
          )}
        </div>

        <p style={{ margin: 0, fontSize: 13, color: '#D1FAE5', lineHeight: 1.5 }}>
          {isFirstSetup
            ? '게임에서 사용할 본인의 닉네임을 입력해 주세요. 입력한 닉네임은 자동 저장됩니다.'
            : '새로 사용할 닉네임을 입력해 주세요 (최대 12자).'}
        </p>

        <input
          ref={inputRef}
          type="text"
          value={value}
          maxLength={12}
          placeholder="예: 용담타짜"
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError('');
          }}
          style={{
            padding: '10px 12px',
            borderRadius: 8,
            border: '1.5px solid #4C8E72',
            backgroundColor: '#0A291D',
            color: '#FFFFFF',
            fontSize: 15,
            fontWeight: 700,
            outline: 'none',
          }}
        />

        {error && <div style={{ fontSize: 12, color: '#FCA5A5', fontWeight: 600 }}>{error}</div>}

        <button
          type="submit"
          style={{
            padding: '10px 16px',
            borderRadius: 8,
            border: 'none',
            backgroundColor: '#F7CC48',
            color: '#111827',
            fontWeight: 800,
            fontSize: 15,
            cursor: 'pointer',
            marginTop: 4,
          }}
        >
          {isFirstSetup ? '닉네임 설정 후 시작' : '변경 저장'}
        </button>

        {isFirstSetup && showInstallAction && onInstallApp && (
          <div
            style={{
              marginTop: 4,
              paddingTop: 10,
              borderTop: '1px solid rgba(76, 142, 114, 0.45)',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12, color: '#A7F3D0', lineHeight: 1.45 }}>
              인터넷 없이도 바로 실행하려면 기기에 앱을 설치해 두세요.
            </div>
            <button
              type="button"
              onClick={onInstallApp}
              style={{
                padding: '9px 14px',
                borderRadius: 8,
                border: '1px solid #34D399',
                backgroundColor: '#065F46',
                color: '#ECFDF5',
                fontWeight: 800,
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              앱 설치하기 (오프라인 실행)
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
