import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FaFacebookF, FaTwitter, FaInstagram } from 'react-icons/fa';
// import RecommendationsSection from '../components/RecommendationsSection';

const Header: React.FC = () => {
  const [currentWord, setCurrentWord] = useState(0);
  const motivationalWords = [
    { en: "Dream", vi: "Ước mơ", color: "from-purple-500 to-pink-500" },
    { en: "Success", vi: "Thành công", color: "from-blue-500 to-cyan-500" },
    { en: "Growth", vi: "Phát triển", color: "from-green-500 to-emerald-500" },
    { en: "Future", vi: "Tương lai", color: "from-orange-500 to-red-500" }
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentWord((prev) => (prev + 1) % motivationalWords.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="relative overflow-hidden">
      {/* Enhanced Hero Section */}
      <div className="relative bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)] py-16 sm:py-24 px-4 sm:px-6 lg:px-8">
        {/* Animated Background Elements */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-200/30 to-purple-200/30 rounded-full blur-3xl opacity-60 animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-violet-200/30 to-pink-200/30 rounded-full blur-3xl opacity-60 animate-pulse delay-1000"></div>
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-gradient-to-br from-cyan-200/20 to-blue-200/20 rounded-full blur-3xl opacity-40 animate-pulse delay-2000"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left animate-slideUp">
              {/* Dynamic Greeting */}
              <div className="mb-4">
                <span className="inline-block px-4 py-2 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full text-sm font-semibold text-gray-700 animate-fadeIn">
                  ✨ Chào mừng đến với tương lai của việc học tiếng Anh
                </span>
              </div>
              
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] mb-6 leading-tight tracking-tight">
                <span className="text-[var(--text-primary)]">Learning English</span>
                <br />
                <span className="text-[var(--color-primary-600)] relative">
                  Vocabulary
                  <div className="absolute -bottom-2 left-0 w-full h-1 bg-gradient-to-r from-[var(--color-primary-400)] to-[var(--color-primary-600)] rounded-full animate-pulse"></div>
                </span>
              </h1>
              
              <p className="text-lg sm:text-xl text-[var(--text-secondary)] mb-8 max-w-lg mx-auto lg:mx-0">
                Khám phá vũ trụ ngôn ngữ với công nghệ AI tiên tiến. Hành trình chinh phục tiếng Anh của bạn bắt đầu từ đây! 🌟
              </p>
              
              {/* Animated Word Display */}
              <div className="mb-8">
                <div className="flex items-center justify-center lg:justify-start gap-4">
                  <span className="text-gray-600 font-medium">Từ hôm nay:</span>
                  <div className="relative h-12 w-32">
                    <div className={`absolute inset-0 bg-gradient-to-r ${motivationalWords[currentWord].color} rounded-lg p-3 transform transition-all duration-500 hover:scale-105`}>
                      <div className="text-center">
                        <div className="text-white font-bold text-sm">{motivationalWords[currentWord].en}</div>
                        <div className="text-white/80 text-xs">{motivationalWords[currentWord].vi}</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              
              {/* Enhanced CTA */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                <Link to="/hoc-tu-vung" className="btn btn-primary text-lg inline-flex items-center gap-3 group hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1">
                  <span className="text-2xl group-hover:animate-bounce">🚀</span> 
                  <span>Bắt đầu học ngay</span>
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </Link>
                <button className="text-[var(--color-primary-600)] font-semibold hover:text-[var(--color-primary-700)] transition-colors inline-flex items-center gap-2">
                 
                </button>
              </div>
            </div>
            
            {/* Enhanced Illustration */}
            <div className="relative flex items-center justify-center animate-slideUp delay-200">
              <div className="relative w-80 h-80 sm:w-96 sm:h-96">
                {/* Glass Card */}
                <div className="absolute inset-0 bg-white/70 backdrop-blur-xl rounded-3xl border border-gray-200/50 shadow-2xl"></div>
                
                {/* Floating Elements */}
                <div className="absolute top-8 right-8 w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-lg animate-bounce delay-1000">
                  <span className="text-2xl">⭐</span>
                </div>
                <div className="absolute bottom-8 left-8 w-12 h-12 bg-gradient-to-br from-green-400 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg animate-bounce delay-2000">
                  <span className="text-xl">🎯</span>
                </div>
                <div className="absolute top-1/4 left-4 w-10 h-10 bg-gradient-to-br from-purple-400 to-pink-500 rounded-lg flex items-center justify-center shadow-lg animate-bounce delay-3000">
                  <span className="text-lg">💡</span>
                </div>
                
                {/* Central Icon */}
                <div className="relative z-10 flex items-center justify-center h-full">
                  <div className="w-28 h-28 sm:w-36 sm:h-36 bg-gradient-to-br from-[var(--color-primary-500)] to-[var(--color-primary-600)] rounded-full flex items-center justify-center shadow-2xl hover:scale-110 transition-transform duration-300 cursor-pointer">
                    <svg className="w-14 h-14 sm:w-18 sm:h-18 text-white" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
                    </svg>
                  </div>
                </div>
                
                {/* Progress Ring */}
                <div className="absolute inset-8 border-4 border-dashed border-[var(--color-primary-300)] rounded-full animate-spin-slow opacity-30"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Benefits: React.FC = () => {
  const benefits = [
    {
      icon: "🧠",
      title: "AI Thông Minh",
      description: "Học tập được cá nhân hóa với công nghệ AI tiên tiến, thích ứng với khả năng của bạn.",
      color: "from-purple-500 to-indigo-500",
      bgColor: "bg-purple-50",
      stats: "99% chính xác"
    },
    {
      icon: "📚",
      title: "Nội Dung Phong Phú",
      description: "Hơn 10,000 từ vựng, 500+ bài học và hàng nghìn câu trắc nghiệm đa dạng.",
      color: "from-blue-500 to-cyan-500",
      bgColor: "bg-blue-50",
      stats: "10,000+ từ vựng"
    },
    {
      icon: "🎯",
      title: "Mục Tiêu Rõ Ràng",
      description: "Đặt mục tiêu học tập cụ thể và theo dõi tiến độ một cách trực quan.",
      color: "from-green-500 to-emerald-500",
      bgColor: "bg-green-50",
      stats: "Tiến độ rõ ràng"
    },
    {
      icon: "🚀",
      title: "Tiến Bộ Nhanh Chóng",
      description: "Phương pháp học tập khoa học giúp bạn ghi nhớ từ vựng lâu dài và hiệu quả.",
      color: "from-orange-500 to-red-500",
      bgColor: "bg-orange-50",
      stats: "3x nhanh hơn"
    }
  ];

  return (
    <section className="py-20 bg-[var(--bg-surface)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16 animate-slideUp">
          <div className="mb-4">
            <span className="inline-block px-4 py-2 bg-gradient-to-r from-purple-100 to-blue-100 rounded-full text-sm font-semibold text-gray-700">
              🌟 Điều gì làm nên sự khác biệt?
            </span>
          </div>
        <h2 className="text-4xl lg:text-5xl font-black mb-6">
          Why choose <span className="text-[var(--color-primary-600)] relative">
            EnglishVocab
            <div className="absolute -bottom-1 left-0 w-full h-0.5 bg-gradient-to-r from-[var(--color-primary-400)] to-[var(--color-primary-600)] rounded-full"></div>
          </span>?
        </h2>
        <p className="text-xl text-[var(--text-secondary)] max-w-3xl mx-auto">
          Discover the unique benefits that only EnglishVocab brings to your English learning journey.
        </p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {benefits.map((benefit, index) => (
            <div 
              key={index} 
              className="group relative bg-[var(--bg-card)] rounded-2xl p-8 text-center border border-[var(--border-color)] hover:border-transparent hover:shadow-2xl transition-all duration-500 transform hover:-translate-y-2 animate-slideUp"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Background Gradient on Hover */}
              <div className={`absolute inset-0 bg-gradient-to-br ${benefit.color} opacity-0 group-hover:opacity-5 rounded-2xl transition-opacity duration-500`}></div>
              
              {/* Icon with Animation */}
              <div className="relative mb-6">
                <div className={`w-20 h-20 mx-auto ${benefit.bgColor} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                  <span className="text-4xl group-hover:animate-bounce">{benefit.icon}</span>
                </div>
                
                {/* Stats Badge */}
                <div className={`inline-block px-3 py-1 bg-gradient-to-r ${benefit.color} text-white text-xs font-bold rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300`}>
                  {benefit.stats}
                </div>
              </div>
              
              {/* Content */}
              <h3 className="text-xl font-bold mb-4 text-[var(--text-primary)] group-hover:text-[var(--text-primary)] transition-colors">
                {benefit.title}
              </h3>
              <p className="text-[var(--text-secondary)] leading-relaxed group-hover:text-gray-600 transition-colors">
                {benefit.description}
              </p>
              
              {/* Hover Arrow */}
              <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className={`w-8 h-8 bg-gradient-to-r ${benefit.color} rounded-full flex items-center justify-center`}>
                  <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {/* Trust Indicators */}
        <div className="mt-16 text-center animate-slideUp delay-500">
          <div className="flex flex-wrap justify-center items-center gap-8 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <span className="text-green-500">✓</span>
              <span>100% miễn phí</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✓</span>
              <span>Không quảng cáo</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✓</span>
              <span>Dữ liệu an toàn</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500">✓</span>
              <span>Hỗ trợ 24/7</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

const Features: React.FC = () => {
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

  return (
    <section className="py-20 bg-[var(--bg-body)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black mb-4 text-[var(--text-primary)]">Tính năng <span className="text-[var(--color-primary-600)]">nổi bật</span></h2>
          <p className="text-xl max-w-3xl mx-auto">Những công cụ mạnh mẽ giúp việc học trở nên hiệu quả và thú vị hơn.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {features.map((f, i) => (
            <div key={i} className="flex items-start space-x-6 p-8 bg-[var(--bg-surface)] rounded-[var(--border-radius)] border border-[var(--border-color)]">
              <div className="text-3xl flex-shrink-0 mt-1">{f.icon}</div>
              <div>
                <h3 className="text-xl font-bold mb-2 text-[var(--text-primary)]">{f.title}</h3>
                <p className="text-base text-[var(--text-secondary)]">{f.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Testimonials: React.FC = () => {
  const testimonials = [
    {
      name: "Nguyễn Thị Anh",
      role: "Sinh viên Đại học",
      content: "EnglishVocab đã giúp tôi cải thiện vốn từ vựng tiếng Anh một cách đáng kể. Giao diện đẹp và dễ sử dụng!",
      avatar: "👩‍🎓"
    },
    {
      name: "Trần Văn Bình",
      role: "Nhân viên văn phòng",
      content: "Tôi rất thích cách EnglishVocab cá nhân hóa bài học. Mỗi ngày học 30 phút, sau 3 tháng tôi đã tự tin giao tiếp tiếng Anh.",
      avatar: "👨‍💼"
    },
    {
      name: "Lê Thị Cẩm",
      role: "Giáo viên tiếng Anh",
      content: "Là một giáo viên, tôi đánh giá cao chất lượng nội dung và phương pháp học tập khoa học của EnglishVocab.",
      avatar: "👩‍🏫"
    }
  ];

  return (
    <section className="py-20 bg-[var(--bg-surface)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black mb-4">Người dùng <span className="text-[var(--color-primary-600)]">nói gì</span>?</h2>
          <p className="text-xl max-w-3xl mx-auto">Hàng nghìn người dùng đã tin tưởng và thành công cùng EnglishVocab.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((t, i) => (
            <div key={i} className="card-base p-8 text-center">
              <div className="text-5xl mb-4">{t.avatar}</div>
              <p className="text-[var(--text-primary)] italic mb-6">"{t.content}"</p>
              <div>
                <h4 className="font-bold text-lg">{t.name}</h4>
                <p className="text-[var(--color-primary-600)] font-semibold">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const Highlights: React.FC = () => {
  const items = [
    { title: 'Tổng số từ vựng', value: '10,000+', color: 'from-violet-600 to-fuchsia-600' },
    { title: 'Bài học đã hoàn thành', value: '500+', color: 'from-blue-600 to-cyan-600' },
    { title: 'Câu hỏi trắc nghiệm', value: '10,000+', color: 'from-green-600 to-teal-600' },
  ];

  return (
    <section className="py-10 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {items.map((it) => (
            <div key={it.title} className="card-base p-6">
              <div className={`inline-block rounded-md px-3 py-1 text-sm font-bold text-white bg-gradient-to-r ${it.color} mb-3`}>{it.title}</div>
              <div className="text-2xl font-black">{it.value}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const LearningFeatures: React.FC = () => {
  const features = [
    {
      icon: "📚",
      title: "Học từ vựng",
      description: "Học từ vựng thông minh với AI",
      link: "/hoc-tu-vung",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: "🎯",
      title: "Học theo chủ đề",
      description: "Học từ vựng được phân loại theo chủ đề",
      link: "/hoc-theo-chu-de",
      color: "from-teal-500 to-green-500"
    },
    {
      icon: "🧠",
      title: "Quiz trắc nghiệm",
      description: "Kiểm tra kiến thức với quiz đa dạng",
      link: "/quiz",
      color: "from-purple-500 to-pink-500"
    },
    {
      icon: "🎴",
      title: "Flashcard",
      description: "Ghi nhớ từ vựng với flashcard",
      link: "/flashcards",
      color: "from-green-500 to-emerald-500"
    },
    {
      icon: "🎤",
      title: "Luyện phát âm",
      description: "Cải thiện phát âm với AI",
      link: "/pronunciation-stats",
      color: "from-orange-500 to-red-500"
    },
    {
      icon: "📰",
      title: "Học qua tin tức",
      description: "Học từ vựng từ tin tức thực tế",
      link: "/hoc-tu-tin-tuc",
      color: "from-indigo-500 to-purple-500"
    }
  ];

  return (
    <section className="py-20 bg-[var(--bg-body)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl lg:text-5xl font-black mb-4 text-[var(--text-primary)]">Bắt đầu <span className="text-[var(--color-primary-600)]">học tập</span></h2>
          <p className="text-xl max-w-3xl mx-auto">Chọn phương pháp học phù hợp với bạn</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Link
              key={index}
              to={feature.link}
              className="group block p-6 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] hover:border-[var(--color-primary-300)] hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
            >
              <div className={`w-16 h-16 bg-gradient-to-r ${feature.color} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <span className="text-2xl">{feature.icon}</span>
              </div>
              <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2 group-hover:text-[var(--color-primary-600)] transition-colors">
                {feature.title}
              </h3>
              <p className="text-[var(--text-secondary)] group-hover:text-[var(--text-secondary)] transition-colors">
                {feature.description}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
};

const Categories: React.FC = () => {
  const tags = ['Food', 'Traveling', 'Sport', 'Animals', 'Health', 'Science', 'Work', 'Other'];
  return (
    <section className="py-4 bg-white pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap gap-3">
          {tags.map((t) => (
            <button key={t} className="px-4 py-2 rounded-full border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--color-gray-100)] text-[var(--text-secondary)] font-semibold hover:border-[var(--color-primary-400)] hover:text-[var(--text-primary)] transition-colors">
              {t}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

const CallToAction: React.FC = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    setTimeout(() => {
      setLoading(false);
      setEmail('');
      alert('Cảm ơn bạn đã đăng ký! Chúng tôi sẽ liên hệ sớm nhất.');
    }, 2000);
  };

  return (
    <div className="relative bg-gradient-to-br from-[var(--color-primary-600)] to-[var(--color-primary-800)] py-20 px-4 sm:px-6 lg:px-8">
      <div className="absolute inset-0 overflow-hidden opacity-30">
        <div className="absolute -top-20 -right-20 w-80 h-80 bg-white/20 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-white/20 rounded-full blur-3xl"></div>
      </div>
      
      <div className="relative z-10 max-w-4xl mx-auto text-center">
        <h2 className="text-4xl lg:text-5xl font-black text-white mb-6">Sẵn sàng nâng cao<br />tiếng Anh của bạn?</h2>
        <p className="text-xl text-white/90 mb-10 max-w-2xl mx-auto">Tham gia ngay hôm nay để trải nghiệm học tập thông minh với công nghệ AI tiên tiến!</p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row justify_center items-center space-y-4 sm:space-y-0 sm:space-x-4 max-w-md mx-auto">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Nhập email của bạn"
            className="input-base bg_white/20 border_white/50 text_white placeholder_white/80 focus:ring_white focus:border_white"
            required
            disabled={loading}
          />
          <button type="submit" className="btn bg-white text-[var(--color-primary-600)] hover:bg-gray-100" disabled={loading}>
            {loading ? 'Đang xử lý...' : 'Đăng ký miễn phí'}
          </button>
        </form>
      </div>
    </div>
  );
};

const Footer: React.FC = () => {
  return (
    <footer className="py-10 bg-[var(--bg-surface)] text-center">
      <p className="text-[var(--text-secondary)] font-semibold">© 2025 EnglishVocab. All rights reserved.</p>
      <div className="mt-4 flex justify-center space-x-4">
        <a href="#" className="text-gray-400 hover:text-gray-600"><FaFacebookF /></a>
        <a href="#" className="text-gray-400 hover:text-gray-600"><FaTwitter /></a>
        <a href="#" className="text-gray-400 hover:text-gray-600"><FaInstagram /></a>
      </div>
      <div className="mt-4 text-sm text-[var(--text-secondary)]">
        <a href="#" className="hover:text-[var(--text-link)]">Về chúng tôi</a> | <a href="#" className="hover:text-[var(--text-link)]">Liên hệ</a> | <a href="#" className="hover:text-[var(--text-link)]">Chính sách bảo mật</a>
      </div>
    </footer>
  );
};

const Home: React.FC = () => {
  // Check if user is logged in
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkAuthStatus = () => {
      const token = localStorage.getItem('token');
      const userData = localStorage.getItem('user');
      setIsLoggedIn(!!(token && userData));
    };

    checkAuthStatus();
    window.addEventListener('storage', checkAuthStatus);
    return () => window.removeEventListener('storage', checkAuthStatus);
  }, []);

  return (
    <div className="font-sans bg-[var(--bg-body)]">
      <div className="container mx-auto">
        <Header />
        <Highlights />
        
        {/* Đã gỡ phần Đề xuất theo chủ đề */}
        {/* {isLoggedIn && <RecommendationsSection />} */}
        
        <Benefits />
        <Features />
        <LearningFeatures />
        <Testimonials />
        <Categories />
        <CallToAction />
        <Footer />
      </div>
    </div>
  );
};

export default Home;