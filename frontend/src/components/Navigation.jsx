import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Settings, Upload } from 'lucide-react';
import './Navigation.css';

const Navigation = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', icon: Home, label: '首页' },
    { path: '/admin', icon: Upload, label: '管理' },
  ];

  return (
    <nav className="navigation">
      <div className="nav-brand">
        <h1 className="brand-title">
          <span className="brand-text">成长相册</span>
          <span className="brand-glow"></span>
        </h1>
      </div>
      
      <ul className="nav-links">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <li key={item.path}>
              <Link 
                to={item.path} 
                className={`nav-link ${isActive ? 'active' : ''}`}
              >
                <Icon size={20} />
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default Navigation;