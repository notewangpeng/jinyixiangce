import React, { useState, useEffect } from 'react';
import { Lock, Eye, EyeOff, AlertCircle } from 'lucide-react';
import './AuthModal.css';

const AuthModal = ({ onSuccess, onClose }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // 移除自动token检查，每次都需要重新输入密码

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!password.trim()) {
      setError('请输入密码');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });
      
      const result = await response.json();
      
      if (result.success) {
        // 保存token到本地存储
        localStorage.setItem('admin_token', result.data.token);
        onSuccess();
      } else {
        setError(result.message || '密码验证失败');
      }
    } catch (error) {
      console.error('认证请求失败:', error);
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSubmit(e);
    }
  };

  return (
    <div className="auth-modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="auth-modal">
        <div className="auth-header">
          <div className="auth-icon">
            <Lock size={24} />
          </div>
          <h2>管理员验证</h2>
          <p>请输入管理密码以访问管理页面</p>
        </div>
        
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="password-field">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="输入管理密码"
              autoFocus
              disabled={loading}
            />
            <button
              type="button"
              className="toggle-password"
              onClick={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          
          {error && (
            <div className="auth-error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}
          
          <button
            type="submit"
            className="auth-submit"
            disabled={loading || !password.trim()}
          >
            {loading ? (
              <>
                <div className="loading-spinner"></div>
                验证中...
              </>
            ) : (
              '确认'
            )}
          </button>
        </form>
        
        <div className="auth-footer">
          <p>密码可通过环境变量 ADMIN_PASSWORD 配置</p>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;