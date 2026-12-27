import React, { useEffect, useState } from 'react';
import { Volume2, RotateCcw, ArrowRight, Sparkles, Heart } from 'lucide-react';
import type { LabRound } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';
import { sfx } from '../lib/sfx';

interface OddEvenPlaygroundActProps {
  rounds: LabRound[];
  showPinyin: boolean;
  onFinish: () => void;
}

const PEBBLE_COLORS = ['#f07a6f', '#f4be4f', '#5ea5e0', '#8dc97e', '#b989d6', '#f295b6'];

export const PebbleFace: React.FC<{
  color: string;
  size?: number;
  lonely?: boolean;
  className?: string;
}> = ({ color, size = 40, lonely = false, className = '' }) => (
  <svg
    width={size}
    height={size * 0.88}
    viewBox="0 0 56 50"
    className={className}
    aria-hidden="true"
  >
    <ellipse
      cx="28"
      cy="26"
      rx="24"
      ry="20"
      fill={color}
      stroke="#5c3f28"
      strokeWidth="2.8"
    />
    <ellipse cx="19" cy="17" rx="6" ry="3.2" transform="rotate(-18 19 17)" fill="#ffffff" opacity="0.45" />
    {/* Eyes */}
    <circle cx="20" cy="25" r="2.8" fill="#3a281c" />
    <circle cx="36" cy="25" r="2.8" fill="#3a281c" />
    {/* Cheeks */}
    <circle cx="14" cy="30" r="3" fill="#ff9fb0" opacity="0.55" />
    <circle cx="42" cy="30" r="3" fill="#ff9fb0" opacity="0.55" />
    {/* Mouth */}
    {lonely ? (
      <circle cx="28" cy="33" r="2.8" fill="none" stroke="#3a281c" strokeWidth="2.2" />
    ) : (
      <path d="M22 31q6 6 12 0" fill="none" stroke="#3a281c" strokeWidth="2.4" strokeLinecap="round" />
    )}
  </svg>
);

