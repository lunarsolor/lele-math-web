import React, { useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AppleIcon } from './AppleIcon';
import { sfx } from '../lib/sfx';

interface TenFrameBoardProps {
  leftCount: number;
  rightCount: number;
  needToTen: number;
  /** How many apples have currently been moved from the right basket into the ten-frame crate. */
  movedCount: number;
  /** Interactive tap/drag allowed? */
  interactive?: boolean;
  /** Show hint pulse on empty slots & draggable apples */
  pulseHint?: boolean;
  /** Optional compact size for ExplainModal */
  compact?: boolean;
  /** Called whenever a kid moves one more apple into the ten-frame crate. */
  onMoveApple?: (nextMoved: number) => void;
  /** Show decomposition number-bond diagram under the crate */
  showBond?: boolean;
  /** Reveal final sum in the bond diagram */
  revealSum?: boolean;
}

export const TenFrameBoard: React.FC<TenFrameBoardProps> = ({
  leftCount,
  rightCount,
  needToTen,
  movedCount,
  interactive = true,
  pulseHint = true,
  compact = false,
  onMoveApple,
  showBond = false,
  revealSum = false,
}) => {
  const crateRef = useRef<HTMLDivElement | null>(null);
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [overCrate, setOverCrate] = useState(false);
  const startRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  const filledCount = Math.min(10, leftCount + movedCount);
  const remainingInTray = Math.max(0, rightCount - movedCount);
  const isFullTen = filledCount >= 10;
  const sum = leftCount + rightCount;

  const canMoveMore = interactive && movedCount < needToTen && !isFullTen;

  const slots = useMemo(() => {
    return Array.from({ length: 10 }, (_, idx) => {
      if (idx < leftCount) return 'base';
      if (idx < leftCount + movedCount) return 'added';
      return 'empty';
    });
  }, [leftCount, movedCount]);

  const triggerMoveOne = () => {
    if (!canMoveMore || !onMoveApple) return;
    const next = movedCount + 1;
    if (leftCount + next >= 10) {
      sfx.playPackTen();
    } else {
      sfx.playPop();
    }
    onMoveApple(next);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>, idx: number) => {
    if (!canMoveMore) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingIdx(idx);
    setDragOffset({ x: 0, y: 0 });
    startRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingIdx === null || !startRef.current) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.hypot(dx, dy) > 8) {
      startRef.current.moved = true;
    }
    setDragOffset({ x: dx, y: dy });

    if (crateRef.current) {
      const rect = crateRef.current.getBoundingClientRect();
      const inside =
        e.clientX >= rect.left - 22 &&
        e.clientX <= rect.right + 22 &&
        e.clientY >= rect.top - 22 &&
        e.clientY <= rect.bottom + 22;
      setOverCrate(inside);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (draggingIdx === null) return;
    const wasTap = startRef.current && !startRef.current.moved;
    let droppedInside = false;
    if (crateRef.current) {
      const rect = crateRef.current.getBoundingClientRect();
      droppedInside =
        e.clientX >= rect.left - 26 &&
        e.clientX <= rect.right + 26 &&
        e.clientY >= rect.top - 26 &&
        e.clientY <= rect.bottom + 26;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setDraggingIdx(null);
    setDragOffset({ x: 0, y: 0 });
    setOverCrate(false);
    startRef.current = null;

    if (wasTap || droppedInside) {
      triggerMoveOne();
    }
  };

  const appleSize = compact ? 26 : 34;

  return (
    <div className={`tenframe-wrap ${compact ? 'tenframe-compact' : ''}`}>
      <div className="tenframe-stage">
        {/* Left: 2x5 Wooden Ten-Frame Crate */}
        <div
          ref={crateRef}
          className={`wooden-crate ${isFullTen ? 'crate-packed' : ''} ${overCrate ? 'crate-hover' : ''}`}
          aria-label={`十格木箱，已装${filledCount}个苹果`}
        >
          <div className="crate-header">
            <span>十格木箱</span>
            <span className={`crate-count ${isFullTen ? 'full' : ''}`}>{filledCount}/10</span>
          </div>
          <div className="crate-grid">
            {slots.map((kind, i) => (
              <div
                key={i}
                className={`crate-slot ${kind} ${kind === 'empty' && pulseHint && canMoveMore ? 'slot-pulse' : ''}`}
              >
                {kind === 'base' && <AppleIcon size={appleSize} variant="red" />}
                {kind === 'added' && <AppleIcon size={appleSize} variant="gold" glow className="apple-pop-in" />}
                {kind === 'empty' && <AppleIcon size={appleSize - 4} variant="ghost" />}
              </div>
            ))}
          </div>

          {isFullTen && (
            <div className="crate-ribbon" aria-live="polite">
              <div className="ribbon-band" />
              <div className="ribbon-tag">
                <Sparkles size={14} /> 满十 = 10
              </div>
            </div>
          )}
        </div>

        {/* Right: Loose Apples Tray */}
        <div className={`apple-tray ${remainingInTray === 0 ? 'tray-empty' : ''}`}>
          <div className="tray-header">
            <span>{isFullTen ? '还剩' : '点一点'}</span>
            <span className="tray-count">{remainingInTray}</span>
          </div>
          <div className="tray-items">
            {Array.from({ length: remainingInTray }, (_, idx) => {
              const isDragging = draggingIdx === idx;
              return (
                <button
                  key={`${rightCount}-${movedCount}-${idx}`}
                  type="button"
                  className={`tray-apple-btn ${canMoveMore ? 'can-move' : ''} ${
                    canMoveMore && pulseHint && idx === 0 ? 'apple-nudge' : ''
                  }`}
                  style={
                    isDragging
                      ? {
                          transform: `translate(${dragOffset.x}px, ${dragOffset.y}px) scale(1.18)`,
                          zIndex: 30,
                          position: 'relative',
                        }
                      : undefined
                  }
                  disabled={!canMoveMore}
                  onPointerDown={(e) => handlePointerDown(e, idx)}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  aria-label="把星光苹果放进十格木箱"
                >
                  <AppleIcon size={appleSize + 2} variant="gold" />
                </button>
              );
            })}
            {remainingInTray === 0 && (
              <div className="tray-zero-label">0</div>
            )}
          </div>
        </div>
      </div>

      {/* Decomposition Number-Bond Tree */}
      {showBond && (
        <div className={`bond-card ${isFullTen ? 'bond-lit' : ''}`}>
          <div className="bond-eq">
            <span className="bond-num big">{leftCount}</span>
            <span className="bond-op">+</span>
            {rightCount > needToTen ? (
              <div className="bond-split-col">
                <span className="bond-num big">{rightCount}</span>
                <svg className="bond-lines" viewBox="0 0 80 26" aria-hidden="true">
                  <line x1="40" y1="2" x2="18" y2="24" stroke={isFullTen ? '#cf7e19' : '#b7a080'} strokeWidth="3.2" strokeLinecap="round" />
                  <line x1="40" y1="2" x2="62" y2="24" stroke={isFullTen ? '#cf7e19' : '#b7a080'} strokeWidth="3.2" strokeLinecap="round" />
                </svg>
                <div className="bond-children">
                  <span className={`bond-chip ${movedCount > 0 ? 'chip-gold' : ''}`}>
                    {isFullTen || movedCount > 0 ? needToTen : '?'}
                  </span>
                  <span className={`bond-chip ${isFullTen ? 'chip-green' : ''}`}>
                    {isFullTen ? rightCount - needToTen : '?'}
                  </span>
                </div>
              </div>
            ) : (
              <span className="bond-num big">{rightCount}</span>
            )}
            <span className="bond-op">=</span>
            <span className={`bond-result ${isFullTen || revealSum ? 'lit' : ''}`}>
              {isFullTen || revealSum ? sum : '?'}
            </span>
          </div>

          {isFullTen && (
            <div className="bond-summary-pills">
              <span className="pill-ten">{leftCount} + {needToTen} = 10</span>
              {rightCount > needToTen && (
                <>
                  <span className="pill-arrow">→</span>
                  <span className="pill-sum">10 + {rightCount - needToTen} = {sum}</span>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
