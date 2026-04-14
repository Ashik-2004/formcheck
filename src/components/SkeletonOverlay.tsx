import React, { useEffect, useRef } from 'react';
import { Keypoint } from '@tensorflow-models/pose-detection';

interface SkeletonOverlayProps {
  keypoints: Keypoint[];
  width: number;
  height: number;
  errorJoints: string[];
}

const CONNECTIONS = [
  ['nose', 'left_eye'], ['nose', 'right_eye'], ['left_eye', 'left_ear'], ['right_eye', 'right_ear'],
  ['left_shoulder', 'right_shoulder'], ['left_shoulder', 'left_elbow'], ['right_shoulder', 'right_elbow'],
  ['left_elbow', 'left_wrist'], ['right_elbow', 'right_wrist'], ['left_shoulder', 'left_hip'],
  ['right_shoulder', 'right_hip'], ['left_hip', 'right_hip'], ['left_hip', 'left_knee'],
  ['right_hip', 'right_knee'], ['left_knee', 'left_ankle'], ['right_knee', 'right_ankle']
];

export const SkeletonOverlay: React.FC<SkeletonOverlayProps> = ({ keypoints, width, height, errorJoints }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    const getPoint = (name: string) => keypoints.find(k => k.name === name);

    // Draw lines
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    CONNECTIONS.forEach(([p1, p2]) => {
      const kp1 = getPoint(p1);
      const kp2 = getPoint(p2);
      if (kp1 && kp2 && kp1.score && kp1.score > 0.3 && kp2.score && kp2.score > 0.3) {
        ctx.beginPath();
        ctx.moveTo(kp1.x, kp1.y);
        ctx.lineTo(kp2.x, kp2.y);
        ctx.stroke();
      }
    });

    // Draw points
    keypoints.forEach(kp => {
      if (kp.score && kp.score > 0.3) {
        ctx.beginPath();
        ctx.arc(kp.x, kp.y, 5, 0, 2 * Math.PI);
        ctx.fillStyle = errorJoints.includes(kp.name || '') ? '#ef4444' : '#22c55e';
        ctx.fill();
      }
    });
  }, [keypoints, width, height, errorJoints]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="absolute top-0 left-0 w-full h-full object-cover pointer-events-none"
    />
  );
};
