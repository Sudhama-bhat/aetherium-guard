import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../App';
import { useNavigate } from 'react-router-dom';
import { GameType, User } from '../types';
import * as api from '../services/apiService';
import LoadingSpinner from '../components/LoadingSpinner';

const gameNames: Record<GameType, string> = {
    phishing: 'Phishing Detective',
    loophole: 'Legal Loophole',
    judge: 'Cyber Judge',
    architect: 'Legislation Architect',
    veo: 'VEO Vision Creator',
    laws: 'Learn Laws'
};
const gameColors: Record<GameType, string> = {
    phishing: 'bg-blue-500',
    loophole: 'bg-yellow-500',
    judge: 'bg-gray-500',
    architect: 'bg-green-500',
    veo: 'bg-pink-500',
    laws: 'bg-indigo-500'
};
const gameChartColors = {
    pre: '#a78bfa', // purple-400
    post: '#5eead4' // teal-300
}

const BarChart: React.FC<{ title:string, data: { label: string; pre: number; post: number }[] }> = ({ title, data }) => {
    if (data.length === 0) {
        return null; // Don't render if no data
    }

    return (
        <div className="w-full bg-gray-900/50 p-4 rounded-lg mt-4">
            <h3 className="text-lg font-orbitron mb-2 text-purple-300">{title}</h3>
            <div className="flex justify-end items-center mb-2 space-x-4 text-xs">
                <div className="flex items-center"><div className="w-3 h-3 rounded-sm mr-1" style={{backgroundColor: gameChartColors.pre}}></div> Pre-Assessment</div>
                <div className="flex items-center"><div className="w-3 h-3 rounded-sm mr-1" style={{backgroundColor: gameChartColors.post}}></div> Post-Assessment</div>
            </div>
            <div className="flex items-end h-48 border-l border-b border-gray-700 pl-4 pb-4 space-x-2 md:space-x-4">
                {data.map(item => (
                    <div key={item.label} className="flex-1 flex flex-col items-center">
                        <div className="flex items-end h-full w-full justify-center gap-1 md:gap-2">
                            <div className="w-1/2 rounded-t-md" style={{ height: `${item.pre}%`, backgroundColor: gameChartColors.pre }} title={`Pre: ${item.pre}%`}></div>
                            <div className="w-1/2 rounded-t-md" style={{ height: `${item.post}%`, backgroundColor: gameChartColors.post }} title={`Post: ${item.post}%`}></div>
                        </div>
                        <p className="text-xs text-gray-400 mt-2">{item.label}</p>
                    </div>
                ))}
            </div>
        </div>
    );
};

const PieChart: React.FC<{ data: { name: string; value: number; color: string }[] }> = ({ data }) => {
    if (data.every(d => d.value === 0)) {
        return <div className="text-center text-gray-500 mt-8">No missions completed yet.</div>;
    }

    let cumulativePercent = 0;
    const segments = data.map(segment => {
        const percent = segment.value;
        const startAngle = cumulativePercent;
        cumulativePercent += percent;
        return { ...segment, startAngle, endAngle: cumulativePercent };
    });

    const getCoordinates = (percent: number) => {
        const x = Math.cos(2 * Math.PI * percent);
        const y = Math.sin(2 * Math.PI * percent);
        return [x, y];
    };

    return (
        <div className="flex flex-col md:flex-row items-center justify-center gap-4">
            <svg viewBox="-1 -1 2 2" className="w-40 h-40 transform -rotate-90">
                {segments.map(segment => {
                    const [startX, startY] = getCoordinates(segment.startAngle / 100);
                    const [endX, endY] = getCoordinates(segment.endAngle / 100);
                    const largeArcFlag = segment.value > 50 ? 1 : 0;
                    const pathData = `M ${startX} ${startY} A 1 1 0 ${largeArcFlag} 1 ${endX} ${endY}`;
                    return <path key={segment.name} d={pathData} stroke={segment.color} strokeWidth="0.3" fill="transparent" />;
                })}
            </svg>
            <div className="text-sm">
                {data.map(item => (
                    <div key={item.name} className="flex items-center space-x-2">
                        <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: item.color }} />
                        <span>{item.name}: {item.value.toFixed(1)}%</span>
                    </div>
                ))}
            </div>
        </div>
    );
};


