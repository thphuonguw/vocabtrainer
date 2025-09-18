"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const js_1 = __importDefault(require("@eslint/js"));
const globals_1 = __importDefault(require("globals"));
const eslint_plugin_react_hooks_1 = __importDefault(require("eslint-plugin-react-hooks"));
const eslint_plugin_react_refresh_1 = __importDefault(require("eslint-plugin-react-refresh"));
const typescript_eslint_1 = __importDefault(require("typescript-eslint"));
const config_1 = require("eslint/config");
exports.default = typescript_eslint_1.default.config([
    (0, config_1.globalIgnores)(['dist']),
    {
        files: ['**/*.{ts,tsx}'],
        extends: [
            js_1.default.configs.recommended,
            typescript_eslint_1.default.configs.recommended,
            eslint_plugin_react_hooks_1.default.configs['recommended-latest'],
            eslint_plugin_react_refresh_1.default.configs.vite,
        ],
        languageOptions: {
            ecmaVersion: 2020,
            globals: globals_1.default.browser,
        },
    },
]);
