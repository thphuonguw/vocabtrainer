import React, { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { BookOpen, Mic, FileBadge2, CalendarDays, TrendingUp, BarChart3 } from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../contexts/ThemeContext';

interface UserSelfStats {
  today: { wordsLearned: number; pronunciationAttempts: number; quizzesCompleted: number };
  last30Days: { pronunciationAttempts: number; quizzesCompleted: number };
}

interface TodayWord {
  word: string;
  pronunciation: string;
  meaning: string;
  englishMeaning: string;
  synonyms: string[];
  antonyms: string[];
  examples: string[];
}

const UserStats: React.FC = () => {
  const [stats, setStats] = useState<UserSelfStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState(30);
  const [series, setSeries] = useState<{ dictByDay: Array<{ _id:string; count:number }>; quizByDay: Array<{ _id:string; count:number }>; pronByDay: Array<{ _id:string; attempts:number }> } | null>(null);
  const [todayWords, setTodayWords] = useState<TodayWord[]>([]);
  const [wordsLoading, setWordsLoading] = useState(false);
  const [showAllWords, setShowAllWords] = useState(false);
  const { theme } = useTheme();

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        const res = await api.get('/user/stats/self', { params: { days } });
        setStats(res.data?.data || null);
      } catch (e: any) {
        setError(e?.message || 'Lỗi khi tải thống kê');
      } finally { setLoading(false); }
    })();
  }, [days]);

  useEffect(() => {
    (async () => {
      const res = await api.get('/user/stats/self/timeseries', { params: { days } });
      setSeries(res.data?.data || null);
    })();
  }, [days]);

  useEffect(() => {
    (async () => {
      try {
        setWordsLoading(true);
        const res = await api.get('/user/today-words');
        setTodayWords(res.data?.data?.words || []);
      } catch (e: any) {
        console.error('Error fetching today words:', e);
      } finally {
        setWordsLoading(false);
      }
    })();
  }, []);

  const getChartColors = () => {
    if (theme === 'dark') {
      return {
        grid: '#444',
        axis: '#bbb',
        tooltipBg: '#333',
        tooltipBorder: '#555',
        label: '#eee',
        bar1: '#60a5fa', // blue-400
        bar2: '#34d399', // emerald-400
        bar3: '#a78bfa', // violet-400
      };
    }
    return {
      grid: '#eee',
      axis: '#555',
      tooltipBg: '#fff',
      tooltipBorder: '#ccc',
      label: '#333',
      bar1: '#3b82f6', // blue-500
      bar2: '#10b981', // emerald-500
      bar3: '#8b5cf6', // violet-500
    };
  };

  const colors = getChartColors();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bg-body)] p-6 animate-pulse">
        <div className="max-w-7xl mx-auto">
          <div className="h-10 bg-[var(--bg-card)] rounded-lg mb-8 w-1/3" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-6 rounded-2xl bg-[var(--bg-card)] h-32" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="p-6 rounded-2xl bg-[var(--bg-card)] h-32" />
            ))}
          </div>
          <div className="h-8 bg-[var(--bg-card)] rounded-lg mb-6 w-1/4" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="p-6 rounded-2xl bg-[var(--bg-card)] h-64" />
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (error) {
    return <div className="p-6 bg-[var(--bg-card)] rounded-xl border border-[var(--border-color)] text-red-500">{error}</div>;
  }
  if (!stats) return null;

  return (
    <div className="min-h-screen bg-[var(--bg-body)] text-[var(--text-primary)] py-8 sm:py-12 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl sm:text-4xl font-extrabold mb-8 text-center">Thống kê của bạn</h1>

        {/* Today's Stats */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6 text-center text-[var(--text-primary)]">Hôm nay</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard
              icon={<BookOpen className="w-7 h-7 text-blue-600" />}
              title="Từ đã học"
              value={stats.today.wordsLearned}
              unit="từ"
              color="from-blue-100 to-blue-50"
            />
            <StatCard
              icon={<Mic className="w-7 h-7 text-green-600" />}
              title="Luyện phát âm"
              value={stats.today.pronunciationAttempts}
              unit="lần"
              color="from-green-100 to-green-50"
            />
            <StatCard
              icon={<FileBadge2 className="w-7 h-7 text-purple-600" />}
              title="Quiz hoàn thành"
              value={stats.today.quizzesCompleted}
              unit="quiz"
              color="from-purple-100 to-purple-50"
            />
          </div>
        </div>

        {/* Last 30 Days Stats */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6 text-center text-[var(--text-primary)]">30 ngày gần nhất</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <StatCard
              icon={<Mic className="w-7 h-7 text-orange-600" />}
              title="Tổng lần luyện phát âm"
              value={stats.last30Days.pronunciationAttempts}
              unit="lần"
              color="from-orange-100 to-orange-50"
            />
            <StatCard
              icon={<FileBadge2 className="w-7 h-7 text-red-600" />}
              title="Tổng Quiz hoàn thành"
              value={stats.last30Days.quizzesCompleted}
              unit="quiz"
              color="from-red-100 to-red-50"
            />
          </div>
        </div>

        {/* Today's Words List */}
        <div className="mb-12">
          <h2 className="text-2xl font-bold mb-6 text-center text-[var(--text-primary)]">Từ vựng học hôm nay</h2>
          {wordsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="p-4 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] animate-pulse">
                  <div className="h-4 bg-[var(--bg-surface)] rounded mb-2 w-3/4" />
                  <div className="h-3 bg-[var(--bg-surface)] rounded mb-1 w-1/2" />
                  <div className="h-3 bg-[var(--bg-surface)] rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : todayWords.length === 0 ? (
            <div className="text-center py-12">
              <BookOpen className="w-16 h-16 text-[var(--text-secondary)] mx-auto mb-4" />
              <p className="text-[var(--text-secondary)] text-lg">Chưa có từ vựng nào được học hôm nay</p>
              <p className="text-[var(--text-secondary)] text-sm mt-2">Hãy tra từ điển để bắt đầu học từ mới!</p>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(showAllWords ? todayWords : todayWords.slice(0, 6)).map((word, index) => (
                  <WordCard key={`${word.word}-${index}`} word={word} />
                ))}
              </div>
              {todayWords.length > 6 && (
                <div className="text-center mt-6">
                  <button
                    onClick={() => setShowAllWords(!showAllWords)}
                    className="px-6 py-3 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg text-[var(--text-primary)] hover:bg-[var(--bg-surface)] transition-colors"
                  >
                    {showAllWords ? 'Thu gọn' : `Xem tất cả ${todayWords.length} từ`}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Timeseries Charts */}
        <div className="mb-12">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-[var(--text-primary)]">Tiến độ theo ngày</h2>
            <select
              value={days}
              onChange={(e) => setDays(parseInt(e.target.value))}
              className="bg-[var(--bg-input)] border border-[var(--border-color)] rounded-lg px-3 py-2 text-[var(--text-primary)] focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value={7}>7 ngày</option>
              <option value={14}>14 ngày</option>
              <option value={30}>30 ngày</option>
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <ChartCard title="Từ đã học theo ngày">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={(series?.dictByDay||[]).map(d=>({ date: d._id, count: d.count }))}>
                  <defs>
                    <linearGradient id="gradBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={colors.bar1} stopOpacity={0.9} />
                      <stop offset="100%" stopColor={colors.bar1} stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="date" tick={{ fill: colors.axis, fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}`, borderRadius: '8px' }}
                    labelStyle={{ color: colors.label }}
                    itemStyle={{ color: colors.label }}
                  />
                  <Legend />
                  <Bar dataKey="count" fill="url(#gradBlue)" name="Từ đã học" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Quiz hoàn thành theo ngày">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={(series?.quizByDay||[]).map(d=>({ date: d._id, count: d.count }))}>
                  <defs>
                    <linearGradient id="gradGreen" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={colors.bar2} stopOpacity={0.9} />
                      <stop offset="100%" stopColor={colors.bar2} stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="date" tick={{ fill: colors.axis, fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}`, borderRadius: '8px' }}
                    labelStyle={{ color: colors.label }}
                    itemStyle={{ color: colors.label }}
                  />
                  <Legend />
                  <Bar dataKey="count" fill="url(#gradGreen)" name="Quiz hoàn thành" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Luyện phát âm theo ngày">
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={(series?.pronByDay||[]).map(d=>({ date: d._id, count: d.attempts }))}>
                  <defs>
                    <linearGradient id="gradPurple" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={colors.bar3} stopOpacity={0.9} />
                      <stop offset="100%" stopColor={colors.bar3} stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} />
                  <XAxis dataKey="date" tick={{ fill: colors.axis, fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: colors.axis, fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: colors.tooltipBg, border: `1px solid ${colors.tooltipBorder}`, borderRadius: '8px' }}
                    labelStyle={{ color: colors.label }}
                    itemStyle={{ color: colors.label }}
                  />
                  <Legend />
                  <Bar dataKey="count" fill="url(#gradPurple)" name="Lần luyện phát âm" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>
        </div>
      </div>
    </div>
  );
};

