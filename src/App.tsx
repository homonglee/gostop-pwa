import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CapturedCardsPanel } from './components/CapturedCardsPanel';
import { CardGalleryModal } from './components/CardGalleryModal';
import { GradeInsuranceModal } from './components/GradeInsuranceModal';
import { HwatuCard } from './components/HwatuCard';
import { InstallGuideModal } from './components/InstallGuideModal';
import { NicknameModal } from './components/NicknameModal';
import { ScoreGuideModal } from './components/ScoreGuideModal';
import { UserGuideModal } from './components/UserGuideModal';
import { VolunteerModal } from './components/VolunteerModal';
import { APP_VERSION } from './version';
import { chooseAICard, decideAIGoOrStop } from './engine/aiBot';
import {
  FREE_RECHARGE_AMOUNT,
  INITIAL_MONEY,
  INITIAL_NAEGONG,
  PlayerEconomy,
  STAKE_OPTIONS,
  applyAutoInsurance,
  claimHighestInsurance,
  formatVolunteerDate,
  formatWon,
  getClaimableInsurance,
  getGradeByAssets,
  getSavedInsuranceTotal,
} from './engine/economy';
import {
  chooseFieldMatch,
  decideGoOrStop,
  decideGukjin,
  decideShake,
  initGame,
  playBombFlip,
  playHandCard,
} from './engine/stateMachine';
import { Card, GameState, PlayerCount } from './engine/types';

interface RoundEconomySummary {
  moneyDelta: number;
  naegongDelta: number;
  promotedFrom: string | null;
  promotedTo: string | null;
  newInsurances: string[];
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isStandaloneApp(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || Boolean(nav.standalone);
}

const STORAGE_KEY = 'offline_gostop_economy_v1';
const LEGACY_KEY = 'offline_gostop_record_v1';
const NICKNAME_STORAGE_KEY = 'yongdam_gostop_nickname_v1'; // 닉네임 영구 보관 전용 키
const MATCH_TIME_LIMIT_MS = 10000; // 패 선택 제한 시간 (10초)

function getPlayerNames(count: PlayerCount, nickname: string): string[] {
  const myName = nickname.trim() || '플레이어';
  return count === 2 ? [myName, 'AI 타짜'] : [myName, 'AI 좌청룡', 'AI 우백호'];
}

function loadInitialEconomy(): PlayerEconomy {
  let fallbackNickname = '';
  try {
    fallbackNickname = (localStorage.getItem(NICKNAME_STORAGE_KEY) || '').trim();
  } catch {
    // 저장소 읽기 실패 시 무시
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      const resolvedNickname =
        typeof parsed.nickname === 'string' && parsed.nickname.trim()
          ? parsed.nickname.trim()
          : fallbackNickname;
      if (resolvedNickname && resolvedNickname !== fallbackNickname) {
        try {
          localStorage.setItem(NICKNAME_STORAGE_KEY, resolvedNickname);
        } catch {
          // 저장소 쓰기 오류 무시
        }
      }
      return {
        nickname: resolvedNickname,
        wins: Number(parsed.wins) || 0,
        losses: Number(parsed.losses) || 0,
        totalPoints: Number(parsed.totalPoints) || 0,
        money: typeof parsed.money === 'number' ? parsed.money : INITIAL_MONEY,
        naegong: typeof parsed.naegong === 'number' ? parsed.naegong : INITIAL_NAEGONG,
        insurances: Array.isArray(parsed.insurances) ? parsed.insurances : [],
        pointStake: typeof parsed.pointStake === 'number' ? parsed.pointStake : 10_000,
        volunteerReadyForRecharge: Boolean(parsed.volunteerReadyForRecharge),
        volunteerLogs: Array.isArray(parsed.volunteerLogs) ? parsed.volunteerLogs : [],
      };
    }
    const legacy = localStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const parsed = JSON.parse(legacy);
      const legacyNickname =
        typeof parsed.nickname === 'string' && parsed.nickname.trim()
          ? parsed.nickname.trim()
          : fallbackNickname;
      return {
        nickname: legacyNickname,
        wins: Number(parsed.wins) || 0,
        losses: 0,
        totalPoints: Number(parsed.totalPoints) || 0,
        money: INITIAL_MONEY,
        naegong: INITIAL_NAEGONG,
        insurances: [],
        pointStake: 10_000,
        volunteerReadyForRecharge: false,
        volunteerLogs: [],
      };
    }
  } catch {
    // 저장소 읽기 실패 시 기본값 사용
  }
  return {
    nickname: fallbackNickname,
    wins: 0,
    losses: 0,
    totalPoints: 0,
    money: INITIAL_MONEY,
    naegong: INITIAL_NAEGONG,
    insurances: [],
    pointStake: 10_000,
    volunteerReadyForRecharge: false,
    volunteerLogs: [],
  };
}

