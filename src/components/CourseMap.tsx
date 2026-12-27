import React, { useState } from 'react';
import { Volume2, VolumeX, Star, Lock, Play, BookOpen, ShieldCheck } from 'lucide-react';
import { COURSES } from '../data/courses';
import type { ProgressState } from '../types/course';
import { getLessonProgress, totalStars } from '../lib/storage';
import { assetUrl } from '../lib/assets';
import { sfx } from '../lib/sfx';
import { MedalBadgeSvg } from './AppleIcon';

interface CourseMapProps {
  progress: ProgressState;
  onToggleMute: () => void;
  onTogglePinyin: () => void;
  onOpenParent: () => void;
  onOpenLesson: (lessonId: string) => void;
}

export const CourseMap: React.FC<CourseMapProps> = ({
  progress,
  onToggleMute,
  onTogglePinyin,
  onOpenParent,
  onOpenLesson,
}) => {
  const [toast, setToast] = useState<string | null>(null);
  const stars = totalStars(progress);

  const showSoonToast = (title: string) => {
    sfx.playTap();
    setToast(`《${title}》时光机正在准备中，敬请期待！`);
    setTimeout(() => setToast(null), 2400);
  };

  return (
    <div className="map-screen">
      <header className="top-bar">
        <div className="brand-block">
          <div className="brand-title">乐乐和朵朵的数学时光机</div>
          <div className="star-chip">
            <Star size={13} fill="#f5b73b" color="#d9891e" />
            <span>{stars}</span>
          </div>
        </div>
        <div className="top-actions">
          <button
            type="button"
            className={`pill-toggle ${progress.pinyinEnabled ? 'active' : ''}`}
            onClick={() => {
              sfx.playTap();
              onTogglePinyin();
            }}
            aria-label="切换拼音显示"
          >
            拼
          </button>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onToggleMute}
            aria-label={progress.muted ? '开启声音' : '静音'}
          >
            {progress.muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>
          <button
            type="button"
            className="icon-circle-btn parent-btn"
            onClick={() => {
              sfx.playTap();
              onOpenParent();
            }}
            aria-label="家长陪学卡"
          >
            <ShieldCheck size={18} />
          </button>
        </div>
      </header>

      <div className="map-scroll">
        <section className="map-hero-banner">
          <img
            src={assetUrl('images/scene_zero_01_bazaar.png')}
            alt="星光市集"
            className="map-hero-img"
          />
          <div className="map-hero-grad" />
          <div className="map-hero-duo">
            <img src={assetUrl('sprites/lele_wave.png')} alt="乐乐" className="map-hero-sprite" />
            <img src={assetUrl('sprites/duoduo_wave.png')} alt="朵朵" className="map-hero-sprite duoduo" />
          </div>
          <div className="map-hero-copy">
            <span className="map-hero-badge">从 0 开始 · 趣味数学思维</span>
            <h2>和乐乐朵朵玩数学</h2>
            <p>不刷题不死记 · 发现神奇规律</p>
          </div>
        </section>

        <div className="map-path">
          {COURSES.map((course, idx) => {
            const lp = getLessonProgress(progress, course.id);
            const isUnlocked = course.unlocked;
            return (
              <div key={course.id} className="map-node-row">
                {idx > 0 && <div className="path-connector" aria-hidden="true" />}
                <button
                  type="button"
                  className={`course-card ${isUnlocked ? 'unlocked' : 'locked'}`}
                  style={{ '--accent': course.accentColor } as React.CSSProperties}
                  onClick={() => {
                    if (isUnlocked) {
                      sfx.playPop();
                      onOpenLesson(course.id);
                    } else {
                      showSoonToast(course.title);
                    }
                  }}
                >
                  <div className="course-order">{course.order}</div>
                  <div className="course-main">
                    <div className="course-meta">
                      <span className="course-tag">{course.topicTag}</span>
                      <span className="course-era">{course.masterEra}</span>
                    </div>
                    <h3 className="course-title">{course.title}</h3>
                    <p className="course-sub">
                      {course.masterName} · {course.subtitle}
                    </p>
                    {isUnlocked ? (
                      <div className="course-status-row">
                        <span className="course-stars">
                          {[0, 1, 2, 3, 4].map((s) => (
                            <Star
                              key={s}
                              size={14}
                              fill={s < lp.stars ? '#f5b73b' : '#eadec6'}
                              color={s < lp.stars ? '#cf881b' : '#cbbda0'}
                            />
                          ))}
                        </span>
                        {lp.medalUnlocked && (
                          <span className="course-medal-chip">
                            <MedalBadgeSvg
                              size={18}
                              unlocked
                              symbol={
                                course.id === 'lesson_zero'
                                  ? '0'
                                  : course.id === 'lesson_odd_even'
                                  ? '双'
                                  : '10'
                              }
                            />{' '}
                            已获勋章
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="course-soon-row">
                        <Lock size={13} /> <span>下一趟时光机准备中</span>
                      </div>
                    )}
                  </div>
                  <div className="course-cta-icon">
                    {isUnlocked ? <Play size={20} fill="currentColor" /> : <BookOpen size={18} />}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {toast && (
        <div className="toast-pill" role="status">
          {toast}
        </div>
      )}
    </div>
  );
};