interface StatCardProps {
  icon: React.ReactNode;
  title: string;
  value: number;
  unit: string;
  color: string;
}

const StatCard: React.FC<StatCardProps> = ({ icon, title, value, unit, color }) => (
  <div className={`bg-[var(--bg-card)] rounded-2xl p-6 shadow-md border border-[var(--border-color)] flex items-center space-x-4`}>
    <div className={`w-14 h-14 rounded-full flex items-center justify-center bg-gradient-to-br ${color} text-white shadow-lg`}>
      {icon}
    </div>
    <div>
      <p className="text-sm text-[var(--text-secondary)] font-medium">{title}</p>
      <p className="text-3xl font-bold text-[var(--text-primary)]">{value} <span className="text-xl font-semibold text-[var(--text-secondary)]">{unit}</span></p>
    </div>
  </div>
);

interface ChartCardProps {
  title: string;
  children: React.ReactNode;
}

const ChartCard: React.FC<ChartCardProps> = ({ title, children }) => (
  <div className="bg-[var(--bg-card)] rounded-2xl p-6 shadow-md border border-[var(--border-color)]">
    <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">{title}</h3>
    {children}
  </div>
);

interface WordCardProps {
  word: TodayWord;
}

const WordCard: React.FC<WordCardProps> = ({ word }) => (
  <div className="bg-[var(--bg-card)] rounded-2xl p-6 shadow-md border border-[var(--border-color)] hover:shadow-lg transition-shadow">
    <div className="flex items-start justify-between mb-3">
      <h3 className="text-xl font-bold text-[var(--text-primary)] capitalize">{word.word}</h3>
      {word.pronunciation && (
        <span className="text-sm text-[var(--text-secondary)] bg-[var(--bg-surface)] px-2 py-1 rounded-lg">
          /{word.pronunciation}/
        </span>
      )}
    </div>
    
    {word.meaning && (
      <p className="text-[var(--text-primary)] text-sm">
        <span className="font-medium">Nghĩa:</span> {word.meaning}
      </p>
    )}
  </div>
);

export default UserStats;


