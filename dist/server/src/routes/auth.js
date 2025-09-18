"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controller/authController");
const auth_1 = require("../middleware/auth");
const router = (0, express_1.Router)();
router.post('/verify-token', authController_1.verifyFirebaseToken);
router.get('/refresh-user', auth_1.authenticate, authController_1.refreshUserData);
exports.default = router;
