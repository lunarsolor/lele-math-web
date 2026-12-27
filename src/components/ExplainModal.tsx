import React, { useEffect } from 'react';
import { Volume2, X, Sparkles } from 'lucide-react';
import type { ExplainVisual } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { TenFrameBoard } from './TenFrameBoard';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';

interface ExplainModalProps {
  visual: ExplainVisual;
  showPinyin: boolean;
  onClose: () => void;
  closeLabel?: string;
}

export const ExplainModal: React.FC<ExplainModalProps> = ({
  visual,
  showPinyin,
  onClose,
  closeLabel = '我学会啦！继续',
}) => {
  useEffect(() => {
    audioManager.playClip(visual.audio, `explain:${visual.audio}`, stripRuby(visual.summaryRuby));
    return () => {
      audioManager.stopVoice();
    };
  }, [visual.audio, visual.summaryRuby]);

  const handleReplay = () => {
    audioManager.playClip(visual.audio, `explain:${visual.audio}`, stripRuby(visual.summaryRuby));
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="凑十魔法小讲解">
      <div className="explain-card pop-in-card">
        <div className="explain-header">
          <div className="explain-title">
            <Sparkles size={18} color="#e08b1b" />
            <span>高斯哥哥小黑板</span>
          </div>
          <button type="button" className="icon-circle-btn" onClick={onClose} aria-label="关闭讲解">
            <X size={20} />
          </button>
        </div>

        <div className="explain-hero-row">
          <img
            src={assetUrl('sprites/gauss_explain.png')}
            alt="少年高斯讲解"
            className="explain-gauss-avatar"
          />
          <div className="explain-bubble">
            <RubyText text={visual.summaryRuby} showPinyin={showPinyin} />
            <button type="button" className="mini-replay-btn" onClick={handleReplay}>
              <Volume2 size={15} /> 再听一遍
            </button>
          </div>
        </div>

        <TenFrameBoard
          leftCount={visual.leftCount}
          rightCount={visual.rightCount}
          needToTen={visual.needToTen}
          movedCount={visual.needToTen}
          interactive={false}
          pulseHint={false}
          compact
          showBond
          revealSum
        />

        <ol className="explain-steps">
          {visual.stepsRuby.map((step, i) => (
            <li key={i} className="explain-step-item">
              <span className="step-badge">{i + 1}</span>
              <RubyText text={step} showPinyin={showPinyin} />
            </li>
          ))}
        </ol>

        <button type="button" className="primary-pill-btn full-width" onClick={onClose}>
          {closeLabel}
        </button>
      </div>
    </div>
  );
};
