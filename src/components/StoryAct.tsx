import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2, Sparkles } from 'lucide-react';
import type { MasterPrefix, SpeakerId, StoryPage } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { audioManager } from '../lib/audioManager';
import { assetUrl } from '../lib/assets';
import { sfx } from '../lib/sfx';

interface StoryActProps {
  pages: StoryPage[];
  masterSpritePrefix: MasterPrefix;
  masterLabel: string;
  nextActLabel: string;
  showPinyin: boolean;
  onFinish: () => void;
}

function speakerClass(speaker: SpeakerId): string {
  switch (speaker) {
    case 'lele':
      return 'spk-lele';
    case 'duoduo':
      return 'spk-duoduo';
    case 'brahma':
      return 'spk-brahma';
    case 'gauss':
      return 'spk-gauss';
    case 'pytha':
      return 'spk-pytha';
    default:
      return 'spk-narrator';
  }
}

const CIRCLED_NUMS = ['①', '②', '③', '④'];

export const StoryAct: React.FC<StoryActProps> = ({
  pages,
  masterSpritePrefix,
  masterLabel,
  nextActLabel,
  showPinyin,
  onFinish,
}) => {
  const [pageIdx, setPageIdx] = useState(0);
  const [activeLineIdx, setActiveLineIdx] = useState(0);
  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [sparkles, setSparkles] = useState<Array<{ id: number; x: number; y: number }>>([]);

  const page = pages[pageIdx] ?? pages[0];
  const currentLine = page.lines[activeLineIdx] ?? page.lines[0];
  const showMaster = page.showMaster ?? pageIdx >= 1;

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
  }, [pageIdx, page.id]);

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
  const duoduoPose = currentLine.duoduoPose ?? 'wave';
  const masterPose = currentLine.masterPose ?? 'wave';

  const isMasterSpeaking =
    currentLine.speaker === 'gauss' ||
    currentLine.speaker === 'brahma' ||
    currentLine.speaker === 'pytha';
  const leleSpeaking = playingKey === currentLine.id && currentLine.speaker === 'lele';
  const duoduoSpeaking = playingKey === currentLine.id && currentLine.speaker === 'duoduo';
  const masterSpeaking = playingKey === currentLine.id && isMasterSpeaking;
  const isCurrentPlaying = playingKey === currentLine.id;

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

      {/* Viewport-adaptive Ghibli Storybook Stage */}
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
          className={`stage-sprite ${showMaster ? 'trio-lele' : 'duo-left'} ${
            leleSpeaking ? 'speaking' : ''
          } ${currentLine.speaker !== 'lele' && currentLine.speaker !== 'narrator' ? 'dimmed' : ''}`}
        />

        <img
          src={assetUrl(`sprites/duoduo_${duoduoPose}.png`)}
          alt="朵朵"
          className={`stage-sprite ${showMaster ? 'trio-duoduo' : 'duo-right'} ${
            duoduoSpeaking ? 'speaking' : ''
          } ${currentLine.speaker !== 'duoduo' && currentLine.speaker !== 'narrator' ? 'dimmed' : ''}`}
        />

        {showMaster && (
          <img
            src={assetUrl(`sprites/${masterSpritePrefix}_${masterPose}.png`)}
            alt={masterLabel}
            className={`stage-sprite trio-master ${masterSpeaking ? 'speaking' : ''} ${
              !isMasterSpeaking && currentLine.speaker !== 'narrator' ? 'dimmed' : ''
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

      {/* Single focused dialogue card with switchable speaker tabs + inline replay */}
      <div className="story-dialogue-single">
        <div className="dialogue-single-header">
          <div className="speaker-switch-tabs" role="tablist" aria-label="切换本页对话">
            {page.lines.map((line, idx) => {
              const isActive = idx === activeLineIdx;
              const isLinePlaying = playingKey === line.id;
              return (
                <button
                  key={line.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`speaker-switch-tab ${speakerClass(line.speaker)} ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    sfx.playTap();
                    setActiveLineIdx(idx);
                    audioManager.playClip(line.audio, line.id, stripRuby(line.rubyText));
                  }}
                >
                  <span>{CIRCLED_NUMS[idx] ?? idx + 1}</span>
                  <span>{line.speakerLabel}</span>
                  {isLinePlaying && <span className="sound-waves">🔊</span>}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className="mini-replay-btn compact-replay"
            onClick={() => playPageAudio(page)}
            aria-label="重听本页"
          >
            <Volume2 size={15} />
            <span>重听</span>
          </button>
        </div>

        <button
          type="button"
          className="dialogue-single-body"
          onClick={() => {
            audioManager.playClip(
              currentLine.audio,
              currentLine.id,
              stripRuby(currentLine.rubyText)
            );
          }}
        >
          <p className="dialogue-text single">
            <RubyText text={currentLine.rubyText} showPinyin={showPinyin} />
          </p>
          {isCurrentPlaying && <span className="playing-indicator" aria-hidden="true" />}
        </button>
      </div>

      <div className="bottom-nav-row story-nav">
        <button
          type="button"
          className="secondary-pill-btn story-prev-btn"
          onClick={handlePrev}
          disabled={pageIdx === 0}
        >
          <ChevronLeft size={19} /> 上一页
        </button>

        <div className="story-dots compact" aria-label={`第${pageIdx + 1}页，共${pages.length}页`}>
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

        <button type="button" className="primary-pill-btn story-next-btn" onClick={handleNext}>
          {pageIdx === pages.length - 1 ? nextActLabel : '下一页'}
          <ChevronRight size={19} />
        </button>
      </div>
    </div>
  );
};
