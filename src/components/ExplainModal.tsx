import React, { useEffect } from 'react';
import { Volume2, X, Sparkles, Heart } from 'lucide-react';
import type { ExplainVisual, MasterPrefix } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { TenFrameBoard } from './TenFrameBoard';
import { AppleIcon, BambooBasketSvg } from './AppleIcon';
import { PebbleFace } from './OddEvenPlaygroundAct';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';

interface ExplainModalProps {
  visual: ExplainVisual;
  masterSpritePrefix: MasterPrefix;
  masterTitle: string;
  showPinyin: boolean;
  onClose: () => void;
  closeLabel?: string;
}

export const ExplainModal: React.FC<ExplainModalProps> = ({
  visual,
  masterSpritePrefix,
  masterTitle,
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

  const renderZeroVisual = () => {
    switch (visual.zeroConceptKind) {
      case 'basket':
        return (
          <div className="explain-zero-card">
            <BambooBasketSvg count={0} size={96} />
            <div className="ez-eq">空篮子 ＝ <strong>0</strong></div>
          </div>
        );
      case 'start':
        return (
          <div className="explain-zero-card">
            <div className="lily-line compact">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className={`lily-pad ${n === 0 ? 'start-lit' : ''}`}>
                  <span>{n}</span>
                </div>
              ))}
            </div>
            <div className="ez-eq">起点数字 ＝ <strong>0</strong></div>
          </div>
        );
      case 'add':
        return (
          <div className="explain-zero-card">
            <div className="ez-cluster">
              <div className="ez-group">
                {[0, 1, 2, 3].map((i) => <AppleIcon key={i} size={24} variant="red" />)}
              </div>
              <span className="ez-op">+</span>
              <span className="ez-empty-pill">0</span>
              <span className="ez-op">=</span>
              <strong className="ez-big">4</strong>
            </div>
          </div>
        );
      case 'sub':
        return (
          <div className="explain-zero-card">
            <div className="ez-eq">
              <span>3 颗 − 3 颗 ＝</span>
              <strong>0</strong>
            </div>
          </div>
        );
      default:
        return (
          <div className="explain-zero-card">
            <div className="ez-place-demo">
              <span className="mini-digit">2</span>
              <span className="mini-digit gold">0</span>
              <span className="ez-op">＝</span>
              <strong className="ez-big">20</strong>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="小黑板讲解">
      <div className="explain-card pop-in-card">
        <div className="explain-header">
          <div className="explain-title">
            <Sparkles size={18} color="#e08b1b" />
            <span>{masterTitle}</span>
          </div>
          <button type="button" className="icon-circle-btn" onClick={onClose} aria-label="关闭讲解">
            <X size={20} />
          </button>
        </div>

        <div className="explain-hero-row">
          <img
            src={assetUrl(`sprites/${masterSpritePrefix}_explain.png`)}
            alt="数学大师讲解"
            className="explain-gauss-avatar"
          />
          <div className="explain-bubble">
            <RubyText text={visual.summaryRuby} showPinyin={showPinyin} />
            <button type="button" className="mini-replay-btn" onClick={handleReplay}>
              <Volume2 size={15} /> 再听一遍
            </button>
          </div>
        </div>

        {visual.explainMode === 'zero_concept' ? (
          renderZeroVisual()
        ) : visual.explainMode === 'odd_even' ? (
          <div className="explain-zero-card">
            <div className="oe-explain-pairs">
              {Array.from({ length: Math.floor((visual.oeCount ?? 0) / 2) }, (_, i) => (
                <div key={i} className="oe-mini-pair">
                  <PebbleFace color="#5ea5e0" size={24} />
                  <Heart size={10} fill="#e25d7b" color="#b63754" />
                  <PebbleFace color="#f4be4f" size={24} />
                </div>
              ))}
              {(visual.oeCount ?? 0) % 2 === 1 && (
                <div className="oe-mini-pair lonely">
                  <PebbleFace color="#f07a6f" size={24} lonely />
                  <small>落单</small>
                </div>
              )}
            </div>
            <div className="ez-eq">
              {visual.oeCombine ? `${visual.oeCombine[0]} + ${visual.oeCombine[1]} = ` : ''}
              {visual.oeCount} ＝ <strong>{visual.oeIsEven ? '偶数（双数）' : '奇数（单数）'}</strong>
            </div>
          </div>
        ) : (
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
        )}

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
