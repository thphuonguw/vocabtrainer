"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = __importStar(require("react"));
const react_router_dom_1 = require("react-router-dom");
const Navbar = () => {
    const [isScrolled, setIsScrolled] = (0, react_1.useState)(false);
    const [user, setUser] = (0, react_1.useState)(null);
    const [showUserMenu, setShowUserMenu] = (0, react_1.useState)(false);
    const location = (0, react_router_dom_1.useLocation)();
    const navigate = (0, react_router_dom_1.useNavigate)();
    (0, react_1.useEffect)(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 50);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);
    // Kiểm tra trạng thái đăng nhập
    (0, react_1.useEffect)(() => {
        const checkAuthStatus = () => {
            const token = localStorage.getItem('token');
            const userData = localStorage.getItem('user');
            if (token && userData) {
                try {
                    const parsedUser = JSON.parse(userData);
                    setUser(parsedUser);
                }
                catch (e) {
                    console.error('Error parsing user data:', e);
                    localStorage.removeItem('token');
                    localStorage.removeItem('user');
                    setUser(null);
                }
            }
            else {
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
        navigate('/home');
        // Dispatch storage event để các component khác cập nhật
        window.dispatchEvent(new Event('storage'));
    };
    // Đổi nền cứng khi không ở trang home để dễ nhìn hơn
    const isHome = location.pathname === '/home' || location.pathname === '/';
    const navClass = isScrolled || !isHome
        ? 'bg-white/90 backdrop-blur-lg border-b border-[var(--border-color)] shadow-md'
        : 'bg-white/60 backdrop-blur-md border-b border-transparent';
    return (<nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${navClass}`}>
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
				<div className="flex justify-between items-center h-16">
					<react_router_dom_1.Link to="/home" className="flex items-center">
						<div className="mr-3">
							<div className="w-10 h-10 bg-gradient-to-br from-[var(--color-primary-600)] to-[var(--color-primary-400)] rounded-xl flex items-center justify-center shadow-lg">
								<svg viewBox="0 0 24 24" className="w-6 h-6 text-white" fill="currentColor">
									<path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
								</svg>
							</div>
						</div>
						<div className="text-2xl font-black text-gray-900">AI Vocaby</div>
					</react_router_dom_1.Link>
					<div className="hidden md:flex items-center space-x-8">
						<react_router_dom_1.Link to="/hoc-tu-vung" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Học từ vựng</react_router_dom_1.Link>
						<react_router_dom_1.Link to="/quiz" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Quiz</react_router_dom_1.Link>
						<react_router_dom_1.Link to="/flashcards" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Flashcard</react_router_dom_1.Link>
						<div className="text-gray-400 font-semibold cursor-not-allowed" title="Sắp ra mắt">Phát âm</div>
						<div className="text-gray-400 font-semibold cursor-not-allowed" title="Sắp ra mắt">Tin tức</div>
						
						{/* Hiển thị user info hoặc login/register */}
						{user ? (<div className="relative">
								<button onClick={() => setShowUserMenu(!showUserMenu)} className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 transition-colors">
									<div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
										{user.name.charAt(0).toUpperCase()}
									</div>
									<span className="font-semibold">{user.name}</span>
									<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
									</svg>
								</button>
								
								{/* User dropdown menu */}
								{showUserMenu && (<div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
										<div className="px-4 py-2 border-b border-gray-100">
											<div className="font-semibold text-gray-900">{user.name}</div>
											<div className="text-sm text-gray-500">{user.email}</div>
										</div>
										<button onClick={handleLogout} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors">
											Đăng xuất
										</button>
									</div>)}
							</div>) : (<>
								<react_router_dom_1.Link to="/login" className="text-gray-600 hover:text-gray-900 transition-colors font-semibold">Đăng nhập</react_router_dom_1.Link>
								<react_router_dom_1.Link to="/register" className="btn btn-primary">Đăng ký</react_router_dom_1.Link>
							</>)}
					</div>
					
					{/* Mobile Menu Button */}
					<div className="md:hidden">
						{user ? (<div className="relative">
								<button onClick={() => setShowUserMenu(!showUserMenu)} className="flex items-center space-x-2 text-gray-800 hover:text-[var(--color-primary-600)]">
									<div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold text-sm">
										{user.name.charAt(0).toUpperCase()}
									</div>
								</button>
								
								{/* Mobile user menu */}
								{showUserMenu && (<div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
										<div className="px-4 py-2 border-b border-gray-100">
											<div className="font-semibold text-gray-900">{user.name}</div>
											<div className="text-sm text-gray-500">{user.email}</div>
										</div>
										<button onClick={handleLogout} className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors">
											Đăng xuất
										</button>
									</div>)}
							</div>) : (<button className="text-gray-800 hover:text-[var(--color-primary-600)]" aria-label="Open menu">
								<svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16"/>
								</svg>
							</button>)}
					</div>
				</div>
			</div>
		</nav>);
};
exports.default = Navbar;
