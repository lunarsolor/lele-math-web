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
    default:
      return 'spk-narrator';
  }
}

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
    currentLine.speaker === 'gauss' || currentLine.speaker === 'brahma';
  const leleSpeaking = playingKey === currentLine.id && currentLine.speaker === 'lele';
  const duoduoSpeaking = playingKey === currentLine.id && currentLine.speaker === 'duoduo';
  const masterSpeaking = playingKey === currentLine.id && isMasterSpeaking;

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

      {/* 4:3 Ghibli Storybook Stage with dual heroes (Lele + Duoduo) & optional master */}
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

      {/* Dialogue Cards */}
      <div className="story-dialogue-area">
        {page.lines.map((line, idx) => {
          const isCurrent = idx === activeLineIdx;
          const isPlaying = playingKey === line.id;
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
                <span className={`speaker-tag ${speakerClass(line.speaker)}`}>{line.speakerLabel}</span>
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
          {pageIdx === pages.length - 1 ? nextActLabel : '下一页'}
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
};
