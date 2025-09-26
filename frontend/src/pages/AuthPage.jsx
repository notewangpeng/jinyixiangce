import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff } from 'lucide-react';
import './AuthPage.css';

const AuthPage = ({ onAuthChange }) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // 检查是否已经验证过
  useEffect(() => {
    const isAuthenticated = sessionStorage.getItem('isAuthenticated');
    if (isAuthenticated === 'true') {
      navigate('/');
    }
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('请输入密码');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/verify-homepage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (data.success) {
        // 验证成功，保存认证状态和token
        sessionStorage.setItem('isAuthenticated', 'true');
        sessionStorage.setItem('authToken', data.data.token);
        onAuthChange && onAuthChange(true);
        navigate('/');
      } else {
        setError(data.message || '密码错误');
      }
    } catch (error) {
      console.error('验证失败:', error);
      setError('验证失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword(!showPassword);
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-header">
          <div className="auth-icon">
            <Lock size={48} />
          </div>
          <h1>今宜相册</h1>
          <p>请输入密码以访问私人相册</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <div className="password-input-container">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="请输入访问密码"
                className="password-input"
                disabled={isLoading}
                autoFocus
              />
              <button
                type="button"
                onClick={togglePasswordVisibility}
                className="password-toggle"
                disabled={isLoading}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <button
            type="submit"
            className={`auth-submit-button ${isLoading ? 'loading' : ''}`}
            disabled={isLoading || !password.trim()}
          >
            {isLoading ? '验证中...' : '进入相册'}
          </button>
        </form>

        <div className="auth-footer">
          <p>私人相册，请勿分享密码</p>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
