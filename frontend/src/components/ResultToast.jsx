import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle } from 'lucide-react';

const ResultToast = ({ result, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 5000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className={`result-toast ${result.success ? 'success' : 'error'} animate-slide-in`}>
      <div className="toast-content">
        <div className="toast-icon">
          {result.success ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
        </div>
        <div className="toast-message">
          <p className="toast-title">{result.message}</p>
          {result.details && result.details.errors && result.details.errors.length > 0 && (
            <div className="toast-details">
              <p>失败的文件:</p>
              <ul>
                {result.details.errors.map((error, index) => (
                  <li key={index}>{error.filename}: {error.error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
      <button onClick={onClose} className="toast-close">
        <X size={16} />
      </button>
    </div>
  );
};

export default ResultToast;