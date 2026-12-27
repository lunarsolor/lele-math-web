import React, { useEffect, useState } from 'react';
import { Delete, Sparkles, ArrowRight } from 'lucide-react';
import { assetUrl } from '../lib/assets';
import { verifyAccount } from '../lib/storage';
import { sfx } from '../lib/sfx';
import { audioManager } from '../lib/audioManager';

interface LoginGateProps {
  onSuccess: () => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({ onSuccess }) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);

  const triggerSubmit = (inputCode: string) => {
    audioManager.unlockAndStartBgm();
    if (verifyAccount(inputCode)) {
      sfx.playCorrect();
      onSuccess();
      return;
    }
    sfx.playGentleNudge();
    setError('门牌号好像不对哦，请再试一次（提示：404）');
    setShake(true);
    setTimeout(() => setShake(false), 450);
    setCode('');
  };

  const handleDigit = (d: string) => {
    sfx.playTap();
    setError('');
    setCode((prev) => (prev.length < 4 ? prev + d : prev));
  };

  const handleBackspace = () => {
    sfx.playTap();
    setError('');
    setCode((prev) => prev.slice(0, -1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        handleBackspace();
      } else if (e.key === 'Enter' && code.length > 0) {
        triggerSubmit(code);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

  return (
    <div
      className="login-screen"
      style={{ backgroundImage: `url(${assetUrl('images/cover_gate.png')})` }}
    >
      <div className="login-overlay" />
      <div className="login-content">
        <div className="login-hero">
          <div className="series-pill">
            <Sparkles size={14} /> 乐乐的数学时光机
          </div>
          <h1 className="login-title">星光苹果园</h1>
          <p className="login-subtitle">输入时光机门牌号，同设备下次免输入</p>
        </div>

        <div className="login-lele-row">
          <img
            src={assetUrl('sprites/lele_wave.png')}
            alt="乐乐挥手"
            className="login-lele-sprite float-gentle"
          />
          <div className={`gate-display-card ${shake ? 'shake-soft' : ''}`}>
            <div className="gate-label">门牌号</div>
            <div className="gate-slots" aria-label={`已输入 ${code || '空'}`}>
              {[0, 1, 2].map((i) => (
                <div key={i} className={`gate-slot ${code[i] ? 'filled' : ''}`}>
                  {code[i] ?? '·'}
                </div>
              ))}
            </div>
            {error ? (
              <p className="gate-error" role="alert">{error}</p>
            ) : (
              <p className="gate-hint">本机记住登录，随时陪娃学数学</p>
            )}
          </div>
        </div>

        <div className="keypad-card">
          <div className="keypad-grid">
            {keys.map((k) => (
              <button
                key={k}
                type="button"
                className="keypad-btn"
                onClick={() => handleDigit(k)}
              >
                {k}
              </button>
            ))}
            <button
              type="button"
              className="keypad-btn fn"
              onClick={handleBackspace}
              aria-label="退格"
            >
              <Delete size={22} />
            </button>
            <button
              type="button"
              className="keypad-btn"
              onClick={() => handleDigit('0')}
            >
              0
            </button>
            <button
              type="button"
              className="keypad-btn go"
              disabled={code.length === 0}
              onClick={() => triggerSubmit(code)}
              aria-label="出发进入课件"
            >
              <ArrowRight size={22} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
