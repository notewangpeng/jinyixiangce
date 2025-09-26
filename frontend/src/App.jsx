import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import GroupDetailPage from './pages/GroupDetailPage';
import AdminPage from './pages/AdminPage';
import AuthPage from './pages/AuthPage';
import './App.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // 检查认证状态
    const checkAuth = () => {
      const authStatus = sessionStorage.getItem('isAuthenticated');
      setIsAuthenticated(authStatus === 'true');
      setIsLoading(false);
    };

    checkAuth();
  }, []);

  // 认证状态改变时的处理
  const handleAuthChange = (authenticated) => {
    setIsAuthenticated(authenticated);
    if (authenticated) {
      sessionStorage.setItem('isAuthenticated', 'true');
    } else {
      sessionStorage.removeItem('isAuthenticated');
      sessionStorage.removeItem('authToken');
    }
  };

  if (isLoading) {
    return (
      <div className="app">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <main className="main-content">
        <Routes>
          <Route 
            path="/auth" 
            element={<AuthPage onAuthChange={handleAuthChange} />} 
          />
          <Route 
            path="/" 
            element={
              isAuthenticated ? 
                <HomePage onLogout={() => handleAuthChange(false)} /> : 
                <Navigate to="/auth" replace />
            } 
          />
          <Route 
            path="/group/:id" 
            element={
              isAuthenticated ? 
                <GroupDetailPage /> : 
                <Navigate to="/auth" replace />
            } 
          />
          <Route 
            path="/admin" 
            element={
              isAuthenticated ? 
                <AdminPage /> : 
                <Navigate to="/auth" replace />
            } 
          />
        </Routes>
      </main>
    </div>
  );
}

export default App;