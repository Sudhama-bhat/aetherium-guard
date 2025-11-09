import React, { useState, createContext, useContext, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import GameContainer from './pages/GameContainer';
import AnalyticsPage from './pages/AnalyticsPage';
import SignupPage from './pages/SignupPage';
import { User, GameType, AuthContextType } from './types';
import * as api from './services/apiService';
import LoadingSpinner from './components/LoadingSpinner';

export const AuthContext = createContext<AuthContextType | null>(null);

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const loggedInEmail = sessionStorage.getItem('aetherium-email');
      if (loggedInEmail) {
        try {
          const userData = await api.getUser(loggedInEmail);
          setUser(userData);
        } catch (error) {
          console.error("Failed to restore session:", error);
          sessionStorage.removeItem('aetherium-email');
          setUser(null);
        }
      }
      setLoading(false);
    };

    restoreSession();
  }, []);

  const login = useCallback(async (email: string, password: string, role: 'user' | 'admin'): Promise<void> => {
    const userData = await api.loginUser(email, password, role);
    setUser(userData);
    sessionStorage.setItem('aetherium-email', email);
  }, []);

  const loginWithGoogle = useCallback(async (): Promise<void> => {
    const userData = await api.loginWithGoogleAPI(); // This is a placeholder
    setUser(userData);
    sessionStorage.setItem('aetherium-email', userData.email);
  }, []);


  const logout = useCallback(() => {
    setUser(null);
    sessionStorage.removeItem('aetherium-email');
  }, []);

  const updateUserState = useCallback(async (updatedUser: User) => {
      setUser(updatedUser);
      await api.updateUser(updatedUser);
  }, []);

  const completeLevel = (game: GameType, levelNumber: number) => {
    setUser(prev => {
      if (!prev) return null;
      if (['veo', 'laws', 'architect'].includes(game)) return prev;
      
      const gameProgress = prev.progress[game]?.completedLevels || [];
      if (gameProgress.includes(levelNumber)) {
        return prev; // Level already completed
      }

      const newLevel = prev.level + 1;
      const newBadge = `Level ${levelNumber} ${game} Cleared`;
      
      const updatedUser = {
        ...prev,
        level: newLevel,
        badges: [...prev.badges, newBadge],
        progress: {
            ...prev.progress,
            [game]: {
                ...prev.progress[game],
                completedLevels: [...gameProgress, levelNumber]
            }
        }
      };
      updateUserState(updatedUser);
      return updatedUser;
    });
  };

  const recordAssessmentScore = (game: GameType, level: number, type: 'pre' | 'post', score: number) => {
    setUser(prev => {
        if (!prev) return null;

        const updatedUser = { ...prev };
        
        if (!updatedUser.progress[game]) {
            updatedUser.progress[game] = { completedLevels: [], assessments: {} };
        }
        if (!updatedUser.progress[game]!.assessments[level]) {
            updatedUser.progress[game]!.assessments[level] = {};
        }

        updatedUser.progress[game]!.assessments[level][type] = score;

        updateUserState(updatedUser);
        return updatedUser;
    });
  };

  if (loading) {
    return (
      <div className="bg-gray-900 text-white min-h-screen flex items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, login, loginWithGoogle, logout, completeLevel, recordAssessmentScore }}>
      <div className="bg-gray-900 text-white min-h-screen overflow-hidden">
        <div 
          className="absolute inset-0 bg-repeat bg-center" 
          style={{ 
            backgroundImage: "url('data:image/svg+xml,%3Csvg width=\"40\" height=\"40\" viewBox=\"0 0 40\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cg fill=\"%231a202c\" fill-opacity=\"0.4\" fill-rule=\"evenodd\"%3E%3Cpath d=\"M0 40L40 0H20L0 20M40 40V20L20 40\"/%3E%3C/g%3E%3C/svg%3E')",
            opacity: 0.5
          }}>
        </div>
        <div className="relative z-10">
          <HashRouter>
            <Routes>
              <Route path="/login" element={user ? <Navigate to="/" /> : <LoginPage />} />
              <Route path="/signup" element={user ? <Navigate to="/" /> : <SignupPage />} />
              <Route path="/" element={user ? <DashboardPage /> : <Navigate to="/login" />} />
              <Route path="/analytics" element={user ? <AnalyticsPage /> : <Navigate to="/login" />} />
              <Route path="/game/:gameId" element={user ? <GameContainer /> : <Navigate to="/login" />} />
              <Route path="*" element={<Navigate to={user ? "/" : "/login"} />} />
            </Routes>
          </HashRouter>
        </div>
      </div>
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export default App;