import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useToast } from "./hooks/useToast";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Home from "./pages/Home";
import LearnVocabulary from "./pages/LearnVocabulary";
import VocabularyResult from "./pages/VocabularyResult";
import Layout from "./components/Layout";
import Flashcards from "./pages/Flashcards";
import Quiz from "./pages/Quiz";
import QuizNewModern from "./pages/QuizNewModern";
import QuizTaking from "./pages/QuizTaking";
import QuizTest from "./pages/QuizTest";
import CreateQuiz from "./pages/CreateQuiz";
import PronunciationStats from "./pages/PronunciationStats";
import PronunciationPracticePage from "./pages/PronunciationPracticePage";
import UserStats from "./pages/UserStats";
import NewsLearning from "./pages/NewsLearning";
import Dictionary from "./pages/Dictionary";
import TopicLearning from "./pages/TopicLearning";
import TopicDetail from "./pages/TopicDetail";
import AnalysisResultNew from "./pages/AnalysisResultNew";
import AdminLayout from "./pages/admin/AdminLayout";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminTopics from "./pages/admin/AdminTopics";
import AdminStats from "./pages/admin/AdminStats";
import ForgotPassword from "./pages/ForgotPassword";

export default function App() {
	const RequireAuth = ({ children }: { children: JSX.Element }) => {
		const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
		if (!token) {
			// hiển thị toast nhẹ bằng cách đặt cờ trong sessionStorage, ToastProvider sẽ đọc và hiển thị ở trang home
			sessionStorage.setItem('needLoginToast', '1');
			return <Navigate to="/home" replace />;
		}
		return children;
	};
	return (
		<BrowserRouter>
				<Routes>
				<Route path="/" element={<Navigate to="/home" replace />} />
				<Route path="/home" element={<Layout><Home /></Layout>} />
				<Route path="/hoc-tu-vung" element={<RequireAuth><Layout><AnalysisResultNew /></Layout></RequireAuth>} />
				<Route path="/hoc-theo-chu-de" element={<RequireAuth><Layout><TopicLearning /></Layout></RequireAuth>} />
				<Route path="/hoc-theo-chu-de/:topicId" element={<RequireAuth><Layout><TopicDetail /></Layout></RequireAuth>} />
				<Route path="/ket-qua-phan-tich" element={<RequireAuth><Layout><AnalysisResultNew /></Layout></RequireAuth>} />
				<Route path="/flashcards" element={<RequireAuth><Layout><Flashcards /></Layout></RequireAuth>} />
				<Route path="/quiz" element={<RequireAuth><Layout><QuizNewModern /></Layout></RequireAuth>} />
				<Route path="/quiz-taking" element={<RequireAuth><QuizTaking /></RequireAuth>} />
				<Route path="/quiz-test" element={<RequireAuth><QuizTest /></RequireAuth>} />
				<Route path="/quiz-old" element={<RequireAuth><Layout><Quiz /></Layout></RequireAuth>} />
				<Route path="/create-quiz" element={<RequireAuth><Layout><CreateQuiz /></Layout></RequireAuth>} />
				<Route path="/pronunciation" element={<RequireAuth><Layout><PronunciationPracticePage /></Layout></RequireAuth>} />
				<Route path="/stats" element={<RequireAuth><Layout><UserStats /></Layout></RequireAuth>} />
				<Route path="/hoc-tu-tin-tuc" element={<RequireAuth><Layout><NewsLearning /></Layout></RequireAuth>} />
				<Route path="/tu-dien" element={<RequireAuth><Layout><Dictionary /></Layout></RequireAuth>} />
				<Route path="/login" element={<Login />} />
				<Route path="/register" element={<Register />} />
				<Route path="/forgot-password" element={<ForgotPassword />} />
				{/* Admin */}
				<Route path="/admin" element={<RequireAuth><AdminLayout /></RequireAuth>}>
					<Route index element={<Navigate to="users" replace />} />
					<Route path="users" element={<AdminUsers />} />
					<Route path="topics" element={<AdminTopics />} />
					<Route path="stats" element={<AdminStats />} />
				</Route>
			</Routes>
		</BrowserRouter>
	);
}