export function App() {
  const [economy, setEconomy] = useState<PlayerEconomy>(loadInitialEconomy);
  const [playerCount, setPlayerCount] = useState<PlayerCount>(2);
  const [roundId, setRoundId] = useState<number>(1);
  const [game, setGame] = useState<GameState>(() =>
    initGame(2, getPlayerNames(2, economy.nickname), 0, 1)
  );
  const [roundSummary, setRoundSummary] = useState<RoundEconomySummary | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [showGallery, setShowGallery] = useState<boolean>(false);
  const [showGuide, setShowGuide] = useState<boolean>(false);
  const [showGradeModal, setShowGradeModal] = useState<boolean>(false);
  const [showVolunteerModal, setShowVolunteerModal] = useState<boolean>(false);
  const [showUserGuide, setShowUserGuide] = useState<boolean>(false);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isAppInstalled, setIsAppInstalled] = useState<boolean>(isStandaloneApp);
  const [editingNickname, setEditingNickname] = useState<boolean>(false);
  const [matchTimeLeftMs, setMatchTimeLeftMs] = useState<number>(MATCH_TIME_LIMIT_MS);
  const [screenMode, setScreenMode] = useState<'playing' | 'lobby'>('playing');

  const isFirstNicknameSetup = economy.nickname.trim().length === 0;
  const isNicknameModalOpen = isFirstNicknameSetup || editingNickname;

  const settledRoundRef = useRef<number>(0);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // PWA 설치 프롬프트 및 설치 완료 상태 감지
  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const syncStandalone = () => setIsAppInstalled(isStandaloneApp());
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsAppInstalled(true);
      setDeferredInstallPrompt(null);
      setShowInstallModal(false);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    media.addEventListener('change', syncStandalone);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      media.removeEventListener('change', syncStandalone);
    };
  }, []);

  const handleInstallApp = useCallback(async () => {
    if (deferredInstallPrompt) {
      try {
        await deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        setDeferredInstallPrompt(null);
        if (choice.outcome === 'accepted') {
          setIsAppInstalled(true);
          setShowInstallModal(false);
          return;
        }
      } catch {
        // 직접 프롬프트 실패 시 설치 안내 모달 표시
      }
    }
    setShowInstallModal(true);
  }, [deferredInstallPrompt]);

  const updateEconomy = useCallback((updater: (prev: PlayerEconomy) => PlayerEconomy) => {
    setEconomy((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // 저장소 쓰기 오류 무시
      }
      return next;
    });
  }, []);

  const startNewGame = useCallback(
    (count: PlayerCount, starterIndex = 0, nagariMult = 1) => {
      setScreenMode('playing');
      setPlayerCount(count);
      setRoundSummary(null);
      setRoundId((r) => r + 1);
      setGame(initGame(count, getPlayerNames(count, economy.nickname), starterIndex, nagariMult));
    },
    [economy.nickname]
  );

  // 라운드 종료 후 대기실(로비) 화면으로 나가기
  const exitToLobby = useCallback(() => {
    setScreenMode('lobby');
  }, []);

  // 닉네임 확정/변경 시 저장하고 현재 진행 중인 판에도 즉시 반영
  const handleConfirmNickname = useCallback(
    (newNickname: string) => {
      const trimmed = newNickname.trim();
      try {
        localStorage.setItem(NICKNAME_STORAGE_KEY, trimmed);
      } catch {
        // 저장소 쓰기 오류 무시
      }
      updateEconomy((prev) => ({ ...prev, nickname: trimmed }));
      setGame((prev) => ({
        ...prev,
        players: prev.players.map((p, idx) => (idx === 0 ? { ...p, name: trimmed } : p)),
        events:
          prev.startingTurnIndex === 0 &&
          prev.events.length === 1 &&
          prev.events[0].includes('님이 선입니다')
            ? [
                `${trimmed}님이 선입니다.${
                  prev.nagariMultiplier > 1 ? ` (나가리 ${prev.nagariMultiplier}배 적용)` : ''
                }`,
              ]
            : prev.events,
      }));
      setEditingNickname(false);
    },
    [updateEconomy]
  );

  // 다음 판 시작 시 직전 승자가 선이 되며, 나가리였다면 다음 판 2배 적용
  const startNextRound = useCallback(() => {
    const isNagari = !game.winnerId;
    const nextNagari = isNagari ? game.nagariMultiplier * 2 : 1;
    const winnerIdx = game.winnerId
      ? game.players.findIndex((p) => p.id === game.winnerId)
      : game.startingTurnIndex;
    startNewGame(playerCount, winnerIdx >= 0 ? winnerIdx : 0, nextNagari);
  }, [game.winnerId, game.players, game.startingTurnIndex, game.nagariMultiplier, playerCount, startNewGame]);

  // AI 턴 자동 진행
  useEffect(() => {
    if (game.phase === 'ROUND_END') return;

    const currentPlayer = game.players[game.turnIndex];
    if (!currentPlayer.isAI) return;

    const timer = setTimeout(() => {
      setGame((prev) => {
        const ai = prev.players[prev.turnIndex];
        if (!ai || !ai.isAI) return prev;

        if (prev.phase === 'PLAY_HAND') {
          if (ai.bombTokens > 0 && ai.hand.length === 0) {
            return playBombFlip(prev);
          }
          if (ai.hand.length > 0) {
            const chosenId = chooseAICard(prev);
            return playHandCard(prev, chosenId);
          }
          if (ai.bombTokens > 0) {
            return playBombFlip(prev);
          }
          return prev;
        }
        if (
          (prev.phase === 'CHOOSE_FIELD_MATCH' || prev.phase === 'CHOOSE_DECK_MATCH') &&
          prev.pendingOptions.length > 0
        ) {
          return chooseFieldMatch(prev, prev.pendingOptions[0].id);
        }
        if (prev.phase === 'GO_STOP_DECISION') {
          const decision = decideAIGoOrStop(prev);
          return decideGoOrStop(prev, decision);
        }
        return prev;
      });
    }, 650);

    return () => clearTimeout(timer);
  }, [game]);

  // 라운드 종료 시 머니(원)·내공·자동 보험 적립 정산 (라운드당 1회만 실행)
  useEffect(() => {
    if (game.phase !== 'ROUND_END') return;
    if (settledRoundRef.current === roundId) return;
    settledRoundRef.current = roundId;

    const winner = game.winnerId ? game.players.find((p) => p.id === game.winnerId) : null;
    if (!winner) {
      setRoundSummary({
        moneyDelta: 0,
        naegongDelta: 0,
        promotedFrom: null,
        promotedTo: null,
        newInsurances: [],
      });
      return;
    }

    updateEconomy((prev) => {
      const beforeGrade = getGradeByAssets(prev.money, prev.insurances);

      if (!winner.isAI) {
        // 내가 승리한 경우
        const wonMoney = winner.score * prev.pointStake;
        const naegongGain = Math.min(45, 10 + winner.score);
        const autoRes = applyAutoInsurance(prev.money + wonMoney, prev.insurances);
        const afterGrade = getGradeByAssets(autoRes.money, autoRes.insurances);

        setRoundSummary({
          moneyDelta: wonMoney,
          naegongDelta: naegongGain,
          promotedFrom: beforeGrade.id !== afterGrade.id ? beforeGrade.name : null,
          promotedTo: beforeGrade.id !== afterGrade.id ? afterGrade.name : null,
          newInsurances: autoRes.newlyAdded.map((t) => `${t.name}(${formatWon(t.premium)})`),
        });

        return {
          ...prev,
          wins: prev.wins + 1,
          totalPoints: prev.totalPoints + winner.score,
          money: autoRes.money,
          naegong: prev.naegong + naegongGain,
          insurances: autoRes.insurances,
        };
      }

      // 내가 패배한 경우
      const myShare =
        game.loserPayouts.find((l) => l.playerId === 'player-0')?.amount ?? winner.score;
      const rawLoss = myShare * prev.pointStake;
      const actualLoss = Math.min(prev.money, rawLoss);
      const naegongDrop = -Math.min(25, Math.max(5, myShare));
      const nextMoney = prev.money - actualLoss;
      const afterGrade = getGradeByAssets(nextMoney, prev.insurances);

      setRoundSummary({
        moneyDelta: -actualLoss,
        naegongDelta: naegongDrop,
        promotedFrom: beforeGrade.id !== afterGrade.id ? beforeGrade.name : null,
        promotedTo: beforeGrade.id !== afterGrade.id ? afterGrade.name : null,
        newInsurances: [],
      });

      return {
        ...prev,
        losses: prev.losses + 1,
        money: nextMoney,
        naegong: Math.max(1000, prev.naegong + naegongDrop),
      };
    });
  }, [game.phase, game.winnerId, game.players, game.loserPayouts, roundId, updateEconomy]);

  // 보험금 받기
  const handleClaimInsurance = useCallback(() => {
    updateEconomy((prev) => {
      const res = claimHighestInsurance(prev.money, prev.insurances);
      if (!res.claimed) return prev;
      return {
        ...prev,
        money: res.money,
        insurances: res.insurances,
      };
    });
  }, [updateEconomy]);

  // 봉사 완료 등록: 날짜와 내용을 기록에 남기고 오링 무료충전 버튼 활성화
  const handleCompleteVolunteer = useCallback(
    (content: string) => {
      const newLog = {
        id: `vol-${Date.now()}`,
        date: formatVolunteerDate(),
        content,
      };
      updateEconomy((prev) => ({
        ...prev,
        volunteerReadyForRecharge: true,
        volunteerLogs: [newLog, ...prev.volunteerLogs],
      }));
    },
    [updateEconomy]
  );

  // 무료충전 (가입된 보험이 없고 1만원 미만이며 봉사 미션을 완료했을 때)
  const handleFreeRecharge = useCallback(() => {
    updateEconomy((prev) => {
      if (prev.insurances.length > 0 || prev.money >= 10_000 || !prev.volunteerReadyForRecharge) {
        return prev;
      }
      return {
        ...prev,
        money: prev.money + FREE_RECHARGE_AMOUNT,
        volunteerReadyForRecharge: false,
      };
    });
    setShowVolunteerModal(false);
  }, [updateEconomy]);

  const human = game.players[0];
  const opponents = game.players.slice(1);
  const isMyTurn = game.turnIndex === 0;
  const fieldCards: Card[] = Object.values(game.field).flat();
  const isChoosingMatch =
    isMyTurn && (game.phase === 'CHOOSE_FIELD_MATCH' || game.phase === 'CHOOSE_DECK_MATCH');

  const currentGrade = getGradeByAssets(economy.money, economy.insurances);
  const savedInsuranceTotal = getSavedInsuranceTotal(economy.insurances);
  const claimableInsurance = getClaimableInsurance(economy.money, economy.insurances);
  const needsVolunteerMission = economy.insurances.length === 0 && economy.money < 10_000;
  const canFreeRecharge = needsVolunteerMission && economy.volunteerReadyForRecharge;

  // 패 선택 제한시간 타이머 (노란색 막대그래프)
  useEffect(() => {
    if (!isChoosingMatch) {
      setMatchTimeLeftMs(MATCH_TIME_LIMIT_MS);
      return;
    }

    setMatchTimeLeftMs(MATCH_TIME_LIMIT_MS);
    const start = Date.now();
    const interval = setInterval(() => {
      const elapsed = Date.now() - start;
      const remain = Math.max(0, MATCH_TIME_LIMIT_MS - elapsed);
      setMatchTimeLeftMs(remain);

      if (remain === 0) {
        clearInterval(interval);
        setGame((prev) => {
          if (
            prev.turnIndex === 0 &&
            (prev.phase === 'CHOOSE_FIELD_MATCH' || prev.phase === 'CHOOSE_DECK_MATCH') &&
            prev.pendingOptions.length > 0
          ) {
            return chooseFieldMatch(prev, prev.pendingOptions[0].id);
          }
          return prev;
        });
      }
    }, 50);

    return () => clearInterval(interval);
  }, [isChoosingMatch, game.pendingCard?.id]);

  // 키보드 단축키 지원 (숫자키 1, 2 / 스페이스바 / Esc)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showInstallModal) {
        if (e.key === 'Escape') {
          setShowInstallModal(false);
        }
        return;
      }
      if (isNicknameModalOpen) {
        if (e.key === 'Escape' && !isFirstNicknameSetup) {
          setEditingNickname(false);
        }
        return;
      }
      if (showGallery || showGuide || showGradeModal || showVolunteerModal || showUserGuide) {
        if (e.key === 'Escape') {
          setShowGallery(false);
          setShowGuide(false);
          setShowGradeModal(false);
          setShowVolunteerModal(false);
          setShowUserGuide(false);
        }
        return;
      }
      if (!isMyTurn) return;

      if (e.key === '1' || e.key === '2') {
        const idx = e.key === '1' ? 0 : 1;

        if (game.phase === 'CHOOSE_FIELD_MATCH' || game.phase === 'CHOOSE_DECK_MATCH') {
          const opt = game.pendingOptions[idx];
          if (opt) {
            e.preventDefault();
            setGame((prev) => chooseFieldMatch(prev, opt.id));
          }
        } else if (game.phase === 'GO_STOP_DECISION') {
          e.preventDefault();
          setGame((prev) => decideGoOrStop(prev, idx === 0 ? 'GO' : 'STOP'));
        } else if (game.phase === 'SHAKE_DECISION') {
          e.preventDefault();
          setGame((prev) => decideShake(prev, idx === 0));
        } else if (game.phase === 'GUKJIN_DECISION') {
          e.preventDefault();
          setGame((prev) => decideGukjin(prev, idx === 0));
        }
      } else if (e.code === 'Space' && game.phase === 'PLAY_HAND' && human.bombTokens > 0) {
        e.preventDefault();
        setGame((prev) => playBombFlip(prev));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isMyTurn,
    game.phase,
    game.pendingOptions,
    human.bombTokens,
    showGallery,
    showGuide,
    showGradeModal,
    showVolunteerModal,
    showUserGuide,
    showInstallModal,
    isNicknameModalOpen,
    isFirstNicknameSetup,
  ]);

  const timeProgressPercent = Math.round((matchTimeLeftMs / MATCH_TIME_LIMIT_MS) * 100);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#174E38',
        color: '#F9FAFB',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '12px 16px',
      }}
    >
      <header
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
          backgroundColor: '#0F3828',
          padding: '10px 14px',
          borderRadius: 10,
          border: '1px solid #4C8E72',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: 17, color: '#F7CC48' }}>용담 고스톱</strong>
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
            <span
              style={{
                fontSize: 12,
                padding: '2px 8px',
                borderRadius: 999,
                backgroundColor: isOnline ? '#065F46' : '#92400E',
                color: '#FEF3C7',
              }}
            >
              {isOnline ? '온라인 캐싱됨' : '오프라인 모드 실행 중'}
            </span>
            {game.nagariMultiplier > 1 && (
              <span
                style={{
                  fontSize: 12,
                  padding: '2px 8px',
                  borderRadius: 999,
                  backgroundColor: '#B91C1C',
                  color: '#FEF08A',
                  fontWeight: 800,
                }}
              >
                나가리 x{game.nagariMultiplier}배
              </span>
            )}
            <span style={{ fontSize: 13, color: '#D1FAE5' }}>
              {screenMode === 'playing' ? (
                <>
                  목표: <strong>{game.targetScore}점</strong> | 남은 더미: <strong>{game.deck.length}장</strong> | 선:{' '}
                  <strong>{game.players[game.startingTurnIndex]?.name}</strong>
                </>
              ) : (
                <>대기실 · 2인/3인 모드를 선택해 새 판을 시작하세요</>
              )}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {([2, 3] as PlayerCount[]).map((cnt, idx) => {
              const isSelected = playerCount === cnt;
              return (
                <button
                  key={cnt}
                  onClick={() => startNewGame(cnt, 0, 1)}
                  style={{
                    padding: '9px 16px',
                    borderRadius: 8,
                    border: isSelected ? '2px solid #FEF08A' : '2px solid #6EE7B7',
                    fontWeight: 800,
                    fontSize: 15,
                    cursor: 'pointer',
                    backgroundColor: isSelected ? '#F7CC48' : '#1E7A56',
                    color: isSelected ? '#111827' : '#FFFFFF',
                    boxShadow: isSelected
                      ? '0 2px 10px rgba(247, 204, 72, 0.35)'
                      : '0 2px 6px rgba(0, 0, 0, 0.25)',
                    marginRight: idx === 1 ? 4 : 0,
                  }}
                >
                  {cnt}인 새판
                </button>
              );
            })}
            <button
              onClick={() => setShowUserGuide(true)}
              style={{
                padding: '6px 11px',
                borderRadius: 6,
                border: '1px solid #4C8E72',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                backgroundColor: '#134430',
                color: '#FFFFFF',
              }}
            >
              사용설명서
            </button>
            <button
              onClick={() => setShowVolunteerModal(true)}
              style={{
                padding: '6px 11px',
                borderRadius: 6,
                border: '1px solid #4C8E72',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                backgroundColor: '#134430',
                color: '#A7F3D0',
              }}
            >
              봉사 기록 ({economy.volunteerLogs.length})
            </button>
            <button
              onClick={() => setShowGradeModal(true)}
              style={{
                padding: '6px 11px',
                borderRadius: 6,
                border: '1px solid #F7CC48',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                backgroundColor: '#134430',
                color: '#F7CC48',
              }}
            >
              등급/보험표
            </button>
            <button
              onClick={() => setShowGuide(true)}
              style={{
                padding: '6px 11px',
                borderRadius: 6,
                border: '1px solid #4C8E72',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                backgroundColor: '#134430',
                color: '#D1FAE5',
              }}
            >
              족보/점수표
            </button>
            <button
              onClick={() => setShowGallery(true)}
              style={{
                padding: '6px 11px',
                borderRadius: 6,
                border: '1px solid #4C8E72',
                fontWeight: 700,
                fontSize: 13,
                cursor: 'pointer',
                backgroundColor: '#134430',
                color: '#FDE68A',
              }}
            >
              패 도감
            </button>
            {!isAppInstalled && (
              <button
                onClick={handleInstallApp}
                style={{
                  padding: '6px 11px',
                  borderRadius: 6,
                  border: '1px solid #34D399',
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: 'pointer',
                  backgroundColor: '#065F46',
                  color: '#ECFDF5',
                }}
              >
                앱 설치하기
              </button>
            )}
            <a
              id="archiveHomeLink"
              href="https://homong-app.com/"
              target="_top"
              style={{
                padding: '6px 11px',
                borderRadius: 6,
                border: '1px solid #4C8E72',
                fontWeight: 700,
                backgroundColor: '#0A291D',
                color: '#FDE68A',
                textDecoration: 'none',
                fontSize: 13,
              }}
            >
              ← 아카이브 홈
            </a>
          </div>
        </div>

        {/* 머니(원)·등급·내공·등급 보험 상태 바 */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            paddingTop: 6,
            borderTop: '1px solid rgba(76, 142, 114, 0.45)',
            fontSize: 13,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <span
              style={{
                padding: '2px 10px',
                borderRadius: 999,
                backgroundColor: '#0A291D',
                border: `1.5px solid ${currentGrade.color}`,
                color: currentGrade.color,
                fontWeight: 800,
              }}
            >
              등급: {currentGrade.name}
            </span>
            <span>
              닉네임: <strong style={{ color: '#FFFFFF' }}>{human.name}</strong>
              <button
                onClick={() => setEditingNickname(true)}
                style={{
                  marginLeft: 6,
                  padding: '2px 7px',
                  borderRadius: 4,
                  border: '1px solid #4C8E72',
                  backgroundColor: '#134430',
                  color: '#A7F3D0',
                  fontSize: 11,
                  cursor: 'pointer',
                }}
              >
                변경
              </button>
            </span>
            <span>
              보유 머니: <strong style={{ color: '#F7CC48' }}>{formatWon(economy.money)}</strong>
            </span>
            <span style={{ color: '#D1FAE5' }}>
              적립 보험: <strong>{formatWon(savedInsuranceTotal)}</strong>
              {economy.insurances.length > 0 && ` (${economy.insurances.length}건)`}
            </span>
            <span style={{ color: '#A7F3D0' }}>
              내공: <strong>{economy.naegong.toLocaleString()}</strong>
            </span>
            <span style={{ color: '#FDE68A', fontSize: 12 }}>
              ({economy.wins}승 {economy.losses}패 · 누적 {economy.totalPoints}점)
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#D1FAE5' }}>
              판돈:
              <select
                value={economy.pointStake}
                onChange={(e) => {
                  const nextStake = Number(e.target.value);
                  updateEconomy((prev) => ({ ...prev, pointStake: nextStake }));
                }}
                style={{
                  backgroundColor: '#134430',
                  color: '#F7CC48',
                  border: '1px solid #4C8E72',
                  borderRadius: 6,
                  padding: '3px 8px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {STAKE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            {claimableInsurance && (
              <button
                onClick={handleClaimInsurance}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#F7CC48',
                  color: '#111827',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                {claimableInsurance.name} 받기 (+{formatWon(claimableInsurance.premium)})
              </button>
            )}

            {needsVolunteerMission && !economy.volunteerReadyForRecharge && (
              <button
                onClick={() => setShowVolunteerModal(true)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#F59E0B',
                  color: '#111827',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                봉사하기 미션
              </button>
            )}

            {canFreeRecharge && (
              <button
                onClick={handleFreeRecharge}
                style={{
                  padding: '4px 10px',
                  borderRadius: 6,
                  border: 'none',
                  backgroundColor: '#10B981',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: 12,
                  cursor: 'pointer',
                }}
              >
                오링 무료충전 (+{formatWon(FREE_RECHARGE_AMOUNT)})
              </button>
            )}
          </div>
        </div>
      </header>

      {screenMode === 'playing' ? (
        <>
          <section
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${opponents.length}, minmax(0, 1fr))`,
          gap: 10,
          marginTop: 10,
        }}
      >
        {opponents.map((opp, i) => {
          const actualIdx = i + 1;
          const active = game.turnIndex === actualIdx;
          return (
            <div
              key={opp.id}
              style={{
                backgroundColor: '#103C2B',
                border: active ? '2px solid #F7CC48' : '1px solid #4C8E72',
                borderRadius: 10,
                padding: '8px 12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span>
                  <strong>{opp.name}</strong>
                  {opp.shakeCount > 0 && (
                    <span style={{ marginLeft: 6, fontSize: 11, color: '#FCA5A5' }}>
                      (흔들기 {opp.shakeCount}회)
                    </span>
                  )}
                  {opp.ppukCount > 0 && (
                    <span style={{ marginLeft: 6, fontSize: 11, color: '#FDE68A' }}>
                      (뻑 {opp.ppukCount})
                    </span>
                  )}
                </span>
                <span style={{ color: '#F7CC48', fontWeight: 700 }}>
                  {opp.score}점 {opp.goCount > 0 ? `(${opp.goCount}고)` : ''}
                  {opp.bonusPoints > 0 ? ` +${opp.bonusPoints}` : ''}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap', marginBottom: 8 }}>
                {opp.hand.map((c) => (
                  <HwatuCard key={c.id} faceDown size="xs" />
                ))}
                {Array.from({ length: opp.bombTokens }).map((_, idx) => (
                  <div
                    key={`opp-bomb-${idx}`}
                    title="폭탄 뒤집기 패"
                    style={{
                      width: 32,
                      height: 50,
                      borderRadius: 5,
                      border: '1.5px dashed #F7CC48',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 10,
                      color: '#F7CC48',
                    }}
                  >
                    뒤집
                  </div>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 11, color: '#A7F3D0', marginBottom: 4 }}>
                  획득한 패 ({opp.captured.length}장)
                </div>
                <CapturedCardsPanel cards={opp.captured} cardSize="xs" gukjinAsPi={opp.gukjinAsPi} />
              </div>
              {opp.shakenCards.length > 0 && (
                <div style={{ marginTop: 6 }}>
                  <div style={{ fontSize: 11, color: '#FCA5A5', marginBottom: 3 }}>공개된 흔든 패</div>
                  <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                    {opp.shakenCards.map((c) => (
                      <HwatuCard key={`shaken-${c.id}`} card={c} size="xs" />
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </section>

      <main
        style={{
          flex: 1,
          margin: '12px 0',
          backgroundColor: '#134430',
          borderRadius: 14,
          border: '2px solid #4C8E72',
          padding: 16,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          gap: 14,
          minHeight: 220,
        }}
      >
        {game.events.length > 0 && (
          <div
            style={{
              backgroundColor: '#F7CC48',
              color: '#111827',
              fontWeight: 800,
              padding: '6px 16px',
              borderRadius: 999,
              fontSize: 14,
            }}
          >
            {game.events.join(' · ')}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 8,
            maxWidth: 760,
          }}
        >
          {fieldCards.map((card) => {
            const matchable =
              isMyTurn &&
              game.phase === 'PLAY_HAND' &&
              human.hand.some((h) => h.month === card.month);
            const isPpuk = Boolean(game.ppukMonths[card.month]);
            return (
              <div key={card.id} style={{ position: 'relative' }}>
                <HwatuCard card={card} size="md" highlight={matchable} />
                {isPpuk && (
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 4,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      backgroundColor: 'rgba(185, 28, 28, 0.9)',
                      color: '#FEF08A',
                      fontSize: 10,
                      fontWeight: 800,
                      padding: '1px 5px',
                      borderRadius: 4,
                      pointerEvents: 'none',
                    }}
                  >
                    뻑
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {isChoosingMatch && (
          <OverlayBox
            title={
              game.phase === 'CHOOSE_DECK_MATCH'
                ? '뒤집은 패와 맞는 바닥 패 1장을 선택하세요'
                : '먹을 바닥 패 1장을 선택하세요'
            }
          >
            <div style={{ fontSize: 12, color: '#FDE68A', marginBottom: 8 }}>
              제한시간 {(matchTimeLeftMs / 1000).toFixed(1)}초 · 클릭 또는 숫자키 [1] / [2]
            </div>
            {/* 노란색 막대그래프 제한시간 표시 */}
            <div
              style={{
                width: '100%',
                height: 10,
                backgroundColor: '#062116',
                borderRadius: 999,
                overflow: 'hidden',
                border: '1px solid #4C8E72',
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  width: `${timeProgressPercent}%`,
                  height: '100%',
                  backgroundColor: '#FACC15',
                  transition: 'width 50ms linear',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 4 }}>
              {game.pendingOptions.map((opt, idx) => (
                <div
                  key={opt.id}
                  style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
                >
                  <HwatuCard
                    card={opt}
                    size="lg"
                    highlight
                    onClick={() => setGame((prev) => chooseFieldMatch(prev, opt.id))}
                  />
                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      backgroundColor: '#F7CC48',
                      color: '#111827',
                      padding: '2px 8px',
                      borderRadius: 999,
                    }}
                  >
                    키보드 [{idx + 1}]
                  </span>
                </div>
              ))}
            </div>
          </OverlayBox>
        )}

        {isMyTurn && game.phase === 'SHAKE_DECISION' && game.pendingCard && (
          <OverlayBox title="같은 무늬 3장! 흔들기를 하시겠습니까?">
            <p style={{ fontSize: 13, color: '#D1FAE5', margin: '0 0 12px 0' }}>
              흔들면 패를 공개하는 대신 승리 시 점수가 <strong>2배</strong>가 됩니다.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button onClick={() => setGame((prev) => decideShake(prev, true))} style={primaryBtnStyle}>
                [1] 흔들기 (2배)
              </button>
              <button onClick={() => setGame((prev) => decideShake(prev, false))} style={secondaryBtnStyle}>
                [2] 그냥 내기
              </button>
            </div>
          </OverlayBox>
        )}

        {isMyTurn && game.phase === 'GUKJIN_DECISION' && (
          <OverlayBox title="9월 국준: 열끗을 쌍피로 사용하시겠습니까?">
            <p style={{ fontSize: 13, color: '#D1FAE5', margin: '0 0 12px 0' }}>
              쌍피로 사용하면 피 2장으로 계산되며, 아니오를 선택하면 열끗 1장으로 유지됩니다.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button onClick={() => setGame((prev) => decideGukjin(prev, true))} style={primaryBtnStyle}>
                [1] 예 (쌍피로 사용)
              </button>
              <button onClick={() => setGame((prev) => decideGukjin(prev, false))} style={secondaryBtnStyle}>
                [2] 아니오 (열끗 유지)
              </button>
            </div>
          </OverlayBox>
        )}

        {isMyTurn && game.phase === 'GO_STOP_DECISION' && (
          <OverlayBox title={`현재 ${human.score}점! 고(Go) 하시겠습니까?`}>
            <div style={{ fontSize: 12, color: '#FDE68A', marginBottom: 10 }}>
              클릭 또는 숫자키 [1] 고 / [2] 스톱
            </div>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              <button
                onClick={() => setGame((prev) => decideGoOrStop(prev, 'GO'))}
                style={primaryBtnStyle}
              >
                [1] 고! (GO)
              </button>
              <button
                onClick={() => setGame((prev) => decideGoOrStop(prev, 'STOP'))}
                style={dangerBtnStyle}
              >
                [2] 스톱! (STOP)
              </button>
            </div>
          </OverlayBox>
        )}

        {game.phase === 'ROUND_END' && (
          <OverlayBox title="라운드 종료">
            {game.winnerId ? (
              <div style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
                  승자: {game.players.find((p) => p.id === game.winnerId)?.name} — 최종{' '}
                  {game.players.find((p) => p.id === game.winnerId)?.score}점 ({game.finalMultiplier}배)
                </p>

                {roundSummary && (
                  <div
                    style={{
                      backgroundColor: 'rgba(10, 41, 29, 0.9)',
                      border: '1px solid #4C8E72',
                      borderRadius: 8,
                      padding: '8px 10px',
                      fontSize: 13,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                    }}
                  >
                    <div>
                      머니 정산:{' '}
                      <strong
                        style={{ color: roundSummary.moneyDelta >= 0 ? '#F7CC48' : '#FCA5A5' }}
                      >
                        {roundSummary.moneyDelta >= 0 ? '+' : ''}
                        {formatWon(roundSummary.moneyDelta)}
                      </strong>{' '}
                      (내공 {roundSummary.naegongDelta >= 0 ? '+' : ''}
                      {roundSummary.naegongDelta})
                    </div>
                    {roundSummary.promotedTo && (
                      <div style={{ color: '#34D399', fontWeight: 800 }}>
                        등급 변동: {roundSummary.promotedFrom} → {roundSummary.promotedTo}!
                      </div>
                    )}
                    {roundSummary.newInsurances.length > 0 && (
                      <div style={{ color: '#FDE68A', fontWeight: 700 }}>
                        보험 자동 적립: {roundSummary.newInsurances.join(', ')}
                      </div>
                    )}
                  </div>
                )}

                {game.loserPayouts.length > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 4,
                      fontSize: 12,
                      color: '#D1FAE5',
                      backgroundColor: 'rgba(0,0,0,0.3)',
                      padding: '8px 10px',
                      borderRadius: 8,
                    }}
                  >
                    {game.loserPayouts.map((lp) => {
                      const tags = [
                        lp.isDokbak ? '독박' : '',
                        lp.isPiBak ? '피박' : '',
                        lp.isKwangBak ? '광박' : '',
                      ].filter(Boolean);
                      return (
                        <div key={lp.playerId} style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span>
                            {lp.playerName}
                            {tags.length > 0 ? ` (${tags.join('·')})` : ''}
                          </span>
                          <strong style={{ color: lp.isDokbak ? '#FCA5A5' : '#FDE68A' }}>
                            {lp.amount}점 ({formatWon(lp.amount * economy.pointStake)})
                          </strong>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <p style={{ fontSize: 16, marginBottom: 12 }}>
                나가리(무승부)로 판이 종료되었습니다. 다음 판은 <strong>2배</strong>로 진행됩니다!
              </p>
            )}
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={startNextRound} style={primaryBtnStyle}>
                {game.winnerId ? '계속 하기 (승자가 선)' : '계속 하기 (나가리 2배)'}
              </button>
              <button onClick={exitToLobby} style={secondaryBtnStyle}>
                나가기
              </button>
              {needsVolunteerMission && !economy.volunteerReadyForRecharge && (
                <button onClick={() => setShowVolunteerModal(true)} style={secondaryBtnStyle}>
                  봉사하기 미션 진행
                </button>
              )}
              {canFreeRecharge && (
                <button onClick={handleFreeRecharge} style={primaryBtnStyle}>
                  오링 무료충전 (+{formatWon(FREE_RECHARGE_AMOUNT)})
                </button>
              )}
            </div>
          </OverlayBox>
        )}
      </main>

      <footer
        style={{
          backgroundColor: '#0F3828',
          border: isMyTurn ? '2px solid #F7CC48' : '1px solid #4C8E72',
          borderRadius: 12,
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 14,
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <div>
            <strong>{human.name}</strong>{' '}
            {isMyTurn ? (
              <span style={{ color: '#F7CC48', fontWeight: 700 }}>
                ▶ 내 턴입니다 (패 클릭{human.bombTokens > 0 ? ' 또는 스페이스바로 폭탄 뒤집기' : ''})
              </span>
            ) : (
              <span style={{ color: '#A7F3D0' }}>상대 턴 진행 중...</span>
            )}
          </div>
          <div style={{ fontSize: 15, fontWeight: 800, color: '#F7CC48' }}>
            내 점수: {human.score}점 {human.goCount > 0 ? `(${human.goCount}고)` : ''}
            {human.bonusPoints > 0 ? ` +보너스 ${human.bonusPoints}점` : ''}
            {human.shakeCount > 0 ? ` · 흔들기/폭탄 x${Math.pow(2, human.shakeCount)}` : ''}
            {human.ppukCount > 0 ? ` · 뻑 ${human.ppukCount}회` : ''}
            {human.consecutiveMisses >= 2 ? ` · 허당 ${human.consecutiveMisses}/5` : ''}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {human.hand
            .slice()
            .sort((a, b) => a.month - b.month)
            .map((card) => {
              const canEat = fieldCards.some((f) => f.month === card.month);
              return (
                <HwatuCard
                  key={card.id}
                  card={card}
                  size="lg"
                  highlight={isMyTurn && game.phase === 'PLAY_HAND' && canEat}
                  onClick={() => {
                    if (isMyTurn && game.phase === 'PLAY_HAND') {
                      setGame((prev) => playHandCard(prev, card.id));
                    }
                  }}
                />
              );
            })}

          {/* 폭탄으로 얻은 뒤집기 전용 패 */}
          {Array.from({ length: human.bombTokens }).map((_, idx) => (
            <div
              key={`bomb-token-${idx}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
              }}
            >
              <HwatuCard
                faceDown
                size="lg"
                highlight={isMyTurn && game.phase === 'PLAY_HAND'}
                onClick={() => {
                  if (isMyTurn && game.phase === 'PLAY_HAND') {
                    setGame((prev) => playBombFlip(prev));
                  }
                }}
              />
              <span style={{ fontSize: 10, fontWeight: 800, color: '#FACC15' }}>
                뒤집기(Space)
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          {/* 왼쪽 하단: 흔든 패(재털이) 표시 */}
          {human.shakenCards.length > 0 && (
            <div
              style={{
                backgroundColor: 'rgba(127, 29, 29, 0.35)',
                border: '1px solid #EF4444',
                borderRadius: 8,
                padding: '6px 8px',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: '#FCA5A5', marginBottom: 4 }}>
                흔든 패 / 폭탄 ({human.shakenCards.length}장)
              </div>
              <div style={{ display: 'flex', gap: 4 }}>
                {human.shakenCards.map((c) => (
                  <HwatuCard key={`my-shaken-${c.id}`} card={c} size="xs" />
                ))}
              </div>
            </div>
          )}

          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 12, color: '#A7F3D0', marginBottom: 6 }}>
              내가 획득한 패 ({human.captured.length}장)
            </div>
            <CapturedCardsPanel cards={human.captured} cardSize="sm" gukjinAsPi={human.gukjinAsPi} />
          </div>
        </div>
      </footer>
        </>
      ) : (
        <main
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px 0',
          }}
        >
          <div
            style={{
              backgroundColor: '#0F3828',
              border: '2px solid #F7CC48',
              borderRadius: 16,
              padding: '28px 26px',
              maxWidth: 520,
              width: '100%',
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              gap: 16,
              boxShadow: '0 16px 40px rgba(0, 0, 0, 0.35)',
            }}
          >
            <div>
              <h2 style={{ margin: '0 0 6px 0', color: '#F7CC48', fontSize: 22 }}>
                용담 고스톱 대기실
              </h2>
              <p style={{ margin: 0, fontSize: 13, color: '#D1FAE5' }}>
                보유 머니와 등급, 봉사 기록은 자동 저장됩니다. 원할 때 다시 대국을 시작하세요.
              </p>
            </div>

            <div
              style={{
                backgroundColor: 'rgba(10, 41, 29, 0.85)',
                border: '1px solid #4C8E72',
                borderRadius: 10,
                padding: '12px 14px',
                display: 'grid',
                gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                gap: 8,
                fontSize: 13,
                textAlign: 'left',
              }}
            >
              <div>
                <span style={{ color: '#A7F3D0' }}>닉네임: </span>
                <strong>{human.name}</strong>
              </div>
              <div>
                <span style={{ color: '#A7F3D0' }}>현재 등급: </span>
                <strong style={{ color: currentGrade.color }}>{currentGrade.name}</strong>
              </div>
              <div>
                <span style={{ color: '#A7F3D0' }}>보유 머니: </span>
                <strong style={{ color: '#F7CC48' }}>{formatWon(economy.money)}</strong>
              </div>
              <div>
                <span style={{ color: '#A7F3D0' }}>적립 보험: </span>
                <strong>{formatWon(savedInsuranceTotal)}</strong>
              </div>
              <div>
                <span style={{ color: '#A7F3D0' }}>내공: </span>
                <strong>{economy.naegong.toLocaleString()}</strong>
              </div>
              <div>
                <span style={{ color: '#A7F3D0' }}>누적 전적: </span>
                <strong>
                  {economy.wins}승 {economy.losses}패
                </strong>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
              {([2, 3] as PlayerCount[]).map((cnt) => (
                <button
                  key={`lobby-mode-${cnt}`}
                  onClick={() => setPlayerCount(cnt)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 8,
                    border: playerCount === cnt ? '2px solid #F7CC48' : '1px solid #4C8E72',
                    backgroundColor: playerCount === cnt ? '#174E38' : '#0A291D',
                    color: playerCount === cnt ? '#F7CC48' : '#D1FAE5',
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                  }}
                >
                  {cnt === 2 ? '2인 맞고 (목표 7점)' : '3인 고스톱 (목표 3점)'}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button onClick={() => startNewGame(playerCount, 0, 1)} style={primaryBtnStyle}>
                새 판 시작하기
              </button>
              {needsVolunteerMission && !economy.volunteerReadyForRecharge && (
                <button onClick={() => setShowVolunteerModal(true)} style={secondaryBtnStyle}>
                  봉사하기 미션 진행
                </button>
              )}
              {canFreeRecharge && (
                <button onClick={handleFreeRecharge} style={primaryBtnStyle}>
                  오링 무료충전 (+{formatWon(FREE_RECHARGE_AMOUNT)})
                </button>
              )}
              {!isAppInstalled && (
                <button
                  onClick={handleInstallApp}
                  style={{
                    ...secondaryBtnStyle,
                    border: '1px solid #34D399',
                    backgroundColor: '#065F46',
                    color: '#ECFDF5',
                  }}
                >
                  앱 설치하기
                </button>
              )}
              <a
                href="https://homong-app.com/"
                target="_top"
                style={{
                  ...secondaryBtnStyle,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                }}
              >
                아카이브 홈으로
              </a>
            </div>
          </div>
        </main>
      )}
      {showGallery && <CardGalleryModal onClose={() => setShowGallery(false)} />}
      {showGuide && <ScoreGuideModal onClose={() => setShowGuide(false)} />}
      {showGradeModal && (
        <GradeInsuranceModal
          money={economy.money}
          naegong={economy.naegong}
          insurances={economy.insurances}
          volunteerReadyForRecharge={economy.volunteerReadyForRecharge}
          onClaimInsurance={handleClaimInsurance}
          onOpenVolunteer={() => setShowVolunteerModal(true)}
          onFreeRecharge={handleFreeRecharge}
          onClose={() => setShowGradeModal(false)}
        />
      )}
      {showVolunteerModal && (
        <VolunteerModal
          needsMission={needsVolunteerMission}
          readyForRecharge={economy.volunteerReadyForRecharge}
          logs={economy.volunteerLogs}
          onCompleteVolunteer={handleCompleteVolunteer}
          onFreeRecharge={handleFreeRecharge}
          onClose={() => setShowVolunteerModal(false)}
        />
      )}
      {showUserGuide && <UserGuideModal onClose={() => setShowUserGuide(false)} />}
      {isNicknameModalOpen && (
        <NicknameModal
          initialNickname={economy.nickname}
          isFirstSetup={isFirstNicknameSetup}
          showInstallAction={!isAppInstalled}
          onInstallApp={handleInstallApp}
          onConfirm={handleConfirmNickname}
          onClose={() => setEditingNickname(false)}
        />
      )}
      {showInstallModal && (
        <InstallGuideModal
          canDirectPrompt={Boolean(deferredInstallPrompt)}
          onTriggerPrompt={handleInstallApp}
          onClose={() => setShowInstallModal(false)}
        />
      )}
    </div>
  );
}

