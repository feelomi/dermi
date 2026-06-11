import { initAuth, logout, registerAuthCallbacks } from './auth.js';
import { resetState, setAnalysisUnauthorizedHandler } from './analysis.js';
import { switchTab, setDiaryUnauthorizedHandler } from './diary.js';

setAnalysisUnauthorizedHandler(logout);
setDiaryUnauthorizedHandler(logout);

registerAuthCallbacks({onLogin: () => switchTab('analysis'), onLogout: resetState});

initAuth();