export const OddEvenPlaygroundAct: React.FC<OddEvenPlaygroundActProps> = ({
  rounds,
  showPinyin,
  onFinish,
}) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [pairedCount, setPairedCount] = useState(0);

  const round = rounds[roundIdx];
  const total = round.leftCount; // 6 in round 1, 5 in round 2
  const maxPairs = Math.floor(total / 2);
  const hasLonely = total % 2 === 1;
  const remainingUnpaired = Math.max(0, total - pairedCount * 2);
  const isDone = pairedCount >= maxPairs;

  useEffect(() => {
    setPairedCount(0);
    audioManager.playClip(round.promptAudio, `oelab:${round.id}:prompt`, stripRuby(round.promptRuby));
    return () => {
      audioManager.stopVoice();
    };
  }, [roundIdx, round.id]);

  const handlePairNext = () => {
    if (isDone) return;
    const next = pairedCount + 1;
    setPairedCount(next);
    if (next >= maxPairs) {
      sfx.playPackTen();
      audioManager.playClip(round.doneAudio, `oelab:${round.id}:done`, stripRuby(round.doneRuby));
    } else {
      sfx.playPop();
    }
  };

  const handleReset = () => {
    sfx.playTap();
    setPairedCount(0);
    audioManager.playClip(round.promptAudio, `oelab:${round.id}:prompt`, stripRuby(round.promptRuby));
  };

  const handleReplay = () => {
    if (isDone) {
      audioManager.playClip(round.doneAudio, `oelab:${round.id}:done`, stripRuby(round.doneRuby));
    } else {
      audioManager.playClip(round.promptAudio, `oelab:${round.id}:prompt`, stripRuby(round.promptRuby));
    }
  };

  const handleNext = () => {
    sfx.playPop();
    if (roundIdx < rounds.length - 1) {
      setRoundIdx((i) => i + 1);
    } else {
      onFinish();
    }
  };

  return (
    <div className="lab-act">
      <div className="act-progress-row">
        <span className="act-pill-badge">牵手舞池 · {roundIdx + 1}/{rounds.length}</span>
        <RubyText text={round.titleRuby} showPinyin={showPinyin} className="lab-round-title" />
      </div>

      <div className="coach-card">
        <img
          src={assetUrl(
            isDone
              ? round.doneSpeaker === 'duoduo'
                ? 'sprites/duoduo_cheer.png'
                : 'sprites/lele_cheer.png'
              : 'sprites/pytha_explain.png'
          )}
          alt="数学小向导"
          className={`coach-avatar ${isDone ? 'cheer-bounce' : ''}`}
        />
        <div className="coach-bubble">
          <p className="coach-text">
            <RubyText text={isDone ? round.doneRuby : round.promptRuby} showPinyin={showPinyin} />
          </p>
          <button type="button" className="mini-replay-btn" onClick={handleReplay}>
            <Volume2 size={15} /> {isDone ? '再听一遍' : '重听提示'}
          </button>
        </div>
      </div>

      <div className={`oe-stage-card ${isDone ? 'oe-lit' : ''}`}>
        {/* Waiting pebbles row */}
        <div className="oe-waiting-box">
          <div className="oe-zone-label">
            <span>{isDone ? (hasLonely ? '剩 1 颗落单啦！' : '全都找到舞伴啦！') : `还没牵手：${remainingUnpaired} 颗`}</span>
          </div>
          <div className="oe-waiting-row">
            {Array.from({ length: isDone && hasLonely ? 0 : remainingUnpaired }, (_, i) => (
              <button
                key={`wait-${pairedCount}-${i}`}
                type="button"
                className="oe-pebble-btn apple-nudge"
                disabled={isDone}
                onClick={handlePairNext}
                aria-label="点一点配成一对"
              >
                <PebbleFace color={PEBBLE_COLORS[(pairedCount * 2 + i) % PEBBLE_COLORS.length]} size={38} />
              </button>
            ))}
            {isDone && !hasLonely && (
              <span className="oe-zero-remain">0 颗落单 ✨</span>
            )}
            {isDone && hasLonely && (
              <div className="oe-lonely-spot pop-in-card">
                <PebbleFace color={PEBBLE_COLORS[(total - 1) % PEBBLE_COLORS.length]} size={42} lonely />
                <span className="oe-lonely-tag">? 落单啦</span>
              </div>
            )}
          </div>
        </div>

        {/* Paired dance floor circles */}
        <div className="oe-pairs-grid">
          {Array.from({ length: maxPairs }, (_, pIdx) => {
            const filled = pIdx < pairedCount;
            return (
              <div key={pIdx} className={`oe-pair-ring ${filled ? 'filled apple-pop-in' : 'empty'}`}>
                {filled ? (
                  <>
                    <PebbleFace color={PEBBLE_COLORS[(pIdx * 2) % PEBBLE_COLORS.length]} size={32} />
                    <Heart size={14} fill="#e25d7b" color="#b63754" className="oe-pair-heart" />
                    <PebbleFace color={PEBBLE_COLORS[(pIdx * 2 + 1) % PEBBLE_COLORS.length]} size={32} />
                  </>
                ) : (
                  <span className="oe-ring-placeholder">第 {pIdx + 1} 对</span>
                )}
              </div>
            );
          })}
        </div>

        {!isDone ? (
          <button type="button" className="oe-pair-cta-btn" onClick={handlePairNext}>
            <Sparkles size={16} /> 点一下，两两手拉手！
          </button>
        ) : (
          <div className={`oe-result-banner pop-in-card ${hasLonely ? 'is-odd' : 'is-even'}`}>
            {hasLonely ? (
              <><strong>{total} 是奇数（单数）！</strong>多出 1 颗落单啦</>
            ) : (
              <><strong>{total} 是偶数（双数）！</strong>全部成双成对</>
            )}
          </div>
        )}
      </div>

      <div className="bottom-nav-row">
        <button type="button" className="secondary-pill-btn" onClick={handleReset}>
          <RotateCcw size={18} /> 再玩一遍
        </button>

        <button
          type="button"
          className={`primary-pill-btn ${isDone ? 'pulse-glow' : ''}`}
          disabled={!isDone}
          onClick={handleNext}
        >
          {roundIdx < rounds.length - 1 ? '下一场舞会' : '去闯关答题'}
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
};
