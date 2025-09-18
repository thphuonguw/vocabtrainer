"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = App;
const react_router_dom_1 = require("react-router-dom");
const Login_1 = __importDefault(require("./pages/Login"));
const Register_1 = __importDefault(require("./pages/Register"));
const Home_1 = __importDefault(require("./pages/Home"));
const LearnVocabulary_1 = __importDefault(require("./pages/LearnVocabulary"));
const VocabularyResult_1 = __importDefault(require("./pages/VocabularyResult"));
const Layout_1 = __importDefault(require("./components/Layout"));
const Flashcards_1 = __importDefault(require("./pages/Flashcards"));
const Quiz_1 = __importDefault(require("./pages/Quiz"));
function App() {
    return (<react_router_dom_1.BrowserRouter>
			<react_router_dom_1.Routes>
				<react_router_dom_1.Route path="/" element={<react_router_dom_1.Navigate to="/home" replace/>}/>
				<react_router_dom_1.Route path="/home" element={<Layout_1.default><Home_1.default /></Layout_1.default>}/>
				<react_router_dom_1.Route path="/hoc-tu-vung" element={<Layout_1.default><LearnVocabulary_1.default /></Layout_1.default>}/>
				<react_router_dom_1.Route path="/ket-qua-phan-tich" element={<Layout_1.default><VocabularyResult_1.default /></Layout_1.default>}/>
				<react_router_dom_1.Route path="/flashcards" element={<Layout_1.default><Flashcards_1.default /></Layout_1.default>}/>
				<react_router_dom_1.Route path="/quiz" element={<Layout_1.default><Quiz_1.default /></Layout_1.default>}/>
				<react_router_dom_1.Route path="/login" element={<Login_1.default />}/>
				<react_router_dom_1.Route path="/register" element={<Register_1.default />}/>
			</react_router_dom_1.Routes>
		</react_router_dom_1.BrowserRouter>);
}
