import React, { useState } from 'react';
import { X, RotateCcw, LogOut, Heart, MessageCircle, Target } from 'lucide-react';
import type { ParentGuide } from '../types/course';
import { REQUIRED_ACCOUNT_CODE } from '../lib/storage';

interface ParentDrawerProps {
  guide: ParentGuide;
  onClose: () => void;
  onResetProgress: () => void;
  onLogout: () => void;
}

export const ParentDrawer: React.FC<ParentDrawerProps> = ({
  guide,
  onClose,
  onResetProgress,
  onLogout,
}) => {
  const [confirmAction, setConfirmAction] = useState<'reset' | 'logout' | null>(null);

  return (
    <div className="modal-backdrop bottom-sheet-bg" role="dialog" aria-modal="true" aria-label="家长陪学卡">
      <div className="parent-drawer slide-up-card">
        <div className="drawer-header">
          <div>
            <h3>家长陪学卡</h3>
            <p>第 1 课 · 凑十法与 20 以内进位加法</p>
          </div>
          <button type="button" className="icon-circle-btn" onClick={onClose} aria-label="关闭家长陪学卡">
            <X size={20} />
          </button>
        </div>

        <div className="drawer-scroll">
          <div className="guide-section">
            <div className="guide-title">
              <Target size={16} color="#3b7a57" /> 本课教学目标
            </div>
            <p>{guide.goal}</p>
          </div>

          <div className="guide-section tip">
            <div className="guide-title">
              <Heart size={16} color="#d9534f" /> 陪学小贴士
            </div>
            <p>{guide.keyTip}</p>
            <div className="friend-pairs-row">
              {guide.friendPairs.map(([a, b]) => (
                <span key={`${a}-${b}`} className="pair-pill">
                  {a} + {b} = 10
                </span>
              ))}
            </div>
          </div>

          <div className="guide-section">
            <div className="guide-title">
              <MessageCircle size={16} color="#cf7e19" /> 生活中的趣味提问
            </div>
            <ul className="life-q-list">
              {guide.lifeQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </div>

          <div className="drawer-account-box">
            <div className="account-info">
              <span>当前统一门牌号：</span>
              <strong>{REQUIRED_ACCOUNT_CODE}</strong>
              <span className="account-note">（本机已记住登录）</span>
            </div>

            {confirmAction === null ? (
              <div className="drawer-btn-row">
                <button
                  type="button"
                  className="secondary-pill-btn compact"
                  onClick={() => setConfirmAction('reset')}
                >
                  <RotateCcw size={16} /> 重置本课进度
                </button>
                <button
                  type="button"
                  className="danger-outline-btn"
                  onClick={() => setConfirmAction('logout')}
                >
                  <LogOut size={16} /> 退出账号 {REQUIRED_ACCOUNT_CODE}
                </button>
              </div>
            ) : (
              <div className="confirm-strip">
                <span>
                  {confirmAction === 'reset'
                    ? '确定清空本课星星与勋章记录吗？'
                    : '确定退出并回到门牌号输入页吗？'}
                </span>
                <div className="confirm-actions">
                  <button
                    type="button"
                    className="confirm-cancel"
                    onClick={() => setConfirmAction(null)}
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    className="confirm-yes"
                    onClick={() => {
                      if (confirmAction === 'reset') {
                        onResetProgress();
                      } else {
                        onLogout();
                      }
                      setConfirmAction(null);
                      onClose();
                    }}
                  >
                    确定
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
