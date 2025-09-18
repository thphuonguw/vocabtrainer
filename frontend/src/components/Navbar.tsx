import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useNotebook } from '../contexts/NotebookContext';
import { useTheme } from '../contexts/ThemeContext';
import { Sun, Moon, Monitor } from 'lucide-react';

interface User {
  id: string;
  email: string;
  name: string;
  role?: 'user' | 'admin';
}

const Navbar: React.FC = () => {
	const [isScrolled, setIsScrolled] = useState(false);
	const [user, setUser] = useState<User | null>(null);
	const [showUserMenu, setShowUserMenu] = useState(false);
	const [isMobileOpen, setIsMobileOpen] = useState(false);
	const location = useLocation();
	const navigate = useNavigate();
	const { open } = useNotebook();
	const { theme, actualTheme, setTheme, toggleTheme } = useTheme();

	useEffect(() => {
		const handleScroll = () => {
			setIsScrolled(window.scrollY > 50);
		};
		window.addEventListener('scroll', handleScroll);
		return () => window.removeEventListener('scroll', handleScroll);
	}, []);

	// Theme context handles dark mode logic

	// Kiểm tra trạng thái đăng nhập
	useEffect(() => {
		const checkAuthStatus = () => {
			const token = localStorage.getItem('token');
			const userData = localStorage.getItem('user');
			
			if (token && userData) {
				try {
					const parsedUser = JSON.parse(userData);
					setUser(parsedUser);
				} catch (e) {
					console.error('Error parsing user data:', e);
					localStorage.removeItem('token');
					localStorage.removeItem('user');
					setUser(null);
				}
			} else {
				setUser(null);
			}
		};

		checkAuthStatus();
		
		// Lắng nghe sự kiện storage để cập nhật khi login/logout
		window.addEventListener('storage', checkAuthStatus);
		return () => window.removeEventListener('storage', checkAuthStatus);
	}, []);

	const handleLogout = () => {
		localStorage.removeItem('token');
		localStorage.removeItem('user');
		setUser(null);
		setShowUserMenu(false);
		setIsMobileOpen(false);
		navigate('/home');
		
		// Dispatch storage event để các component khác cập nhật
		window.dispatchEvent(new Event('storage'));
	};

	// Theme toggle handled by ThemeContext

	// Đổi nền cứng khi không ở trang home để dễ nhìn hơn
	const isHome = location.pathname === '/home' || location.pathname === '/';
	const navClass = isScrolled || !isHome
		? 'bg-[var(--bg-card)]/90 backdrop-blur-lg border-b border-[var(--border-color)] shadow-md'
		: 'bg-[var(--bg-card)]/60 backdrop-blur-md border-b border-transparent';

	const NavLinks = () => (
		<>
			<Link to="/hoc-tu-vung" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Học từ vựng</Link>
			<Link to="/hoc-theo-chu-de" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Chủ đề</Link>
			<Link to="/quiz" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Quiz</Link>
			<Link to="/flashcards" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Flashcard</Link>
			<Link to="/tu-dien" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Từ điển</Link>
			<Link to="/pronunciation" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Phát âm</Link>
			<Link to="/hoc-tu-tin-tuc" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Tin tức</Link>
			<Link to="/stats" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Thống kê</Link>
			{user?.role === 'admin' && (
				<Link to="/admin" className="text-blue-600 hover:text-blue-800 transition-colors font-semibold">Admin</Link>
			)}
		</>
	);

	return (
		<nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${navClass}`}>
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex justify-between items-center h-16">
					<Link to="/home" className="flex items-center group">
						<div className="mr-3">
							<div className="w-11 h-11 bg-gradient-to-br from-blue-400 via-purple-400 to-pink-400 rounded-2xl flex items-center justify-center shadow-lg group-hover:shadow-xl transform group-hover:translate-y-1 transition-all duration-300">
								<span className="text-xl">🚀</span>
							</div>
						</div>
						<div className="text-xl font-black">
							<span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
								EnglishVocab
							</span>
						</div>
					</Link>
					<div className="hidden md:flex items-center space-x-8">
						<NavLinks />
						{/* ĐÃ BỎ NÚT SỔ TAY TRÊN MENU */}
						
						{/* Theme Toggle */}
						<div className="relative">
							<button
								onClick={toggleTheme}
								className="p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors rounded-lg hover:bg-[var(--bg-surface)]"
								aria-label="Toggle theme"
							>
								{theme === 'light' ? (
									<Sun className="w-5 h-5" />
								) : theme === 'dark' ? (
									<Moon className="w-5 h-5" />
								) : (
									<Monitor className="w-5 h-5" />
								)}
							</button>
						</div>
						
						{/* Hiển thị user info hoặc login/register */}
						{user ? (
							<div className="relative">
								<button
									onClick={() => setShowUserMenu(!showUserMenu)}
									className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 transition-colors"
									aria-haspopup="menu"
									aria-expanded={showUserMenu}
								>
									<div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
										{user.name.charAt(0).toUpperCase()}
									</div>
									<span className="font-semibold">{user.name}</span>
									<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
									</svg>
								</button>
								
								{/* User dropdown menu */}
								{showUserMenu && (
									<div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
										<div className="px-4 py-2 border-b border-gray-100">
											<div className="font-semibold text-gray-900">{user.name}</div>
											<div className="text-sm text-gray-500">{user.email}</div>
										</div>
										<button
											onClick={handleLogout}
											className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
										>
											Đăng xuất
										</button>
									</div>
								)}
							</div>
						) : (
							<>
								<Link to="/login" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Đăng nhập</Link>
								<Link to="/register" className="btn btn-primary">Đăng ký</Link>
							</>
						)}
					</div>
					
					{/* Mobile Menu Button */}
					<button
						className="md:hidden text-gray-800 hover:text-[var(--color-primary-600)]"
						aria-label="Open menu"
						aria-controls="mobile-menu"
						aria-expanded={isMobileOpen}
						onClick={() => setIsMobileOpen(!isMobileOpen)}
					>
						<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
						</svg>
					</button>
				</div>
			</div>

			{/* Overlay */}
			{isMobileOpen && (
				<div className="fixed inset-0 bg-black/30 backdrop-blur-[2px] z-40 md:hidden" onClick={() => setIsMobileOpen(false)} />
			)}

			{/* Mobile panel */}
			<div
				id="mobile-menu"
				className={`md:hidden fixed top-16 left-0 right-0 z-50 transition-transform duration-300 ${isMobileOpen ? 'translate-y-0 opacity-100' : '-translate-y-4 opacity-0 pointer-events-none'}`}
			>
				<div className="mx-4 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-card)] shadow-xl p-4 space-y-4">
					<div className="flex flex-col space-y-3">
						<NavLinks />
						
						{/* Mobile Theme Toggle */}
						<button
							onClick={toggleTheme}
							className="flex items-center gap-3 p-3 text-[var(--text-primary)] hover:text-[var(--text-primary)] font-semibold rounded-xl hover:bg-[var(--bg-surface)] transition-colors"
						>
							{theme === 'light' ? (
								<>
									<Sun className="w-5 h-5" />
									<span>Chế độ sáng</span>
								</>
							) : theme === 'dark' ? (
								<>
									<Moon className="w-5 h-5" />
									<span>Chế độ tối</span>
								</>
							) : (
								<>
									<Monitor className="w-5 h-5" />
									<span>Theo hệ thống</span>
								</>
							)}
						</button>
					</div>
					<div className="border-t border-[var(--border-color)] pt-4">
						{user ? (
							<div className="flex items-center justify-between">
								<div className="flex items-center space-x-3">
									<div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
										{user.name.charAt(0).toUpperCase()}
									</div>
									<div>
										<div className="font-semibold">{user.name}</div>
										<div className="text-sm text-gray-500">{user.email}</div>
									</div>
								</div>
								<button onClick={handleLogout} className="text-red-600 font-semibold">Đăng xuất</button>
							</div>
						) : (
							<div className="flex items-center justify-between">
								<Link to="/login" onClick={() => setIsMobileOpen(false)} className="text-gray-700 font-semibold">Đăng nhập</Link>
								<Link to="/register" onClick={() => setIsMobileOpen(false)} className="btn btn-primary">Đăng ký</Link>
							</div>
						)}
					</div>
				</div>
			</div>
		</nav>
	);
};

export default Navbar;

