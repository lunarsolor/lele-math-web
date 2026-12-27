import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, Sparkles } from 'lucide-react';
import type { StoryPage } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';
import { sfx } from '../lib/sfx';

interface StoryActProps {
  pages: StoryPage[];
  showPinyin: boolean;
  onFinish: () => void;
}

export const StoryAct: React.FC<StoryActProps> = ({ pages, showPinyin, onFinish }) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [sparkles, setSparkles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  const page = pages[pageIdx];
  const currentLine = page.lines[activeLineIdx] ?? page.lines[0];

  useEffect(() => {
    const unsub = audioManager.subscribe(setPlayingKey);
    return unsub;
  }, []);

  const playPageAudio = (p: StoryPage) => {
    setActiveLineIdx(0);
    audioManager.playSequence(
      p.lines.map((l) => ({
        audio: l.audio,
        key: l.id,
        fallbackText: stripRuby(l.rubyText),
      })),
      (idx) => setActiveLineIdx(idx)
    );
  };

  useEffect(() => {
    playPageAudio(page);
    return () => {
      audioManager.stopVoice();
    };
  }, [pageIdx]);

  const handleStageTap = (e: React.MouseEvent<HTMLDivElement>) => {
    sfx.playTap();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    const id = Date.now() + Math.random();
    setSparkles((prev) => [...prev.slice(-6), { id, x, y }]);
    setTimeout(() => {
      setSparkles((prev) => prev.filter((s) => s.id !== id));
    }, 850);
  };

  const lelePose = currentLine.lelePose ?? 'wave';
  const gaussPose = currentLine.gaussPose ?? 'wave';
  const leleSpeaking = playingKey === currentLine.id && currentLine.speaker === 'lele';
  const gaussSpeaking = playingKey === currentLine.id && currentLine.speaker === 'gauss';

  const handlePrev = () => {
    if (pageIdx > 0) {
      sfx.playTap();
      setPageIdx((i) => i - 1);
    }
  };

  const handleNext = () => {
    sfx.playPop();
    if (pageIdx < pages.length - 1) {
      setPageIdx((i) => i + 1);
    } else {
      onFinish();
    }
  };

  return (
    <div className="story-act">
      <div className="story-header-row">
        <RubyText text={page.titleRuby} showPinyin={showPinyin} className="story-page-title" />
        {page.stickerNote && <span className="story-sticker">{page.stickerNote}</span>}
      </div>

      {/* 4:3 Ghibli Storybook Stage */}
      <div className="story-stage" onClick={handleStageTap}>
        <img
          src={assetUrl(page.background)}
          alt={stripRuby(page.titleRuby)}
          className="story-bg-img"
        />
        <div className="story-stage-vignette" />

        <img
          src={assetUrl(`sprites/lele_${lelePose}.png`)}
          alt="乐乐"
          className={`stage-sprite sprite-left ${leleSpeaking ? 'speaking' : ''} ${
            currentLine.speaker === 'gauss' ? 'dimmed' : ''
          }`}
        />

        {pageIdx >= 1 && (
          <img
            src={assetUrl(`sprites/gauss_${gaussPose}.png`)}
            alt="少年高斯哥哥"
            className={`stage-sprite sprite-right ${gaussSpeaking ? 'speaking' : ''} ${
              currentLine.speaker === 'lele' ? 'dimmed' : ''
            }`}
          />
        )}

        {sparkles.map((s) => (
          <span
            key={s.id}
            className="stage-tap-sparkle"
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
            aria-hidden="true"
          >
            <Sparkles size={24} color="#ffe77a" />
          </span>
        ))}
      </div>

      {/* Dialogue Cards */}
      <div className="story-dialogue-area">
        {page.lines.map((line, idx) => {
          const isCurrent = idx === activeLineIdx;
          const isPlaying = playingKey === line.id;
          const cls =
            line.speaker === 'lele'
              ? 'spk-lele'
              : line.speaker === 'gauss'
              ? 'spk-gauss'
              : 'spk-narrator';
          return (
            <button
              key={line.id}
              type="button"
              className={`dialogue-bubble ${isCurrent ? 'active' : ''}`}
              onClick={() => {
                setActiveLineIdx(idx);
                audioManager.playClip(line.audio, line.id, stripRuby(line.rubyText));
              }}
            >
              <div className="dialogue-meta">
                <span className={`speaker-tag ${cls}`}>{line.speakerLabel}</span>
                {isPlaying && <span className="sound-waves">🔊</span>}
              </div>
              <p className="dialogue-text">
                <RubyText text={line.rubyText} showPinyin={showPinyin} />
              </p>
            </button>
          );
        })}

        <div className="story-controls-bar">
          <button
            type="button"
            className="mini-replay-btn big"
            onClick={() => playPageAudio(page)}
          >
            <Volume2 size={18} />
            <span>重听本页</span>
          </button>

          <div className="story-dots" aria-label={`第${pageIdx + 1}页，共${pages.length}页`}>
            {pages.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className={`story-dot ${i === pageIdx ? 'active' : ''}`}
                onClick={() => {
                  sfx.playTap();
                  setPageIdx(i);
                }}
                aria-label={`跳到第${i + 1}页`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="bottom-nav-row">
        <button
          type="button"
          className="secondary-pill-btn"
          onClick={handlePrev}
          disabled={pageIdx === 0}
        >
          <ChevronLeft size={20} /> 上一页
        </button>
        <button type="button" className="primary-pill-btn" onClick={handleNext}>
          {pageIdx === pages.length - 1 ? '去玩十格教具' : '下一页'}
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
};
