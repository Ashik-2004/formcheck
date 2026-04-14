import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface FeedbackOverlayProps {
  exercise: string;
  repCount: number;
  errors: string[];
  score: number;
}

export const FeedbackOverlay: React.FC<FeedbackOverlayProps> = ({ exercise, repCount, errors, score }) => {
  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-10">
      {/* Top Bar */}
      <div className="flex justify-between items-start">
        <div className="bg-black/50 backdrop-blur-sm text-white px-4 py-2 rounded-full font-semibold capitalize">
          {exercise}
        </div>
        <div className="bg-black/50 backdrop-blur-sm text-white px-6 py-3 rounded-2xl flex flex-col items-center">
          <span className="text-xs uppercase tracking-wider opacity-80">Reps</span>
          <span className="text-4xl font-bold">{repCount}</span>
        </div>
      </div>

      {/* Bottom Section */}
      <div className="flex flex-col gap-4">
        {/* Error Cues */}
        <div className="flex flex-col gap-2 items-center">
          <AnimatePresence>
            {errors.slice(0, 2).map((error, idx) => (
              <motion.div
                key={error + idx}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-red-500/90 text-white px-4 py-2 rounded-full font-medium shadow-lg"
              >
                {error}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Score Bar */}
        <div className="bg-black/50 backdrop-blur-sm rounded-2xl p-4 flex items-center gap-4">
          <div className="text-white font-semibold">Form Score</div>
          <div className="flex-1 h-3 bg-gray-700 rounded-full overflow-hidden">
            <motion.div
              className={`h-full rounded-full ${score >= 80 ? 'bg-green-500' : score >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
              initial={{ width: 0 }}
              animate={{ width: `${score}%` }}
              transition={{ type: 'spring', bounce: 0, duration: 0.5 }}
            />
          </div>
          <div className="text-white font-bold w-10 text-right">{Math.round(score)}</div>
        </div>
      </div>
    </div>
  );
};