const OverlayBox: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      backgroundColor: 'rgba(0, 0, 0, 0.72)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 12,
      zIndex: 10,
      padding: 16,
    }}
  >
    <div
      style={{
        backgroundColor: '#0F3828',
        border: '2px solid #F7CC48',
        borderRadius: 12,
        padding: '20px 24px',
        textAlign: 'center',
        maxWidth: 440,
        width: '100%',
      }}
    >
      <h3 style={{ margin: '0 0 10px 0', color: '#F7CC48' }}>{title}</h3>
      {children}
    </div>
  </div>
);

const primaryBtnStyle: React.CSSProperties = {
  padding: '10px 18px',
  borderRadius: 8,
  border: 'none',
  backgroundColor: '#F7CC48',
  color: '#111827',
  fontWeight: 800,
  fontSize: 15,
  cursor: 'pointer',
};

const secondaryBtnStyle: React.CSSProperties = {
  padding: '10px 18px',
  borderRadius: 8,
  border: '1px solid #4C8E72',
  backgroundColor: '#174E38',
  color: '#FFFFFF',
  fontWeight: 700,
  fontSize: 14,
  cursor: 'pointer',
};

const dangerBtnStyle: React.CSSProperties = {
  padding: '10px 18px',
  borderRadius: 8,
  border: 'none',
  backgroundColor: '#DC2626',
  color: '#FFFFFF',
  fontWeight: 800,
  fontSize: 15,
  cursor: 'pointer',
};

export default App;
