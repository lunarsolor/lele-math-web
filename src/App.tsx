import React, { useEffect, useState } from 'react';
import { LESSONS } from './data/lesson01';
import type { ActId, ProgressState } from './types/course';
import {
  getLessonProgress,
  isAuthenticated,
  loadProgress,
  logoutAccount,
  resetLessonProgress,
  saveProgress,
  updateLessonProgress,
} from './lib/storage';
import { audioManager } from './lib/audioManager';
import { LoginGate } from './components/LoginGate';
import { CourseMap } from './components/CourseMap';
import { LessonShell } from './components/LessonShell';
import { StoryAct } from './components/StoryAct';
import { PlaygroundAct } from './components/PlaygroundAct';
import { QuizAct } from './components/QuizAct';
import { RecapAct } from './components/RecapAct';
import { ParentDrawer } from './components/ParentDrawer';

export const App: React.FC = () => {
  const [authed, setAuthed] = useState<boolean>(() => isAuthenticated());
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [activeAct, setActiveAct] = useState<ActId>('story');
  const [showParent, setShowParent] = useState(false);

  const activeLesson = activeLessonId ? LESSONS[activeLessonId] : LESSONS.lesson01;
  const lessonProg = getLessonProgress(progress, activeLesson.id);

  useEffect(() => {
    audioManager.setMuted(progress.muted);
  }, [progress.muted]);

  const handleToggleMute = () => {
    setProgress((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveProgress(next);
      return next;
    });
  };

  const handleTogglePinyin = () => {
    setProgress((prev) => {
      const next = { ...prev, pinyinEnabled: !prev.pinyinEnabled };
      saveProgress(next);
      return next;
    });
  };

  const handleSelectAct = (act: ActId) => {
    audioManager.stopVoice();
    setActiveAct(act);
    if (activeLessonId) {
      setProgress((prev) => updateLessonProgress(prev, activeLessonId, { lastAct: act }));
    }
  };

  const handleOpenLesson = (lessonId: string) => {
    audioManager.unlockAndStartBgm();
    setActiveLessonId(lessonId);
    setActiveAct('story');
  };

  const handleBackHome = () => {
    audioManager.stopVoice();
    setActiveLessonId(null);
  };

  const handleQuizComplete = (firstTryCount: number) => {
    const earnedStars = Math.max(3, Math.min(5, firstTryCount));
    setProgress((prev) =>
      updateLessonProgress(prev, activeLesson.id, {
        stars: earnedStars,
        quizBestCount: firstTryCount,
        completed: true,
      })
    );
    setActiveAct('recap');
  };

  const handleUnlockMedal = () => {
    setProgress((prev) =>
      updateLessonProgress(prev, activeLesson.id, {
        medalUnlocked: true,
        completed: true,
        stars: Math.max(3, getLessonProgress(prev, activeLesson.id).stars),
      })
    );
  };

  const handleResetProgress = () => {
    setProgress((prev) => resetLessonProgress(prev, activeLesson.id));
    setActiveAct('story');
  };

  const handleLogout = () => {
    audioManager.stopVoice();
    logoutAccount();
    setActiveLessonId(null);
    setAuthed(false);
  };

  return (
    <div className="viewport-backdrop">
      <div className="phone-frame">
        {!authed ? (
          <LoginGate
            onSuccess={() => {
              setAuthed(true);
            }}
          />
        ) : !activeLessonId ? (
          <CourseMap
            progress={progress}
            onToggleMute={handleToggleMute}
            onTogglePinyin={handleTogglePinyin}
            onOpenParent={() => setShowParent(true)}
            onOpenLesson={handleOpenLesson}
          />
        ) : (
          <LessonShell
            activeAct={activeAct}
            showPinyin={progress.pinyinEnabled}
            muted={progress.muted}
            onSelectAct={handleSelectAct}
            onBackHome={handleBackHome}
            onTogglePinyin={handleTogglePinyin}
            onToggleMute={handleToggleMute}
            onOpenParent={() => setShowParent(true)}
          >
            {activeAct === 'story' && (
              <StoryAct
                pages={activeLesson.storyPages}
                showPinyin={progress.pinyinEnabled}
                onFinish={() => handleSelectAct('lab')}
              />
            )}
            {activeAct === 'lab' && (
              <PlaygroundAct
                rounds={activeLesson.labRounds}
                showPinyin={progress.pinyinEnabled}
                onFinish={() => handleSelectAct('quiz')}
              />
            )}
            {activeAct === 'quiz' && (
              <QuizAct
                items={activeLesson.quizItems}
                praiseClips={activeLesson.praiseClips}
                showPinyin={progress.pinyinEnabled}
                onComplete={handleQuizComplete}
              />
            )}
            {activeAct === 'recap' && (
              <RecapAct
                lesson={activeLesson}
                stars={Math.max(3, lessonProg.stars)}
                showPinyin={progress.pinyinEnabled}
                onUnlockMedal={handleUnlockMedal}
                onGoHome={handleBackHome}
                onReplayStory={() => handleSelectAct('story')}
              />
            )}
          </LessonShell>
        )}

        {showParent && (
          <ParentDrawer
            guide={activeLesson.parentGuide}
            onClose={() => setShowParent(false)}
            onResetProgress={handleResetProgress}
            onLogout={handleLogout}
          />
        )}
      </div>
    </div>
  );
};

export default App;
