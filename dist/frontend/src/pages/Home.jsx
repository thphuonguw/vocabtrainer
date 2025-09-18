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
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = __importStar(require("react"));
const react_router_dom_1 = require("react-router-dom");
const fa_1 = require("react-icons/fa");
const Header = () => {
    const [isScrolled, setIsScrolled] = (0, react_1.useState)(false);
    (0, react_1.useEffect)(() => {
        const handleScroll = () => {
            const scrollTop = window.scrollY;
            setIsScrolled(scrollTop > 50);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);
    return (<div className="relative overflow-hidden">
      {/* Hero Section */}
      <div className="relative bg-gradient-to-br from-blue-50 via-white to-blue-50 py-24 sm:py-32 px-4 sm:px-6 lg:px-8">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-200/20 rounded-full blur-3xl opacity-60"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-violet-200/20 rounded-full blur-3xl opacity-60"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left">
              <h1 className="text-5xl lg:text-6xl font-black text-gray-900 mb-6 leading-tight tracking-tight">
                <span className="text-[var(--color-gray-900)]">Học tiếng Anh</span>
                <br />
                <span className="text-[var(--color-primary-600)]">thông minh với AI</span>
              </h1>
              <p className="text-xl text-[var(--text-secondary)] mb-8 max-w-lg mx-auto lg:mx-0">
                Khám phá vũ trụ ngôn ngữ với công nghệ AI tiên tiến, giúp bạn chinh phục tiếng Anh một cách hiệu quả và thú vị.
              </p>
              <react_router_dom_1.Link to="/hoc-tu-vung" className="btn btn-primary text-lg inline-flex items-center gap-2">
                <span>🚀</span> Bắt đầu học ngay
              </react_router_dom_1.Link>
            </div>
            <div className="relative flex items-center justify-center">
              <div className="relative w-80 h-80 sm:w-96 sm:h-96">
                <div className="absolute inset-0 bg-white/60 backdrop-blur-md rounded-2xl border border-gray-200/80 shadow-lg"></div>
                <div className="relative z-10 flex items-center justify-center h-full">
                  <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-[var(--color-primary-500)] to-[var(--color-primary-600)] rounded-full flex items-center justify-center shadow-2xl shadow-[var(--color-primary-300)]">
                    <svg className="w-12 h-12 sm:w-16 sm:h-16 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"></path>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"></path>
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>);
};
const Benefits = () => {
    const benefits = [
        {
            icon: "🧠",
            title: "AI Thông Minh",
            description: "Học tập được cá nhân hóa với công nghệ AI tiên tiến, thích ứng với khả năng của bạn."
        },
        {
            icon: "📚",
            title: "Nội Dung Phong Phú",
            description: "Hơn 10,000 từ vựng, 500+ bài học và hàng nghìn câu trắc nghiệm đa dạng."
        },
        {
            icon: "🎯",
            title: "Mục Tiêu Rõ Ràng",
            description: "Đặt mục tiêu học tập cụ thể và theo dõi tiến độ một cách trực quan."
        },
        {
            icon: "🚀",
            title: "Tiến Bộ Nhanh Chóng",
            description: "Phương pháp học tập khoa học giúp bạn ghi nhớ từ vựng lâu dài và hiệu quả."
        }
    ];
    return (<section className="py-20 bg-[var(--bg-surface)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black mb-4">Tại sao chọn <span className="text-[var(--color-primary-600)]">AI Vocaby</span>?</h2>
          <p className="text-xl max-w-3xl mx-auto">Khám phá những lợi ích độc đáo mà chỉ có AI Vocaby mới mang lại.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((b, i) => (<div key={i} className="card-base p-8 text-center">
              <div className="text-4xl mb-4 inline-block">{b.icon}</div>
              <h3 className="text-xl font-bold mb-3">{b.title}</h3>
              <p className="text-base">{b.description}</p>
            </div>))}
        </div>
      </div>
    </section>);
};
const Features = () => {
    const features = [
        {
            icon: "🎮",
            title: "Học Tập Tương Tác",
            description: "Trải nghiệm học tập thú vị với các trò chơi, câu đố và thử thách đa dạng."
        },
        {
            icon: "📊",
            title: "Thống Kê Chi Tiết",
            description: "Theo dõi tiến độ học tập với biểu đồ và báo cáo chi tiết, giúp bạn hiểu rõ điểm mạnh và điểm yếu."
        },
        {
            icon: "🔊",
            title: "Phát Âm Chuẩn Xác",
            description: "Luyện tập phát âm với công nghệ AI nhận diện giọng nói và đưa ra phản hồi tức thì."
        },
        {
            icon: "📱",
            title: "Học Mọi Lúc Mọi Nơi",
            description: "Truy cập ứng dụng từ bất kỳ thiết bị nào, đồng bộ dữ liệu học tập trên tất cả các nền tảng."
        }
    ];
    return (<section className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black mb-4">Tính năng <span className="text-[var(--color-primary-600)]">nổi bật</span></h2>
          <p className="text-xl max-w-3xl mx-auto">Những công cụ mạnh mẽ giúp việc học trở nên hiệu quả và thú vị hơn.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((f, i) => (<div key={i} className="flex items-start space-x-6 p-8 bg-[var(--bg-surface)] rounded-[var(--border-radius)] border border-[var(--border-color)]">
              <div className="text-3xl flex-shrink-0 mt-1">{f.icon}</div>
              <div>
                <h3 className="text-xl font-bold mb-2">{f.title}</h3>
                <p className="text-base">{f.description}</p>
              </div>
            </div>))}
        </div>
      </div>
    </section>);
};
const Testimonials = () => {
    const testimonials = [
        {
            name: "Nguyễn Thị Anh",
            role: "Sinh viên Đại học",
            content: "AI Vocaby đã giúp tôi cải thiện vốn từ vựng tiếng Anh một cách đáng kể. Giao diện đẹp và dễ sử dụng!",
            avatar: "👩‍🎓"
        },
        {
            name: "Trần Văn Bình",
            role: "Nhân viên văn phòng",
            content: "Tôi rất thích cách AI Vocaby cá nhân hóa bài học. Mỗi ngày học 30 phút, sau 3 tháng tôi đã tự tin giao tiếp tiếng Anh.",
            avatar: "👨‍💼"
        },
        {
            name: "Lê Thị Cẩm",
            role: "Giáo viên tiếng Anh",
            content: "Là một giáo viên, tôi đánh giá cao chất lượng nội dung và phương pháp học tập khoa học của AI Vocaby.",
            avatar: "👩‍🏫"
        }
    ];
    return (<section className="py-20 bg-[var(--bg-surface)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black mb-4">Người dùng <span className="text-[var(--color-primary-600)]">nói gì</span>?</h2>
          <p className="text-xl max-w-3xl mx-auto">Hàng nghìn người dùng đã tin tưởng và thành công cùng AI Vocaby.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t, i) => (<div key={i} className="card-base p-8 text-center">
              <div className="text-5xl mb-4">{t.avatar}</div>
              <p className="text-[var(--text-primary)] italic mb-6">"{t.content}"</p>
              <div>
                <h4 className="font-bold text-lg">{t.name}</h4>
                <p className="text-[var(--color-primary-600)] font-semibold">{t.role}</p>
              </div>
            </div>))}
        </div>
      </div>
    </section>);
};
const Highlights = () => {
    const items = [
        { title: 'Tổng số từ vựng', value: '10,000+', color: 'from-violet-600 to-fuchsia-600' },
        { title: 'Bài học đã hoàn thành', value: '500+', color: 'from-blue-600 to-cyan-600' },
        { title: 'Câu hỏi trắc nghiệm', value: '10,000+', color: 'from-green-600 to-teal-600' },
    ];
    return (<section className="py-10 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((it) => (<div key={it.title} className="card-base p-6">
              <div className={`inline-block rounded-md px-3 py-1 text-sm font-bold text-white bg-gradient-to-r ${it.color} mb-3`}>{it.title}</div>
              <div className="text-2xl font-black">{it.value}</div>
            </div>))}
        </div>
      </div>
    </section>);
};
const Categories = () => {
    const tags = ['Food', 'Traveling', 'Sport', 'Animals', 'Health', 'Science', 'Work', 'Other'];
    return (<section className="py-4 bg-white pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-3">
          {tags.map((t) => (<button key={t} className="px-4 py-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--color-gray-100)] text-[var(--text-secondary)] font-semibold hover:border-[var(--color-primary-400)] hover:text-[var(--text-primary)] transition-colors">
              {t}
            </button>))}
        </div>
      </div>
    </section>);
};
const CallToAction = () => {
    const [email, setEmail] = (0, react_1.useState)('');
    const [loading, setLoading] = (0, react_1.useState)(false);
    const handleSubmit = (e) => __awaiter(void 0, void 0, void 0, function* () {
        e.preventDefault();
        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            setEmail('');
            alert('Cảm ơn bạn đã đăng ký! Chúng tôi sẽ liên hệ sớm nhất.');
        }, 2000);
    });
    return (<div className="relative bg-gradient-to-br from-[var(--color-primary-600)] to-[var(--color-primary-800)] py-20 px-4 sm:px-6 lg:px-8">
      <div className="absolute inset-0 overflow-hidden opacity-30">
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-white/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-white/20 rounded-full blur-3xl"></div>
      </div>
      
      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <h2 className="text-4xl lg:text-5xl font-black text-white mb-6">Sẵn sàng nâng cao<br />tiếng Anh của bạn?</h2>
        <p className="text-xl text-white/90 mb-10 max-w-2xl mx-auto">Tham gia ngay hôm nay để trải nghiệm học tập thông minh với công nghệ AI tiên tiến!</p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-4 max-w-md mx-auto">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Nhập email của bạn" className="input-base bg-white/20 border-white/50 text-white placeholder-white/80 focus:ring-white focus:border-white" required disabled={loading}/>
          <button type="submit" className="btn bg-white text-[var(--color-primary-600)] hover:bg-gray-100" disabled={loading}>
            {loading ? 'Đang xử lý...' : 'Đăng ký miễn phí'}
          </button>
        </form>
      </div>
    </div>);
};
const Footer = () => {
    return (<footer className="py-10 bg-[var(--bg-surface)] text-center">
      <p className="text-[var(--text-secondary)] font-semibold">© 2025 AI Vocaby. All rights reserved.</p>
      <div className="mt-4 flex justify-center space-x-4">
        <a href="#" className="text-gray-400 hover:text-gray-600"><fa_1.FaFacebookF /></a>
        <a href="#" className="text-gray-400 hover:text-gray-600"><fa_1.FaTwitter /></a>
        <a href="#" className="text-gray-400 hover:text-gray-600"><fa_1.FaInstagram /></a>
      </div>
      <div className="mt-4 text-sm text-[var(--text-secondary)]">
        <a href="#" className="hover:text-[var(--text-link)]">Về chúng tôi</a> | <a href="#" className="hover:text-[var(--text-link)]">Liên hệ</a> | <a href="#" className="hover:text-[var(--text-link)]">Chính sách bảo mật</a>
      </div>
    </footer>);
};
const Home = () => {
    return (<div className="font-sans bg-white">
      <div className="container mx-auto">
        <Header />
        <Highlights />
        <Benefits />
        <Features />
        <Testimonials />
        <Categories />
        <CallToAction />
        <Footer />
      </div>
    </div>);
};
exports.default = Home;
