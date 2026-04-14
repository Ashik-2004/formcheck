import React, { useEffect, useRef, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Webcam from 'react-webcam';
import * as tf from '@tensorflow/tfjs';
import '@tensorflow/tfjs-backend-webgl';
import * as poseDetection from '@tensorflow-models/pose-detection';
import { SkeletonOverlay } from '../components/SkeletonOverlay';
import { FeedbackOverlay } from '../components/FeedbackOverlay';
import { analyseExercise, RepCounter, Keypoint, calculateAngle } from '../lib/poseAnalysis';
import { saveSession } from '../lib/storage';
import { XCircle } from 'lucide-react';

export const CameraScreen: React.FC = () => {
  const { exerciseId } = useParams<{ exerciseId: string }>();
  const navigate = useNavigate();
  const webcamRef = useRef<Webcam>(null);
  const [model, setModel] = useState<poseDetection.PoseDetector | null>(null);
  const [keypoints, setKeypoints] = useState<Keypoint[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [errorJoints, setErrorJoints] = useState<string[]>([]);
  const [score, setScore] = useState<number>(100);
  const [repCount, setRepCount] = useState<number>(0);
  const [isReady, setIsReady] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  
  const repCounterRef = useRef<RepCounter | null>(null);
  const requestRef = useRef<number>();
  const sessionStartTimeRef = useRef<number>(Date.now());
  const allScoresRef = useRef<number[]>([]);
  const allErrorsRef = useRef<string[]>([]);

  useEffect(() => {
    if (exerciseId) {
      // Choose a joint to track for reps based on exercise
      const jointToTrack = exerciseId === 'squat' ? 'left_knee' : 'left_elbow';
      repCounterRef.current = new RepCounter(exerciseId, jointToTrack);
    }
  }, [exerciseId]);

  useEffect(() => {
    const loadModel = async () => {
      await tf.ready();
      const detectorConfig = { modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING };
      const detector = await poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, detectorConfig);
      setModel(detector);
      setIsReady(true);
    };
    loadModel();
    
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const detectPose = useCallback(async () => {
    if (
      typeof webcamRef.current !== "undefined" &&
      webcamRef.current !== null &&
      webcamRef.current.video?.readyState === 4 &&
      model
    ) {
      const video = webcamRef.current.video;
      const videoWidth = video.videoWidth;
      const videoHeight = video.videoHeight;

      if (dimensions.width !== videoWidth) {
        setDimensions({ width: videoWidth, height: videoHeight });
      }

      const poses = await model.estimatePoses(video);
      
      if (poses.length > 0) {
        const currentKeypoints = poses[0].keypoints;
        setKeypoints(currentKeypoints);

        if (exerciseId) {
          const analysis = analyseExercise(exerciseId, currentKeypoints);
          setErrors(analysis.errors);
          setErrorJoints(analysis.errorJoints);
          setScore(analysis.score);
          
          allScoresRef.current.push(analysis.score);
          analysis.errors.forEach(e => allErrorsRef.current.push(e));

          // Update rep counter
          if (repCounterRef.current) {
            // Find the angle for the tracked joint
            let angle = -1;
            if (exerciseId === 'push-up') {
              const ls = currentKeypoints.find(k => k.name === 'left_shoulder');
              const le = currentKeypoints.find(k => k.name === 'left_elbow');
              const lw = currentKeypoints.find(k => k.name === 'left_wrist');
              const rs = currentKeypoints.find(k => k.name === 'right_shoulder');
              const re = currentKeypoints.find(k => k.name === 'right_elbow');
              const rw = currentKeypoints.find(k => k.name === 'right_wrist');
              
              let leftAngle = (ls && le && lw) ? calculateAngle(ls, le, lw) : -1;
              let rightAngle = (rs && re && rw) ? calculateAngle(rs, re, rw) : -1;
              
              angle = leftAngle !== -1 ? leftAngle : rightAngle;
            } else if (exerciseId === 'squat') {
              const lh = currentKeypoints.find(k => k.name === 'left_hip');
              const lk = currentKeypoints.find(k => k.name === 'left_knee');
              const la = currentKeypoints.find(k => k.name === 'left_ankle');
              const rh = currentKeypoints.find(k => k.name === 'right_hip');
              const rk = currentKeypoints.find(k => k.name === 'right_knee');
              const ra = currentKeypoints.find(k => k.name === 'right_ankle');
              
              let leftAngle = (lh && lk && la) ? calculateAngle(lh, lk, la) : -1;
              let rightAngle = (rh && rk && ra) ? calculateAngle(rh, rk, ra) : -1;
              
              angle = leftAngle !== -1 ? leftAngle : rightAngle;
            }
            
            repCounterRef.current.update(angle);
            setRepCount(repCounterRef.current.repCount);
          }
        }
      }
    }
    requestRef.current = requestAnimationFrame(detectPose);
  }, [model, exerciseId, dimensions.width]);

  useEffect(() => {
    if (isReady) {
      requestRef.current = requestAnimationFrame(detectPose);
    }
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [isReady, detectPose]);

  const handleStop = () => {
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    
    const durationSeconds = Math.floor((Date.now() - sessionStartTimeRef.current) / 1000);
    const avgScore = allScoresRef.current.length > 0 
      ? Math.round(allScoresRef.current.reduce((a, b) => a + b, 0) / allScoresRef.current.length)
      : 0;
      
    // Get top errors
    const errorCounts = allErrorsRef.current.reduce((acc, err) => {
      acc[err] = (acc[err] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const topErrors = Object.entries(errorCounts)
      .sort((a, b) => (b[1] as number) - (a[1] as number))
      .slice(0, 3)
      .map(e => e[0]);

    const session = saveSession({
      exercise: exerciseId || 'Unknown',
      totalReps: repCount,
      formScore: avgScore,
      errors: topErrors,
      durationSeconds,
    });

    navigate(`/summary/${session.id}`);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex flex-col">
      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center text-white z-20 bg-black">
          <div className="flex flex-col items-center gap-4">
            <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
            <p>Loading AI Model...</p>
          </div>
        </div>
      )}
      
      <div className="relative flex-1 w-full h-full">
        {/* @ts-ignore */}
        <Webcam
          ref={webcamRef}
          audio={false}
          className="absolute inset-0 w-full h-full object-cover"
          videoConstraints={{ facingMode: 'user' }}
          mirrored={true}
        />
        
        {dimensions.width > 0 && (
          <div className="absolute inset-0" style={{ transform: 'scaleX(-1)' }}>
            <SkeletonOverlay 
              keypoints={keypoints} 
              width={dimensions.width} 
              height={dimensions.height} 
              errorJoints={errorJoints}
            />
          </div>
        )}

        <FeedbackOverlay 
          exercise={exerciseId || ''} 
          repCount={repCount} 
          errors={errors} 
          score={score} 
        />
      </div>

      <div className="absolute bottom-8 left-0 right-0 flex justify-center z-20">
        <button 
          onClick={handleStop}
          className="bg-red-500 text-white p-4 rounded-full shadow-lg flex items-center justify-center hover:bg-red-600 transition-colors"
        >
          <XCircle size={32} />
        </button>
      </div>
    </div>
  );
};
