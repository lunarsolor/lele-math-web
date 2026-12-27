import React from 'react';
import { ChevronLeft, Volume2, VolumeX, ShieldCheck, BookOpen, Wrench, HelpCircle, Award } from 'lucide-react';
import type { ActId } from '../types/course';
import { sfx } from '../lib/sfx';

interface LessonShellProps {
  title: string;
  activeAct: ActId;
  showPinyin: boolean;
  muted: boolean;
  onSelectAct: (act: ActId) => void;
  onBackHome: () => void;
  onTogglePinyin: () => void;
  onToggleMute: () => void;
  onOpenParent: () => void;
  children: React.ReactNode;
}

const ACT_TABS: Array<{ id: ActId; label: string; Icon: typeof BookOpen }> = [
  { id: 'story', label: '听故事', Icon: BookOpen },
  { id: 'lab', label: '玩教具', Icon: Wrench },
  { id: 'quiz', label: '闯关题', Icon: HelpCircle },
  { id: 'recap', label: '领勋章', Icon: Award },
];

export const LessonShell: React.FC<LessonShellProps> = ({
  title,
  activeAct,
  showPinyin,
  muted,
  onSelectAct,
  onBackHome,
  onTogglePinyin,
  onToggleMute,
  onOpenParent,
  children,
}) => {
  return (
    <div className="lesson-shell">
      <header className="top-bar compact">
        <button
          type="button"
          className="icon-circle-btn"
          onClick={() => {
            sfx.playTap();
            onBackHome();
          }}
          aria-label="返回课程地图"
        >
          <ChevronLeft size={22} />
        </button>

        <div className="lesson-top-title">{title}</div>

        <div className="top-actions">
          <button
            type="button"
            className={`pill-toggle ${showPinyin ? 'active' : ''}`}
            onClick={() => {
              sfx.playTap();
              onTogglePinyin();
            }}
            aria-label="切换拼音"
          >
            拼
          </button>
          <button
            type="button"
            className="icon-circle-btn"
            onClick={onToggleMute}
            aria-label={muted ? '开启声音' : '静音'}
          >
            {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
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

      <nav className="act-tab-bar" aria-label="课程四个关卡">
        {ACT_TABS.map(({ id, label, Icon }) => {
          const isActive = activeAct === id;
          return (
            <button
              key={id}
              type="button"
              className={`act-tab ${isActive ? 'active' : ''}`}
              onClick={() => {
                sfx.playTap();
                onSelectAct(id);
              }}
              aria-current={isActive ? 'step' : undefined}
            >
              <Icon size={15} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      <main className="lesson-body">{children}</main>
    </div>
  );
};
