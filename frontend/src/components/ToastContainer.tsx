import React from 'react';
import ToastComponent, { Toast } from './Toast';

interface ToastContainerProps {
  toasts: Toast[];
  onRemove: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onRemove }) => {
  React.useEffect(() => {
    const need = sessionStorage.getItem('needLoginToast');
    if (need) {
      sessionStorage.removeItem('needLoginToast');
      window.dispatchEvent(new CustomEvent('toast:add', { detail: { type: 'warning', message: 'Vui lòng đăng nhập để tiếp tục', duration: 3000 } }));
    }
  }, []);
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2">
      {toasts.map((toast) => (
        <ToastComponent
          key={toast.id}
          toast={toast}
          onRemove={onRemove}
        />
      ))}
    </div>
  );
};

export default ToastContainer;

