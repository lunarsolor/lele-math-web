import React, { useEffect, useRef, useState } from 'react';
import { Volume2, RotateCcw, ArrowRight, Sparkles } from 'lucide-react';
import type { LabRound } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { AppleIcon, BambooBasketSvg } from './AppleIcon';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';
import { sfx } from '../lib/sfx';

interface ZeroPlaygroundActProps {
  rounds: LabRound[];
  showPinyin: boolean;
  onFinish: () => void;
}

export const ZeroPlaygroundAct: React.FC<ZeroPlaygroundActProps> = ({
  rounds,
  showPinyin,
  onFinish,
}) => {
  const [roundIdx, setRoundIdx] = useState(0);
  // Round 1: remaining fruits in basket (3 -> 2 -> 1 -> 0)
  const [basketCount, setBasketCount] = useState(3);
  // Round 2: whether '0' card has been placed to the right of '1'
  const [zeroPlaced, setZeroPlaced] = useState(false);

  // Drag state for '0' tile in round 2
  const slotRef = useRef<HTMLDivElement | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [overSlot, setOverSlot] = useState(false);
  const startRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const round = rounds[roundIdx];
  const isDone = roundIdx === 0 ? basketCount === 0 : zeroPlaced;

  useEffect(() => {
    setBasketCount(3);
    setZeroPlaced(false);
    setDragOffset({ x: 0, y: 0 });
    setDragging(false);
    setOverSlot(false);
    audioManager.playClip(round.promptAudio, `zlab:${round.id}:prompt`, stripRuby(round.promptRuby));
    return () => {
      audioManager.stopVoice();
    };
  }, [roundIdx, round.id]);

  const handlePickFruit = () => {
    if (basketCount <= 0) return;
    const next = basketCount - 1;
    setBasketCount(next);
    if (next === 0) {
      sfx.playPackTen();
      audioManager.playClip(round.doneAudio, `zlab:${round.id}:done`, stripRuby(round.doneRuby));
    } else {
      sfx.playPop();
    }
  };

  const triggerPlaceZero = () => {
    if (zeroPlaced) return;
    sfx.playPackTen();
    setZeroPlaced(true);
    audioManager.playClip(round.doneAudio, `zlab:${round.id}:done`, stripRuby(round.doneRuby));
  };

  const handleZeroDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (zeroPlaced) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    setDragOffset({ x: 0, y: 0 });
    startRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const handleZeroMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > 8) startRef.current.moved = true;
    setDragOffset({ x: dx, y: dy });
    if (slotRef.current) {
      const rect = slotRef.current.getBoundingClientRect();
      setOverSlot(
        e.clientX >= rect.left - 30 &&
          e.clientX <= rect.right + 30 &&
          e.clientY >= rect.top - 30 &&
          e.clientY <= rect.bottom + 30
      );
    }
  };

  const handleZeroUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (!dragging) return;
    const wasTap = startRef.current && !startRef.current.moved;
    let droppedInside = false;
    if (slotRef.current) {
      const rect = slotRef.current.getBoundingClientRect();
      droppedInside =
        e.clientX >= rect.left - 34 &&
        e.clientX <= rect.right + 34 &&
        e.clientY >= rect.top - 34 &&
        e.clientY <= rect.bottom + 34;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDragging(false);
    setDragOffset({ x: 0, y: 0 });
    setOverSlot(false);
    startRef.current = null;
    if (wasTap || droppedInside) triggerPlaceZero();
  };

  const handleReplay = () => {
    if (isDone) {
      audioManager.playClip(round.doneAudio, `zlab:${round.id}:done`, stripRuby(round.doneRuby));
    } else {
      audioManager.playClip(round.promptAudio, `zlab:${round.id}:prompt`, stripRuby(round.promptRuby));
    }
  };

  const handleReset = () => {
    sfx.playTap();
    setBasketCount(3);
    setZeroPlaced(false);
    audioManager.playClip(round.promptAudio, `zlab:${round.id}:prompt`, stripRuby(round.promptRuby));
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
        <span className="act-pill-badge">0 的魔法实验 · {roundIdx + 1}/{rounds.length}</span>
        <RubyText text={round.titleRuby} showPinyin={showPinyin} className="lab-round-title" />
      </div>

      <div className="coach-card">
        <img
          src={assetUrl(
            isDone
              ? round.doneSpeaker === 'duoduo'
                ? 'sprites/duoduo_cheer.png'
                : 'sprites/lele_cheer.png'
              : 'sprites/brahma_explain.png'
          )}
          alt="小向导"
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

      {roundIdx === 0 ? (
        <div className={`zero-stage-card ${basketCount === 0 ? 'zero-lit' : ''}`}>
          <div className="zero-counter-pill">
            <span>篮子里还有</span>
            <strong className={basketCount === 0 ? 'is-zero' : ''}>{basketCount}</strong>
            <span>颗果子</span>
          </div>

          <button
            type="button"
            className={`basket-tap-zone ${basketCount > 0 ? 'active' : 'empty'}`}
            onClick={handlePickFruit}
            disabled={basketCount === 0}
            aria-label={basketCount > 0 ? '点一下收走一颗星光果' : '空篮子，现在是0颗'}
          >
            <BambooBasketSvg count={basketCount} size={150} />
            {basketCount === 0 && (
              <div className="zero-badge-burst pop-in-card">
                <Sparkles size={18} /> 变出 <strong>0</strong> 啦！
              </div>
            )}
          </button>

          <div className="zero-countdown-track">
            {[3, 2, 1, 0].map((n) => (
              <span
                key={n}
                className={`cd-step ${basketCount === n ? 'current' : ''} ${
                  basketCount < n ? 'passed' : ''
                } ${n === 0 && basketCount === 0 ? 'zero-win' : ''}`}
              >
                {n}
              </span>
            ))}
          </div>

          {basketCount > 0 && (
            <div className="lab-tip-banner compact">
              <Sparkles size={16} color="#cf7e19" />
              <span>轻点大竹篮，把果子一颗颗收起来！</span>
            </div>
          )}
        </div>
      ) : (
        <div className={`zero-stage-card ${zeroPlaced ? 'zero-lit' : ''}`}>
          <div className="place-fruits-row">
            {Array.from({ length: zeroPlaced ? 10 : 1 }, (_, i) => (
              <AppleIcon
                key={i}
                size={zeroPlaced ? 26 : 42}
                variant="gold"
                glow={zeroPlaced}
                className="apple-pop-in"
              />
            ))}
          </div>

          <div className="place-cards-row">
            <div className="digit-card base">1</div>
            <div
              ref={slotRef}
              className={`digit-drop-slot ${zeroPlaced ? 'filled' : ''} ${
                overSlot ? 'slot-over' : ''
              }`}
            >
              {zeroPlaced ? (
                <span className="placed-zero apple-pop-in">0</span>
              ) : (
                <span className="drop-hint">放这里</span>
              )}
            </div>
            <div className="place-eq-arrow">＝</div>
            <div className={`place-result-pill ${zeroPlaced ? 'lit' : ''}`}>
              {zeroPlaced ? '10' : '?'}
            </div>
          </div>

          {!zeroPlaced ? (
            <div className="place-source-row">
              <button
                type="button"
                className="digit-card draggable-zero apple-nudge"
                style={
                  dragging
                    ? {
                        transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(1.12)`,
                        zIndex: 30,
                        position: 'relative',
                      }
                    : undefined
                }
                onPointerDown={handleZeroDown}
                onPointerMove={handleZeroMove}
                onPointerUp={handleZeroUp}
                onPointerCancel={handleZeroUp}
                aria-label="点一点或拖动数字0放到1的右边"
              >
                0
              </button>
              <span className="source-hint">点一点或拖到 1 的右边！</span>
            </div>
          ) : (
            <div className="zero-badge-burst static pop-in-card">
              <Sparkles size={18} /> 魔法成功！<strong>1</strong> 变 <strong>10</strong> 啦！
            </div>
          )}
        </div>
      )}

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
          {roundIdx < rounds.length - 1 ? '去玩变身魔法' : '去闯关答题'}
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
};
