
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { GameType, Assessment, AssessmentQuestion } from '../types';
import { useAuth } from '../App';
import { generateAssessment } from '../services/aiService';
import PhishingDetectiveGame from '../components/games/PhishingDetectiveGame';
import LegalLoopholeGame from '../components/games/LegalLoopholeGame';
import CyberJudgeGame from '../components/games/CyberJudgeGame';
import LegislationArchitectGame from '../components/games/LegislationArchitectGame';
import VeoCreatorGame from '../components/games/VeoCreatorGame';
import LearnLawsGame from '../components/games/LearnLawsGame';
import LoadingSpinner from '../components/LoadingSpinner';

const gameComponents = {
  phishing: PhishingDetectiveGame,
  loophole: LegalLoopholeGame,
  judge: CyberJudgeGame,
  architect: LegislationArchitectGame,
  veo: VeoCreatorGame,
  laws: LearnLawsGame,
};

const AssessmentForm: React.FC<{ 
    title: string; 
    questions: AssessmentQuestion[];
    onSubmit: (score: number) => void;
    buttonText: string;
}> = ({ title, questions, onSubmit, buttonText }) => {
    const [answers, setAnswers] = useState<{[key: number]: number}>({});

    const handleAnswerChange = (qIndex: number, aIndex: number) => {
        setAnswers(prev => ({...prev, [qIndex]: aIndex}));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        let correctCount = 0;
        questions.forEach((q, index) => {
            if (answers[index] === q.correctAnswerIndex) {
                correctCount++;
            }
        });
        const score = Math.round((correctCount / questions.length) * 100);
        onSubmit(score);
    }

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm animate-fade-in">
            <div className="bg-gray-800 p-8 rounded-lg shadow-2xl shadow-purple-900/50 max-w-lg w-full border border-purple-500/30">
                <h2 className="text-2xl font-orbitron mb-4 text-purple-300">{title}</h2>
                <p className="text-gray-300 mb-6">This short assessment will help tailor your learning experience. Please answer the following questions to the best of your ability.</p>
                <form onSubmit={handleSubmit}>
                     <div className="space-y-6 mb-8 max-h-[50vh] overflow-y-auto pr-4">
                        {questions.map((q, index) => (
                            <div key={index}>
                                <p className="block text-gray-300 mb-3 font-semibold">{index + 1}. {q.question}</p>
                                <div className="space-y-2">
                                    {q.options.map((option, optionIndex) => (
                                        <label key={optionIndex} className="flex items-center space-x-3 p-3 bg-gray-900/50 rounded-lg border border-gray-700 hover:bg-gray-700/50 transition-colors cursor-pointer">
                                            <input 
                                                type="radio" 
                                                name={`question-${index}`} 
                                                value={optionIndex} 
                                                className="form-radio h-5 w-5 text-purple-600 bg-gray-700 border-gray-600 focus:ring-purple-500" 
                                                onChange={() => handleAnswerChange(index, optionIndex)}
                                                required
                                            />
                                            <span className="text-gray-200">{option}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    <button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-4 rounded-lg transition-transform duration-200 hover:scale-105">
                        {buttonText}
                    </button>
                </form>
            </div>
        </div>
    );
};


const GameContainer: React.FC = () => {
  const { gameId } = useParams<{ gameId: GameType }>();
  const [gameState, setGameState] = useState<'pre-assessment' | 'playing' | 'post-assessment'>('pre-assessment');
  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [loadingAssessment, setLoadingAssessment] = useState(true);
  const [lastPlayedLevel, setLastPlayedLevel] = useState<number>(1);
  const { user, recordAssessmentScore } = useAuth();
  const navigate = useNavigate();

  const GameComponent = gameId ? gameComponents[gameId] : null;
  const isCreativeGame = gameId === 'veo' || gameId === 'architect' || gameId === 'laws';

  useEffect(() => {
    if (isCreativeGame) {
      setGameState('playing');
      return;
    }
    if (!gameId || gameState === 'playing') return;

    const fetchAssessment = async () => {
        setLoadingAssessment(true);
        // Fetch assessment based on the level the user is about to play
        const levelForAssessment = (gameState === 'post-assessment') ? lastPlayedLevel : (user?.level || 1);
        const data = await generateAssessment(gameId, levelForAssessment);
        setAssessment(data);
        setLoadingAssessment(false);
    }
    fetchAssessment();
  }, [gameId, user?.level, gameState, isCreativeGame, lastPlayedLevel]);

  const handlePreAssessmentSubmit = (score: number) => {
      if (gameId && user) {
          // Assuming pre-assessment is for the user's current level
          const levelToRecord = (gameId === 'phishing' || gameId === 'loophole' || gameId === 'judge') ? (user.progress[gameId]?.completedLevels.length || 0) + 1 : user.level;
          recordAssessmentScore(gameId, levelToRecord, 'pre', score);
          setLastPlayedLevel(levelToRecord);
      }
      setGameState('playing');
  }

  const handleGameComplete = () => {
    if (isCreativeGame) {
      navigate('/');
    } else {
      setGameState('post-assessment');
    }
  };

  const handlePostAssessmentComplete = (score: number) => {
      if (gameId) {
          recordAssessmentScore(gameId, lastPlayedLevel, 'post', score);
      }
      navigate('/');
  }

  if (!gameId || !GameComponent) {
    return <div className="text-red-500 text-2xl">Error: Game module not found.</div>;
  }

  const renderContent = () => {
    if (loadingAssessment && !isCreativeGame && gameState !== 'playing') {
        return <LoadingSpinner />;
    }
    
    if (gameState === 'pre-assessment' && assessment) {
        return <AssessmentForm 
            title={`Pre-Assessment: ${gameId.charAt(0).toUpperCase() + gameId.slice(1)}`}
            questions={assessment.questions}
            onSubmit={handlePreAssessmentSubmit}
            buttonText="Start Mission"
        />
    }

    if (gameState === 'post-assessment' && assessment) {
        return <AssessmentForm 
            title={`Post-Assessment: Well Done!`}
            questions={assessment.questions}
            onSubmit={handlePostAssessmentComplete}
            buttonText="Return to Dashboard"
        />
    }

    if (gameState === 'playing') {
        const onLevelComplete = (levelNum: number) => {
            setLastPlayedLevel(levelNum);
            // We now use post-assessment to complete the level officially.
        };

        // FIX: Pass the correct props to each game component to avoid type errors.
        switch (gameId) {
            case 'phishing':
                return <PhishingDetectiveGame onComplete={handleGameComplete} />;
            case 'loophole':
                return <LegalLoopholeGame onComplete={handleGameComplete} onLevelComplete={onLevelComplete} />;
            case 'judge':
                return <CyberJudgeGame onComplete={handleGameComplete} onLevelComplete={onLevelComplete} />;
            case 'architect':
                return <LegislationArchitectGame onComplete={handleGameComplete} />;
            case 'veo':
                return <VeoCreatorGame onComplete={handleGameComplete} />;
            case 'laws':
                return <LearnLawsGame onComplete={handleGameComplete} />;
            default:
                return <LoadingSpinner />;
        }
    }

    return <LoadingSpinner />;
  }

  return (
    <div className="w-full h-screen flex flex-col items-center justify-center p-4">
        {renderContent()}
    </div>
  );
};

export default GameContainer;