const UserAnalytics: React.FC<{ user: User }> = ({ user }) => {
    const assessmentGames = ['phishing', 'loophole', 'judge'] as const;

    const chartData = useMemo(() => {
        const data: { [key in GameType]?: { label: string; pre: number; post: number }[] } = {};
        assessmentGames.forEach(game => {
            const assessments = user.progress[game]?.assessments;
            if (assessments && Object.keys(assessments).length > 0) {
                data[game] = Object.entries(assessments).map(([level, scores]) => ({
                    label: `Lvl ${level}`,
                    pre: scores.pre || 0,
                    post: scores.post || 0,
                }));
            }
        });
        return data;
    }, [user]);

    const overallStats = useMemo(() => {
        let totalImprovements = 0;
        let improvementCount = 0;
        let totalMissions = 0;
        assessmentGames.forEach(game => {
            const assessments = user.progress[game]?.assessments;
            totalMissions += user.progress[game]?.completedLevels.length || 0;
            if (assessments) {
                Object.values(assessments).forEach(scores => {
                    if (scores.pre !== undefined && scores.post !== undefined) {
                        totalImprovements += (scores.post - scores.pre);
                        improvementCount++;
                    }
                });
            }
        });
        const averageImprovement = improvementCount > 0 ? totalImprovements / improvementCount : 0;
        return { averageImprovement, totalMissions };
    }, [user]);

    const pieChartData = useMemo(() => {
        const total = overallStats.totalMissions;
        if (total === 0) return [];
        return assessmentGames.map(game => ({
            name: gameNames[game],
            value: ((user.progress[game]?.completedLevels.length || 0) / total) * 100,
            color: gameColors[game].replace('bg-', '#').slice(0, 7) //簡易変換
        }));
    }, [user, overallStats.totalMissions]);

    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-purple-500/30">
                <h2 className="text-2xl font-orbitron mb-4">Cadet Profile</h2>
                <p className="text-purple-300 break-words">{user.email}</p>
                <div className="space-y-4 mt-4">
                    <div>
                        <p className="text-gray-400">Overall Level</p>
                        <p className="text-5xl font-orbitron text-purple-400">{user.level}</p>
                    </div>
                    <div>
                        <p className="text-gray-400">Badges Earned</p>
                        <div className="flex flex-wrap gap-2 mt-2 max-h-60 overflow-y-auto no-scrollbar">
                            {user.badges.length > 0 ? (
                                user.badges.map((badge, i) => (
                                    <span key={i} className="bg-purple-500 text-white text-xs font-semibold px-2.5 py-0.5 rounded-full">{badge}</span>
                                ))
                            ) : (
                                <p className="text-sm text-gray-500">No badges yet.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="lg:col-span-2 bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-purple-500/30 grid grid-cols-1 md:grid-cols-2 gap-6">
                 <div>
                    <h2 className="text-2xl font-orbitron mb-4">Overall Performance</h2>
                    <div className="space-y-4">
                        <div className="bg-gray-900/50 p-4 rounded-lg">
                            <p className="text-gray-400 text-sm">Avg. Score Improvement</p>
                            <p className={`text-3xl font-orbitron ${overallStats.averageImprovement > 0 ? 'text-green-400' : 'text-gray-300'}`}>
                                +{overallStats.averageImprovement.toFixed(1)}%
                            </p>
                        </div>
                        <div className="bg-gray-900/50 p-4 rounded-lg">
                            <p className="text-gray-400 text-sm">Total Missions Completed</p>
                            <p className="text-3xl font-orbitron text-purple-400">{overallStats.totalMissions}</p>
                        </div>
                    </div>
                 </div>
                 <div>
                    <h2 className="text-2xl font-orbitron mb-4">Mission Distribution</h2>
                    <PieChart data={pieChartData} />
                 </div>
            </div>
             <div className="lg:col-span-3 bg-gray-800/50 backdrop-blur-sm rounded-lg p-6 border border-purple-500/30">
                <h2 className="text-2xl font-orbitron mb-4">Performance by Module</h2>
                 {assessmentGames.map(game => chartData[game] && (
                     <BarChart key={game} title={gameNames[game]} data={chartData[game]!} />
                 ))}
                 {Object.keys(chartData).length === 0 && <p className="text-center text-gray-500 mt-8">No assessment data to display. Complete some missions to see your progress!</p>}
            </div>
        </div>
    );
};


const AnalyticsPage: React.FC = () => {
    const { user: currentUser } = useAuth();
    const navigate = useNavigate();
    const [allUsers, setAllUsers] = useState<User[] | null>(null);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (currentUser?.role === 'admin') {
            api.getAllUsers().then(users => {
                setAllUsers(users);
                setLoading(false);
            });
        } else if (currentUser) {
            setSelectedUser(currentUser);
            setLoading(false);
        }
    }, [currentUser]);
    
    if (loading) {
        return <div className="min-h-screen flex items-center justify-center"><LoadingSpinner /></div>;
    }
    
    if (!currentUser) return null;

    return (
        <div className="min-h-screen p-4 md:p-8 animate-fade-in">
            <header className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-4xl font-orbitron text-purple-300">Analytics Dashboard</h1>
                    <p className="text-gray-400">{currentUser.role === 'admin' ? 'Administrator View' : `Cadet: ${currentUser.email}`}</p>
                </div>
                <button onClick={() => navigate('/')} className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-lg transition-transform duration-200 hover:scale-105">
                    Back to Dashboard
                </button>
            </header>

            {currentUser.role === 'admin' && (
                <div className="mb-6 bg-gray-800/50 p-4 rounded-lg border border-purple-500/30">
                    <label htmlFor="user-select" className="block mb-2 text-sm font-medium text-gray-300">Select User to View Analytics</label>
                    <select 
                        id="user-select"
                        onChange={(e) => setSelectedUser(allUsers?.find(u => u.email === e.target.value) || null)}
                        className="bg-gray-900 border border-gray-600 text-white text-sm rounded-lg focus:ring-purple-500 focus:border-purple-500 block w-full p-2.5"
                    >
                        <option value="">-- Select a User --</option>
                        {allUsers?.map(u => <option key={u.email} value={u.email}>{u.email}</option>)}
                    </select>
                </div>
            )}

            {selectedUser ? (
                <UserAnalytics user={selectedUser} />
            ) : (
                currentUser.role === 'admin' && <div className="text-center text-gray-400">Please select a user to view their analytics.</div>
            )}
        </div>
    );
};

export default AnalyticsPage;