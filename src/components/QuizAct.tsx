import React, { useEffect, useMemo, useState } from 'react';
import { Volume2, Lightbulb, ArrowRight, Sparkles, Check, Heart } from 'lucide-react';
import type { MasterPrefix, QuizItem, SpeakerId } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { TenFrameBoard } from './TenFrameBoard';
import { ExplainModal } from './ExplainModal';
import { AppleIcon, BambooBasketSvg } from './AppleIcon';
import { PebbleFace } from './OddEvenPlaygroundAct';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';
import { sfx } from '../lib/sfx';

interface QuizActProps {
  items: QuizItem[];
  praiseClips: Array<{ id: string; speaker: SpeakerId; audio: string; text: string; rubyText: string }>;
  masterSpritePrefix: MasterPrefix;
  explainTitle: string;
  showPinyin: boolean;
  onComplete: (firstTryCount: number) => void;
}

export const QuizAct: React.FC<QuizActProps> = ({
  items,
  praiseClips,
  masterSpritePrefix,
  explainTitle,
  showPinyin,
  onComplete,
}) => {
  const [idx, setIdx] = useState(0);
  const [movedCount, setMovedCount] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [wrongCount, setWrongCount] = useState(0);
  const [solved, setSolved] = useState(false);
  const [firstTrySolved, setFirstTrySolved] = useState<Record<string, boolean>>({});
  const [showExplain, setShowExplain] = useState(false);
  const [feedbackRuby, setFeedbackRuby] = useState<string | null>(null);
  const [feedbackSpeaker, setFeedbackSpeaker] = useState<SpeakerId>('lele');
  const [shakeId, setShakeId] = useState<string | null>(null);
  const [confettiSeed, setConfettiSeed] = useState(0);

  const item = items[idx] ?? items[0];
  const needsPackingFirst = item.kind === 'pack_and_pick' && movedCount < item.needToTen;

  useEffect(() => {
    setMovedCount(0);
    setSelectedId(null);
    setWrongCount(0);
    setSolved(false);
    setShowExplain(false);
    setFeedbackRuby(null);
    setShakeId(null);
    audioManager.playClip(item.promptAudio, `quiz:${item.id}:prompt`, stripRuby(item.questionRuby));
    return () => {
      audioManager.stopVoice();
    };
  }, [idx, item.id]);

  const confettiPieces = useMemo(() => {
    if (!solved) return [];
    const colors = ['#f5b73b', '#df4b43', '#67a85d', '#58a3e0', '#ff8c7e', '#ffe478'];
    return Array.from({ length: 18 }, (_, i) => ({
      id: `${confettiSeed}-${i}`,
      left: 10 + ((i * 37) % 82),
      delay: (i % 6) * 0.06,
      color: colors[i % colors.length],
      rot: (i * 53) % 360,
    }));
  }, [solved, confettiSeed]);

  const feedbackAvatarUrl = (spk: SpeakerId, ok: boolean): string => {
    if (spk === 'duoduo') return assetUrl(ok ? 'sprites/duoduo_cheer.png' : 'sprites/duoduo_point.png');
    if (spk === 'brahma') return assetUrl(ok ? 'sprites/brahma_cheer.png' : 'sprites/brahma_explain.png');
    if (spk === 'pytha') return assetUrl(ok ? 'sprites/pytha_cheer.png' : 'sprites/pytha_explain.png');
    if (spk === 'gauss') return assetUrl(ok ? 'sprites/gauss_cheer.png' : 'sprites/gauss_explain.png');
    return assetUrl(ok ? 'sprites/lele_cheer.png' : `sprites/${masterSpritePrefix}_explain.png`);
  };

  const handleSelect = (choiceId: string, isCorrect: boolean) => {
    if (solved || needsPackingFirst) return;
    setSelectedId(choiceId);

    if (isCorrect) {
      sfx.playCorrect();
      setSolved(true);
      setConfettiSeed((s) => s + 1);
      if (item.kind === 'pack_and_pick') {
        setMovedCount(item.needToTen);
      }
      if (wrongCount === 0) {
        setFirstTrySolved((prev) => ({ ...prev, [item.id]: true }));
      }
      const praise = praiseClips[idx % praiseClips.length];
      setFeedbackSpeaker(praise.speaker);
      setFeedbackRuby(praise.rubyText);
      audioManager.playClip(praise.audio, `praise:${praise.id}`, praise.text);
      return;
    }

    sfx.playGentleNudge();
    const nextWrong = wrongCount + 1;
    setWrongCount(nextWrong);
    setShakeId(choiceId);
    setFeedbackSpeaker(masterSpritePrefix);
    setFeedbackRuby(item.hintRuby);
    setTimeout(() => setShakeId(null), 460);

    if (nextWrong >= 2) {
      setTimeout(() => {
        setShowExplain(true);
      }, 420);
    } else {
      audioManager.playClip(item.hintAudio, `quiz:${item.id}:hint`, stripRuby(item.hintRuby));
    }
  };

  const handleNext = () => {
    sfx.playPop();
    if (idx < items.length - 1) {
      setIdx((i) => i + 1);
    } else {
      const count = Object.values(firstTrySolved).filter(Boolean).length;
      onComplete(Math.max(1, count));
    }
  };

  const renderVisual = () => {
    // === Lesson 2 (Odd / Even) visual kinds ===
    if (item.kind === 'oe_judge') {
      const pairs = Math.floor(item.leftCount / 2);
      const lonely = item.leftCount % 2 === 1;
      return (
        <div className="quiz-mini-stage oe-quiz-stage">
          <div className="oe-explain-pairs">
            {Array.from({ length: pairs }, (_, i) => (
              <div key={i} className="oe-mini-pair big">
                <PebbleFace color="#5ea5e0" size={28} />
                <Heart size={12} fill="#e25d7b" color="#b63754" />
                <PebbleFace color="#f4be4f" size={28} />
              </div>
            ))}
            {lonely && (
              <div className="oe-mini-pair big lonely">
                <PebbleFace color="#f07a6f" size={28} lonely />
                <small>落单</small>
              </div>
            )}
          </div>
          <p className="mini-stage-hint">
            {lonely ? `配成 ${pairs} 对，还多 1 颗落单` : `刚好配成 ${pairs} 对，一颗没剩`}
          </p>
        </div>
      );
    }

    if (item.kind === 'oe_pick_num') {
      return (
        <div className="quiz-mini-stage oe-quiz-stage compact-hint">
          <div className="oe-pick-legend">
            <span className="oe-legend-chip">
              <Heart size={12} fill="#e25d7b" color="#b63754" /> 全部成对 ＝ 偶数
            </span>
            <span className="oe-legend-chip odd">
              多出 1 颗 ＝ 奇数
            </span>
          </div>
        </div>
      );
    }

    if (item.kind === 'oe_combine') {
      return (
        <div className="quiz-mini-stage oe-quiz-stage">
          {solved ? (
            <div className="oe-explain-pairs pop-in-card">
              <div className="oe-mini-pair big">
                <PebbleFace color="#5ea5e0" size={28} />
                <Heart size={12} fill="#e25d7b" color="#b63754" />
                <PebbleFace color="#f4be4f" size={28} />
              </div>
              <div className="oe-mini-pair big">
                <PebbleFace color="#f07a6f" size={28} />
                <Heart size={12} fill="#e25d7b" color="#b63754" />
                <PebbleFace color="#8dc97e" size={28} />
              </div>
            </div>
          ) : (
            <div className="oe-combine-row">
              <div className="oe-combine-group">
                <div className="oe-mini-pair">
                  <PebbleFace color="#5ea5e0" size={24} />
                  <Heart size={10} fill="#e25d7b" color="#b63754" />
                  <PebbleFace color="#f4be4f" size={24} />
                </div>
                <div className="oe-mini-pair lonely">
                  <PebbleFace color="#f07a6f" size={24} lonely />
                </div>
              </div>
              <span className="cluster-plus">+</span>
              <div className="oe-mini-pair lonely">
                <PebbleFace color="#8dc97e" size={24} lonely />
              </div>
              <span className="cluster-plus">=</span>
              <span className="ez-big">4</span>
            </div>
          )}
          <p className="mini-stage-hint">
            {solved ? '🎉 两个落单的牵起手，刚好 2 对！' : '看看两个落单的小石子能不能牵手？'}
          </p>
        </div>
      );
    }

    // === Lesson Zero visual kinds ===
    if (item.kind === 'zero_basket') {
      return (
        <div className="quiz-mini-stage baskets-row">
          {item.choices.map((c) => (
            <div key={c.id} className="mini-basket-box">
              <BambooBasketSvg count={c.applePreviewCount ?? 0} size={74} />
              <span className="mini-basket-label">{c.label} 篮</span>
            </div>
          ))}
        </div>
      );
    }

    if (item.kind === 'zero_start') {
      return (
        <div className="quiz-mini-stage">
          <div className="frog-start-row">
            <div className={`lily-pad start-blank ${solved ? 'start-lit' : ''}`}>
              <span>{solved ? '0' : '?'}</span>
              <small>起点</small>
            </div>
            {[1, 2, 3].map((n) => (
              <div key={n} className="lily-pad">
                <span>{n}</span>
              </div>
            ))}
          </div>
          <p className="mini-stage-hint">🐸 小青蛙正准备从最左边起跳哦！</p>
        </div>
      );
    }

    if (item.kind === 'zero_add') {
      return (
        <div className="quiz-mini-stage formula-preview">
          <div className="apple-cluster">
            <div className="cluster-box">
              <div className="cluster-dots">
                {Array.from({ length: item.leftCount }, (_, i) => (
                  <AppleIcon key={i} size={26} variant="red" />
                ))}
              </div>
              <span className="cluster-label">{item.leftCount} 颗</span>
            </div>
            <span className="cluster-plus">+</span>
            <div className="cluster-box empty-box">
              <div className="empty-zero-glyph">0</div>
              <span className="cluster-label">空盘子</span>
            </div>
          </div>
        </div>
      );
    }

    if (item.kind === 'zero_sub') {
      return (
        <div className="quiz-mini-stage">
          <div className="sub-apples-row">
            {Array.from({ length: item.leftCount }, (_, i) => (
              <div key={i} className="sub-apple-faded">
                <AppleIcon size={34} variant="red" />
                <span className="eaten-badge">吃掉</span>
              </div>
            ))}
          </div>
          <div className="friend-equation">
            <span>3</span>
            <span>−</span>
            <span>3</span>
            <span>=</span>
            <span className={`eq-blank ${solved ? 'filled' : ''}`}>{solved ? '0' : '?'}</span>
          </div>
        </div>
      );
    }

    if (item.kind === 'zero_place') {
      return (
        <div className="quiz-mini-stage">
          <div className="place-cards-row compact">
            <div className="digit-card base sm">2</div>
            <div className="digit-card gold-tile sm">0</div>
            <div className="place-eq-arrow">＝</div>
            <div className={`place-result-pill ${solved ? 'lit' : ''}`}>{solved ? '20' : '?'}</div>
          </div>
          <p className="mini-stage-hint">✨ 发光的 0 站到了 2 的右边！</p>
        </div>
      );
    }

    // === Lesson 01 (Make-Ten) visual kinds ===
    if (item.kind === 'pack_and_pick') {
      return (
        <TenFrameBoard
          leftCount={item.leftCount}
          rightCount={item.rightCount}
          needToTen={item.needToTen}
          movedCount={movedCount}
          interactive={!solved && needsPackingFirst}
          pulseHint={!solved && needsPackingFirst}
          showBond
          revealSum={solved}
          compact
          onMoveApple={(n) => {
            setMovedCount(n);
            if (n >= item.needToTen) {
              setFeedbackSpeaker('lele');
              setFeedbackRuby('太(tài)棒(bàng)啦(la)！满(mǎn)十(shí)打(dǎ)包(bāo)好(hǎo)啦(la)，快(kuài)选(xuǎn)出(chū)答(dá)案(àn)吧(ba)！');
            }
          }}
        />
      );
    }

    if (item.kind === 'friend_pair') {
      return (
        <div className="quiz-mini-stage">
          <div className="mini-crate-grid">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className={`mini-slot ${i < item.leftCount ? 'filled' : 'empty-glow'}`}>
                {i < item.leftCount ? (
                  <AppleIcon size={28} variant="red" />
                ) : solved ? (
                  <AppleIcon size={28} variant="gold" glow className="apple-pop-in" />
                ) : (
                  <AppleIcon size={26} variant="ghost" />
                )}
              </div>
            ))}
          </div>
          <div className="friend-equation">
            <span>{item.leftCount}</span>
            <span>+</span>
            <span className={`eq-blank ${solved ? 'filled' : ''}`}>{solved ? item.needToTen : '?'}</span>
            <span>=</span>
            <span className="eq-ten">10</span>
          </div>
        </div>
      );
    }

    if (item.kind === 'choose_split') {
      return (
        <div className="quiz-mini-stage bond-only">
          <div className="big-bond-preview">
            <span className="b-num">{item.leftCount}</span>
            <span className="b-op">+</span>
            <div className="b-split">
              <span className="b-num highlight">{item.rightCount}</span>
              <svg viewBox="0 0 80 26" className="bond-lines" aria-hidden="true">
                <line x1="40" y1="2" x2="18" y2="24" stroke="#cf7e19" strokeWidth="3.2" strokeLinecap="round" />
                <line x1="40" y1="2" x2="62" y2="24" stroke="#cf7e19" strokeWidth="3.2" strokeLinecap="round" />
              </svg>
              <div className="bond-children">
                <span className={`bond-chip ${solved ? 'chip-gold' : ''}`}>
                  {solved ? item.needToTen : '?'}
                </span>
                <span className={`bond-chip ${solved ? 'chip-green' : ''}`}>
                  {solved ? item.remainCount : '?'}
                </span>
              </div>
            </div>
            <span className="b-op">=</span>
            <span className="b-num">{solved ? item.sum : '?'}</span>
          </div>
          <p className="mini-stage-hint">提示：{item.leftCount} 凑成 10 需要几个？</p>
        </div>
      );
    }

    return (
      <div className="quiz-mini-stage formula-preview">
        <div className="apple-cluster">
          <div className="cluster-box">
            <div className="cluster-dots">
              {Array.from({ length: item.leftCount }, (_, i) => (
                <AppleIcon key={i} size={23} variant="red" />
              ))}
            </div>
            <span className="cluster-label">{item.leftCount} 个</span>
          </div>
          <span className="cluster-plus">+</span>
          <div className="cluster-box">
            <div className="cluster-dots">
              {Array.from({ length: item.rightCount }, (_, i) => (
                <AppleIcon key={i} size={23} variant="gold" />
              ))}
            </div>
            <span className="cluster-label">{item.rightCount} 个</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="quiz-act">
      <div className="act-progress-row">
        <span className="act-pill-badge">
          闯关答题 · {idx + 1}/{items.length}
        </span>
        <div className="quiz-progress-dots">
          {items.map((it, i) => (
            <span
              key={it.id}
              className={`q-dot ${i === idx ? 'current' : ''} ${i < idx || (i === idx && solved) ? 'done' : ''}`}
            />
          ))}
        </div>
      </div>

      <div className="quiz-card">
        {solved && (
          <div className="confetti-layer" aria-hidden="true">
            {confettiPieces.map((p) => (
              <span
                key={p.id}
                className="confetti-piece"
                style={{
                  left: `${p.left}%`,
                  animationDelay: `${p.delay}s`,
                  backgroundColor: p.color,
                  transform: `rotate(${p.rot}deg)`,
                }}
              />
            ))}
          </div>
        )}

        <div className="quiz-q-header">
          <span className="quiz-kind-chip">
            <RubyText text={item.badgeRuby} showPinyin={showPinyin} />
          </span>
          <button
            type="button"
            className="mini-replay-btn"
            onClick={() =>
              audioManager.playClip(
                item.promptAudio,
                `quiz:${item.id}:prompt`,
                stripRuby(item.questionRuby)
              )
            }
          >
            <Volume2 size={15} /> 读题
          </button>
        </div>

        <h3 className="quiz-question">
          <RubyText text={item.questionRuby} showPinyin={showPinyin} />
        </h3>

        {renderVisual()}

        {needsPackingFirst && (
          <div className="step-lock-banner">
            <Sparkles size={15} color="#cf7e19" />
            <span>先点右边金色苹果装满 10 格木箱，再选答案！</span>
          </div>
        )}

        <div
          className={`quiz-choices ${
            item.choices.length === 4 && item.kind !== 'oe_pick_num'
              ? 'cols-4'
              : item.choices.length === 2 || item.kind === 'oe_pick_num'
              ? 'cols-2'
              : item.kind === 'zero_basket'
              ? 'cols-3'
              : 'cols-1'
          } ${needsPackingFirst ? 'dimmed-choices' : ''}`}
        >
          {item.choices.map((c) => {
            const isPicked = selectedId === c.id;
            const isRightShown = solved && c.isCorrect;
            const isShaking = shakeId === c.id;
            return (
              <button
                key={c.id}
                type="button"
                disabled={needsPackingFirst || solved}
                className={`choice-btn ${isRightShown ? 'correct' : ''} ${
                  isPicked && !c.isCorrect ? 'gentle-wrong' : ''
                } ${isShaking ? 'shake-soft' : ''}`}
                onClick={() => handleSelect(c.id, c.isCorrect)}
              >
                <span className="choice-main">
                  {isRightShown && <Check size={18} strokeWidth={3} />}
                  {c.label}
                </span>
                {c.dotCount !== undefined && (
                  <span className="oe-choice-dots" aria-hidden="true">
                    {Array.from({ length: Math.floor(c.dotCount / 2) }, (_, pi) => (
                      <span key={pi} className="oe-dot-pair">
                        <i className="oe-dot" />
                        <i className="oe-dot" />
                      </span>
                    ))}
                    {c.dotCount % 2 === 1 && <i className="oe-dot lonely" />}
                  </span>
                )}
                {c.subLabel && <span className="choice-sub">{c.subLabel}</span>}
              </button>
            );
          })}
        </div>

        {feedbackRuby && (
          <div className={`quiz-feedback-row ${solved ? 'ok' : 'hint'}`}>
            <img
              src={feedbackAvatarUrl(feedbackSpeaker, solved)}
              alt=""
              className="feedback-avatar"
            />
            <div className="feedback-text">
              <RubyText text={feedbackRuby} showPinyin={showPinyin} />
            </div>
          </div>
        )}

        <div className="quiz-footer-actions">
          <button
            type="button"
            className="explain-link-btn"
            onClick={() => {
              sfx.playTap();
              setShowExplain(true);
            }}
          >
            <Lightbulb size={17} /> 听听为什么
          </button>

          {solved && (
            <button type="button" className="primary-pill-btn" onClick={handleNext}>
              {idx < items.length - 1 ? '下一题' : '去领魔法勋章'}
              <ArrowRight size={19} />
            </button>
          )}
        </div>
      </div>

      {showExplain && (
        <ExplainModal
          visual={item.explain}
          masterSpritePrefix={masterSpritePrefix}
          masterTitle={explainTitle}
          showPinyin={showPinyin}
          onClose={() => {
            setShowExplain(false);
            if (!solved) {
              audioManager.playClip(
                item.promptAudio,
                `quiz:${item.id}:prompt`,
                stripRuby(item.questionRuby)
              );
            }
          }}
          closeLabel={solved ? '看懂啦，关闭' : '学会啦，我再试试'}
        />
      )}
    </div>
  );
};
