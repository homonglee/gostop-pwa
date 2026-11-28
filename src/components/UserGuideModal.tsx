import React from 'react';
import { APP_VERSION } from '../version';

interface UserGuideModalProps {
  onClose: () => void;
}

const GUIDE_SECTIONS = [
  {
    title: '1. 게임 시작 및 기본 진행',
    items: [
      '최초 접속 시에만 닉네임 입력 창이 표시되며, 저장된 닉네임이 있으면 입력 없이 바로 진행하고 상단 [변경] 버튼으로 언제든 수정할 수 있습니다.',
      '2인 새판(각 10장 · 바닥 8장 · 목표 7점) 또는 3인 새판(각 7장 · 바닥 6장 · 목표 3점)을 선택해 플레이합니다.',
      '첫 판은 플레이어가 선이며, 다음 판부터는 직전 라운드 승자가 선이 됩니다.',
      '라운드 종료 후 [계속 하기]를 누르면 다음 판으로 이어지고, [나가기]를 누르면 대기실로 이동해 전적·자산을 확인하거나 모드를 다시 고를 수 있습니다.',
      '내 턴에 바닥과 무늬(월)가 맞는 패는 노란 테두리로 표시되며, 패를 클릭해 내면 자동으로 덱 맨 위 패 1장이 뒤집힙니다.',
    ],
  },
  {
    title: '2. 키보드 단축키 및 시간 제한',
    items: [
      '바닥 패 2장 선택 시 10초 노란색 제한시간 바가 표시되며, 마우스 클릭 또는 키보드 [1], [2] 키로 선택할 수 있습니다 (시간 초과 시 1번 자동 선택).',
      '고 / 스톱, 흔들기 여부, 9월 국준 쌍피/열끗 선택 창에서도 마우스 클릭 또는 키보드 [1], [2] 키를 사용할 수 있습니다.',
      '폭탄으로 생긴 [뒤집] 패는 내 턴에 해당 뒷면 패를 클릭하거나 [Space] 키로 뒤집을 수 있습니다.',
      '열려 있는 모든 안내 모달은 [Esc] 키 또는 닫기 버튼으로 닫을 수 있습니다.',
    ],
  },
  {
    title: '3. 51장 덱 · 보너스 패 · 특수 규칙',
    items: [
      '1~12월 48장과 보너스 패 3장(투 피·쓰리피·플러스피) 총 51장으로 진행됩니다.',
      '뒤집기 중 보너스 패가 나오면 한 번 더 뒤집으며, 해당 턴에 뻑(설사)이 나면 보너스 패도 바닥에 함께 놓입니다.',
      '9월 국준을 획득하면 열끗(1장)으로 쓸지 쌍피(피 2장)로 쓸지 직접 선택할 수 있습니다.',
      '첫뻑(+3점)·2연뻑(+6점)·3연뻑(+9점)·누적 3뻑 승리, 첫따닥(+3점), 자뻑, 판쓸이, 쪽, 총통(5점), 허당(5연속 무획득 3점), 나가리(다음 판 2배)를 지원합니다.',
    ],
  },
  {
    title: '4. 머니(원) · 등급 · 보험 · 봉사하기 미션',
    items: [
      '상단 [판돈] 선택기에서 점당 1천원~500만원까지 판돈을 조절할 수 있으며, 보유 머니+적립 보험금 합산으로 하수~신 10단계 등급이 결정됩니다.',
      '보유 머니가 100만원·300만원·1,000만원·3,000만원·1억원에 도달하면 등급 보험이 자동 적립되며, 머니가 부족할 때 높은 등급 보험부터 차례로 수령할 수 있습니다.',
      '보유한 보험이 없고 머니가 1만원 미만으로 떨어지면 [봉사하기 미션]을 완료하고 봉사 내용을 기록해야 [오링 무료충전 (+5만원)] 버튼이 활성화됩니다.',
      '완료한 봉사 내역은 날짜와 함께 [봉사 기록]에 저장되며, 모든 자산·전적·기록은 현재 브라우저에 자동 저장됩니다.',
    ],
  },
  {
    title: '5. 상단 도구 메뉴 안내',
    items: [
      '[2인 새판] / [3인 새판]: 상단 맨 앞에서 인원(2·3인)을 선택해 즉시 새 판 시작',
      '[사용설명서]: 용담 고스톱의 전체 조작법 및 시스템 설명',
      '[봉사 기록]: 날짜별 완료한 봉사 내역 조회 및 오링 시 봉사하기 미션 진행',
      '[등급/보험표]: 10단계 머니·내공 등급 기준 및 등급 보험 가입/수령 현황 확인',
      '[족보/점수표]: 광·열끗·띠·피 기본 점수와 고·박·특수 종료 배수 확인',
      '[패 도감]: 1~12월 48장 + 보너스 3장 + 뒷면 전체 화투패 디자인 확인',
      '[앱 설치하기]: 인터넷 없이 오프라인에서도 실행할 수 있도록 바탕화면·홈 화면에 PWA 앱 설치',
      '[← 아카이브 홈]: 상단 맨 마지막 버튼으로 앱 아카이브 목록으로 이동',
    ],
  },
];

// 용담 고스톱 전체 조작법 및 기능 안내 사용설명서 모달
export const UserGuideModal: React.FC<UserGuideModalProps> = ({ onClose }) => (
  <div
    onClick={onClose}
    style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.8)',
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
        maxWidth: 740,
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
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <strong style={{ fontSize: 16, color: '#F7CC48' }}>용담 고스톱 사용설명서</strong>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              padding: '2px 7px',
              borderRadius: 999,
              backgroundColor: '#134430',
              border: '1px solid #4C8E72',
              color: '#A7F3D0',
            }}
          >
            {APP_VERSION}
          </span>
        </div>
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
        {GUIDE_SECTIONS.map((sec) => (
          <section
            key={sec.title}
            style={{
              backgroundColor: '#134430',
              border: '1px solid #356B54',
              borderRadius: 10,
              padding: '12px 14px',
            }}
          >
            <h4 style={{ margin: '0 0 8px 0', color: '#F7CC48', fontSize: 14 }}>{sec.title}</h4>
            <ul
              style={{
                margin: 0,
                paddingLeft: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
                fontSize: 13,
                color: '#ECFDF5',
                lineHeight: 1.5,
              }}
            >
              {sec.items.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  </div>
);
