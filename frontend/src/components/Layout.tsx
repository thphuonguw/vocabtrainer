import React from 'react';
import Navbar from './Navbar';
import { GlobalTranslator } from './GlobalTranslator';
import { NotebookProvider } from '../contexts/NotebookContext';
import { ToastProvider } from '../contexts/ToastContext';
import { ThemeProvider } from '../contexts/ThemeContext';
import NotebookPopup from './NotebookPopup';
import { useNotebook } from '../contexts/NotebookContext';

const FloatingNotebookButton: React.FC = () => {
	const { open } = useNotebook();
	return (
		<button
			onClick={open}
			aria-label="Mở sổ tay"
			className="fixed bottom-6 right-6 z-50 p-4 rounded-2xl shadow-xl bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 text-white hover:opacity-90"
		>
			<svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
				<path d="M6 2a2 2 0 00-2 2v16a2 2 0 002 2h11a3 3 0 003-3V6a2 2 0 00-2-2H6z"/>
				<path d="M8 6h8v2H8zM8 10h8v2H8zM8 14h6v2H8z" className="opacity-90"/>
			</svg>
		</button>
	);
};

const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
	return (
		<ThemeProvider>
			<NotebookProvider>
				<div className="font-sans bg-[var(--bg-body)] text-[var(--text-primary)] min-h-screen transition-colors duration-300">
					<ToastProvider>
						<Navbar />
						<main className="pt-16 md:pt-20">{children}</main>
						<GlobalTranslator />
						<NotebookPopup />
						<FloatingNotebookButton />
					</ToastProvider>
				</div>
			</NotebookProvider>
		</ThemeProvider>
	);
};

export default Layout;
