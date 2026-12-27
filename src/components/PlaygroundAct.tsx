import React, { useEffect, useState } from 'react';
import { Volume2, RotateCcw, ArrowRight, Sparkles } from 'lucide-react';
import type { LabRound } from '../types/course';
import { TenFrameBoard } from './TenFrameBoard';
import { RubyText, stripRuby } from './RubyText';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';
import { sfx } from '../lib/sfx';

interface PlaygroundActProps {
  rounds: LabRound[];
  showPinyin: boolean;
  onFinish: () => void;
}

export const PlaygroundAct: React.FC<PlaygroundActProps> = ({
  rounds,
  showPinyin,
  onFinish,
}) => {
  const [roundIdx, setRoundIdx] = useState(0);
  const [movedCount, setMovedCount] = useState(0);
  const round = rounds[roundIdx];
  const isDone = movedCount >= round.needToTen;

  useEffect(() => {
    setMovedCount(0);
    audioManager.playClip(round.promptAudio, `lab:${round.id}:prompt`, stripRuby(round.promptRuby));
    return () => {
      audioManager.stopVoice();
    };
  }, [roundIdx]);

  const handleMove = (nextMoved: number) => {
    setMovedCount(nextMoved);
    if (nextMoved >= round.needToTen) {
      audioManager.playClip(round.doneAudio, `lab:${round.id}:done`, stripRuby(round.doneRuby));
    }
  };

  const handleReplay = () => {
    if (isDone) {
      audioManager.playClip(round.doneAudio, `lab:${round.id}:done`, stripRuby(round.doneRuby));
    } else {
      audioManager.playClip(round.promptAudio, `lab:${round.id}:prompt`, stripRuby(round.promptRuby));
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
        <span className="act-pill-badge">动手玩教具 · {roundIdx + 1}/{rounds.length}</span>
        <RubyText text={round.titleRuby} showPinyin={showPinyin} className="lab-round-title" />
      </div>

      <div className="coach-card">
        <img
          src={assetUrl(
            isDone
              ? round.doneSpeaker === 'lele'
                ? 'sprites/lele_cheer.png'
                : 'sprites/gauss_cheer.png'
              : 'sprites/gauss_explain.png'
          )}
          alt="数学小向导"
          className={`coach-avatar ${isDone ? 'cheer-bounce' : ''}`}
        />
        <div className="coach-bubble">
          <p className="coach-text">
            <RubyText text={isDone ? round.doneRuby : round.promptRuby} showPinyin={showPinyin} />
          </p>
          <button type="button" className="mini-replay-btn" onClick={handleReplay}>
            <Volume2 size={15} /> {isDone ? '再听口诀' : '重听提示'}
          </button>
        </div>
      </div>

      <TenFrameBoard
        leftCount={round.leftCount}
        rightCount={round.rightCount}
        needToTen={round.needToTen}
        movedCount={movedCount}
        interactive={!isDone}
        pulseHint={!isDone}
        showBond
        revealSum={isDone}
        onMoveApple={handleMove}
      />

      {!isDone && (
        <div className="lab-tip-banner">
          <Sparkles size={16} color="#cf7e19" />
          <span>轻点或拖动右边金色苹果，填满左边的空格子！</span>
        </div>
      )}

      <div className="bottom-nav-row">
        <button
          type="button"
          className="secondary-pill-btn"
          onClick={() => {
            sfx.playTap();
            setMovedCount(0);
            audioManager.playClip(
              round.promptAudio,
              `lab:${round.id}:prompt`,
              stripRuby(round.promptRuby)
            );
          }}
        >
          <RotateCcw size={18} /> 再玩一遍
        </button>

        <button
          type="button"
          className={`primary-pill-btn ${isDone ? 'pulse-glow' : ''}`}
          disabled={!isDone}
          onClick={handleNext}
        >
          {roundIdx < rounds.length - 1 ? '下一箱苹果' : '去闯关答题'}
          <ArrowRight size={20} />
        </button>
      </div>
    </div>
  );
};
