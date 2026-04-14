import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSessions, SessionData } from '../lib/storage';
import { motion } from 'motion/react';
import { ArrowLeft, RotateCcw, Trophy, Clock, AlertTriangle } from 'lucide-react';

export const SessionSummaryScreen: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<SessionData | null>(null);

  useEffect(() => {
    const sessions = getSessions();
    const found = sessions.find(s => s.id === sessionId);
    if (found) setSession(found);
  }, [sessionId]);

  if (!session) {
    return <div className="p-8 text-center">Loading session...</div>;
  }

  const scoreColor = session.formScore >= 80 ? 'text-green-500' : session.formScore >= 50 ? 'text-amber-500' : 'text-red-500';
  const scoreRingColor = session.formScore >= 80 ? '#22c55e' : session.formScore >= 50 ? '#f59e0b' : '#ef4444';

  const circumference = 2 * Math.PI * 60; // r=60
  const strokeDashoffset = circumference - (session.formScore / 100) * circumference;

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex flex-col">
      <header className="flex items-center gap-4 mb-8 mt-4">
        <button onClick={() => navigate('/')} className="p-2 bg-white rounded-full shadow-sm">
          <ArrowLeft size={24} className="text-gray-700" />
        </button>
        <h1 className="text-2xl font-bold text-gray-900 capitalize">{session.exercise} Summary</h1>
      </header>

      <div className="flex-1 flex flex-col gap-6">
        {/* Score Card */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 flex flex-col items-center"
        >
          <h2 className="text-gray-500 font-medium mb-6">Overall Form Score</h2>
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90" viewBox="0 0 140 140">
              <circle
                cx="70"
                cy="70"
                r="60"
                fill="none"
                stroke="#f3f4f6"
                strokeWidth="12"
              />
              <motion.circle
                cx="70"
                cy="70"
                r="60"
                fill="none"
                stroke={scoreRingColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 1.5, ease: "easeOut" }}
              />
            </svg>
            <div className="absolute flex flex-col items-center">
              <span className={`text-4xl font-bold ${scoreColor}`}>{session.formScore}</span>
              <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">/ 100</span>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center gap-2"
          >
            <Trophy className="text-blue-500 mb-1" size={28} />
            <span className="text-3xl font-bold text-gray-900">{session.totalReps}</span>
            <span className="text-sm text-gray-500 font-medium">Total Reps</span>
          </motion.div>
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center gap-2"
          >
            <Clock className="text-blue-500 mb-1" size={28} />
            <span className="text-3xl font-bold text-gray-900">{session.durationSeconds}s</span>
            <span className="text-sm text-gray-500 font-medium">Duration</span>
          </motion.div>
        </div>

        {/* Top Errors */}
        {session.errors.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100"
          >
            <div className="flex items-center gap-2 mb-4 text-gray-900">
              <AlertTriangle size={20} className="text-amber-500" />
              <h3 className="font-bold text-lg">Areas for Improvement</h3>
            </div>
            <ul className="space-y-3">
              {session.errors.map((error, idx) => (
                <li key={idx} className="flex items-start gap-3 text-gray-600 bg-gray-50 p-3 rounded-xl">
                  <div className="w-2 h-2 rounded-full bg-amber-500 mt-2 flex-shrink-0" />
                  <span>{error}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </div>

      <div className="mt-8 flex gap-4">
        <button 
          onClick={() => navigate('/')}
          className="flex-1 py-4 bg-gray-100 text-gray-900 rounded-xl font-bold hover:bg-gray-200 transition-colors"
        >
          Back to Exercises
        </button>
        <button 
          onClick={() => navigate(`/camera/${session.exercise}`)}
          className="flex-1 py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
        >
          <RotateCcw size={20} />
          Try Again
        </button>
      </div>
    </div>
  );
};
