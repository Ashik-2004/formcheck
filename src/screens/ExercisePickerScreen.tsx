import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';

const EXERCISES = [
  { id: 'push-up', name: 'Push-Up', icon: '💪', difficulty: 'Beginner' },
  { id: 'squat', name: 'Squat', icon: '🦵', difficulty: 'Beginner' },
  { id: 'deadlift', name: 'Deadlift', icon: '🏋️', difficulty: 'Advanced' },
  { id: 'plank', name: 'Plank', icon: '🧘', difficulty: 'Intermediate' },
  { id: 'pull-up', name: 'Pull-Up', icon: '🧗', difficulty: 'Advanced' },
  { id: 'lunge', name: 'Lunge', icon: '🚶', difficulty: 'Intermediate' },
];

export const ExercisePickerScreen: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-50 p-6 flex flex-col">
      <header className="mb-8 mt-4">
        <div className="flex items-center gap-2 text-blue-600 mb-2">
          <Activity size={28} />
          <h1 className="text-2xl font-bold text-gray-900">FormCheck</h1>
        </div>
        <p className="text-gray-500">Select an exercise to start analyzing your form.</p>
      </header>

      <div className="grid grid-cols-2 gap-4 flex-1">
        {EXERCISES.map((ex, idx) => (
          <motion.button
            key={ex.id}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
            onClick={() => navigate(`/camera/${ex.id}`)}
            className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-start text-left gap-3 hover:shadow-md transition-shadow"
          >
            <div className="text-4xl bg-gray-50 w-16 h-16 rounded-full flex items-center justify-center">
              {ex.icon}
            </div>
            <div>
              <h3 className="font-semibold text-gray-900">{ex.name}</h3>
              <span className="text-xs text-gray-500 font-medium px-2 py-1 bg-gray-100 rounded-md mt-1 inline-block">
                {ex.difficulty}
              </span>
            </div>
          </motion.button>
        ))}
      </div>
    </div>
  );
};
