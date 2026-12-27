import React, { useEffect } from 'react';
import { Volume2, Star, Home, RotateCcw, Sparkles } from 'lucide-react';
import type { LessonConfig } from '../types/course';
import { RubyText, stripRuby } from './RubyText';
import { MedalBadgeSvg } from './AppleIcon';
import { assetUrl } from '../lib/assets';
import { audioManager } from '../lib/audioManager';
import { sfx } from '../lib/sfx';

interface RecapActProps {
  lesson: LessonConfig;
  stars: number;
  showPinyin: boolean;
  onUnlockMedal: () => void;
  onGoHome: () => void;
  onReplayStory: () => void;
}

export const RecapAct: React.FC<RecapActProps> = ({
  lesson,
  stars,
  showPinyin,
  onUnlockMedal,
  onGoHome,
  onReplayStory,
}) => {
  useEffect(() => {
    sfx.playCorrect();
    onUnlockMedal();
    audioManager.playClip(
      lesson.medalAudio,
      `recap:${lesson.id}:medal`,
      `恭喜你通关啦！点亮了${lesson.medalTitle}勋章！`
    );
    return () => {
      audioManager.stopVoice();
    };
  }, [lesson.id]);

  const playSong = () => {
    audioManager.playClip(
      lesson.songAudio,
      `recap:${lesson.id}:song`,
      lesson.songLines.map((l) => stripRuby(l.rubyText)).join('')
    );
  };

  return (
    <div className="recap-act">
      <div
        className="recap-banner"
        style={{ backgroundImage: `url(${assetUrl(lesson.recapBackground)})` }}
      >
        <div className="recap-banner-overlay" />
        <div className="recap-characters trio">
          <div className="recap-duo-left">
            <img src={assetUrl('sprites/lele_cheer.png')} alt="乐乐欢呼" className="recap-sprite duo" />
            <img src={assetUrl('sprites/duoduo_cheer.png')} alt="朵朵欢呼" className="recap-sprite duo duoduo" />
          </div>
          <div className="recap-medal-wrap float-gentle">
            <MedalBadgeSvg size={104} unlocked symbol={lesson.medalSymbol} />
          </div>
          <img
            src={assetUrl(`sprites/${lesson.masterSpritePrefix}_cheer.png`)}
            alt="大师欢呼"
            className="recap-sprite master"
          />
        </div>
        <div className="recap-title-card">
          <div className="medal-kicker">
            <Sparkles size={14} /> 勋章已点亮
          </div>
          <h2>{lesson.medalTitle}</h2>
          <p>{lesson.medalSubtitle}</p>
          <div className="recap-stars">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star
                key={i}
                size={24}
                fill={i < stars ? '#f5b73b' : '#ebe2cf'}
                color={i < stars ? '#b77718' : '#c6bba5'}
              />
            ))}
          </div>
        </div>
      </div>

      <section className="song-card">
        <div className="song-header">
          <h3>{lesson.songTitle}</h3>
          <button type="button" className="mini-replay-btn big" onClick={playSong}>
            <Volume2 size={17} /> 听儿歌伴读
          </button>
        </div>
        <div className="song-lines">
          {lesson.songLines.map((line, i) => (
            <div key={i} className={`song-line ${i === lesson.songLines.length - 1 ? 'chant' : ''}`}>
              {line.highlight && <span className="song-tag">{line.highlight}</span>}
              <RubyText text={line.rubyText} showPinyin={showPinyin} />
            </div>
          ))}
        </div>
      </section>

      <div className="bottom-nav-row">
        <button type="button" className="secondary-pill-btn" onClick={onReplayStory}>
          <RotateCcw size={18} /> 再看一遍
        </button>
        <button type="button" className="primary-pill-btn" onClick={onGoHome}>
          <Home size={19} /> 返回课程地图
        </button>
      </div>
    </div>
  );
};
