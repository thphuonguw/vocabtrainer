import React, { createContext, useContext } from 'react';
import { useToast } from '../hooks/useToast';
import ToastContainer from '../components/ToastContainer';

interface ToastContextState {
	success: (message: string, duration?: number) => string;
	error: (message: string, duration?: number) => string;
	warning: (message: string, duration?: number) => string;
	info: (message: string, duration?: number) => string;
}

const ToastContext = createContext<ToastContextState | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	const { toasts, removeToast, success, error, warning, info } = useToast();

	// Lắng nghe sự kiện toàn cục để thêm toast (cho RequireAuth)
	React.useEffect(() => {
		const handler = (e: Event) => {
			const detail = (e as CustomEvent).detail || {};
			const type = detail.type || 'info';
			const message = detail.message || '';
			const duration = detail.duration || 3000;
			if (type === 'success') success(message, duration);
			else if (type === 'error') error(message, duration);
			else if (type === 'warning') warning(message, duration);
			else info(message, duration);
		};
		window.addEventListener('toast:add', handler as EventListener);
		return () => window.removeEventListener('toast:add', handler as EventListener);
	}, [success, error, warning, info]);
	return (
		<ToastContext.Provider value={{ success, error, warning, info }}>
			{children}
			<ToastContainer toasts={toasts} onRemove={removeToast} />
		</ToastContext.Provider>
	);
};

export const useToastContext = () => {
	const ctx = useContext(ToastContext);
	if (!ctx) throw new Error('useToastContext must be used within ToastProvider');
	return ctx;
};



