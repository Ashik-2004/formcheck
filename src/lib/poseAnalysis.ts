import * as poseDetection from '@tensorflow-models/pose-detection';

export type Keypoint = poseDetection.Keypoint;

export function calculateAngle(a: Keypoint, b: Keypoint, c: Keypoint): number {
  if ((a.score ?? 0) < 0.3 || (b.score ?? 0) < 0.3 || (c.score ?? 0) < 0.3) {
    return -1; // Invalid angle due to low confidence
  }
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let angle = Math.abs((radians * 180.0) / Math.PI);
  if (angle > 180.0) {
    angle = 360 - angle;
  }
  return angle;
}

export interface AnalysisResult {
  errors: string[];
  score: number;
  errorJoints: string[];
}

const getPoint = (keypoints: Keypoint[], name: string) => keypoints.find(k => k.name === name);

export function analysePushUp(keypoints: Keypoint[]): AnalysisResult {
  const errors: string[] = [];
  const errorJoints: string[] = [];
  let score = 100;

  const leftShoulder = getPoint(keypoints, 'left_shoulder');
  const leftElbow = getPoint(keypoints, 'left_elbow');
  const leftWrist = getPoint(keypoints, 'left_wrist');
  const leftHip = getPoint(keypoints, 'left_hip');
  const leftKnee = getPoint(keypoints, 'left_knee');
  const leftAnkle = getPoint(keypoints, 'left_ankle');
  const nose = getPoint(keypoints, 'nose');

  if (leftShoulder && leftHip && leftAnkle) {
    const hipAngle = calculateAngle(leftShoulder, leftHip, leftAnkle);
    if (hipAngle !== -1 && (hipAngle < 150 || hipAngle > 190)) {
      errors.push("Hips too high/low");
      errorJoints.push('left_hip', 'right_hip');
      score -= 20;
    }
  }

  if (nose && leftShoulder) {
    if (nose.score && nose.score > 0.3 && leftShoulder.score && leftShoulder.score > 0.3) {
      if (nose.y > leftShoulder.y + 50) { // arbitrary threshold for web
        errors.push("Head dropping");
        errorJoints.push('nose');
        score -= 10;
      }
    }
  }

  return { errors, score: Math.max(0, score), errorJoints };
}

export function analyseSquat(keypoints: Keypoint[]): AnalysisResult {
  const errors: string[] = [];
  const errorJoints: string[] = [];
  let score = 100;

  const leftHip = getPoint(keypoints, 'left_hip');
  const leftKnee = getPoint(keypoints, 'left_knee');
  const leftAnkle = getPoint(keypoints, 'left_ankle');
  const leftShoulder = getPoint(keypoints, 'left_shoulder');

  if (leftHip && leftKnee && leftAnkle) {
    const kneeAngle = calculateAngle(leftHip, leftKnee, leftAnkle);
    // We don't necessarily error on knee angle unless it's a specific phase, 
    // but we can check if knees are caving in by comparing x coordinates of hips, knees, ankles
    const rightHip = getPoint(keypoints, 'right_hip');
    const rightKnee = getPoint(keypoints, 'right_knee');
    
    if (leftKnee.score && leftKnee.score > 0.3 && rightKnee.score && rightKnee.score > 0.3) {
      const kneeDist = Math.abs(leftKnee.x - rightKnee.x);
      const hipDist = Math.abs((leftHip?.x || 0) - (rightHip?.x || 0));
      if (kneeDist < hipDist * 0.7) {
        errors.push("Knees caving in");
        errorJoints.push('left_knee', 'right_knee');
        score -= 30;
      }
    }
  }

  if (leftShoulder && leftHip && leftKnee) {
    const backAngle = calculateAngle(leftShoulder, leftHip, leftKnee);
    if (backAngle !== -1 && backAngle < 45) {
      errors.push("Torso leaning too far forward");
      errorJoints.push('left_hip', 'right_hip', 'left_shoulder', 'right_shoulder');
      score -= 20;
    }
  }

  return { errors, score: Math.max(0, score), errorJoints };
}

export function analyseExercise(exercise: string, keypoints: Keypoint[]): AnalysisResult {
  switch (exercise.toLowerCase()) {
    case 'push-up':
      return analysePushUp(keypoints);
    case 'squat':
      return analyseSquat(keypoints);
    default:
      return { errors: [], score: 100, errorJoints: [] };
  }
}

export class RepCounter {
  exercise: string;
  jointName: string;
  repCount: number = 0;
  lastRepTimestamp: number = 0;
  buffer: number[] = [];
  state: 'up' | 'down' = 'up';

  constructor(exercise: string, jointName: string) {
    this.exercise = exercise;
    this.jointName = jointName;
  }

  update(angle: number) {
    if (angle === -1) return;

    this.buffer.push(angle);
    if (this.buffer.length > 5) {
      this.buffer.shift();
    }

    // Median filter
    const sorted = [...this.buffer].sort((a, b) => a - b);
    const medianAngle = sorted[Math.floor(sorted.length / 2)];

    let downThreshold = 90;
    let upThreshold = 160;

    if (this.exercise === 'push-up') {
      downThreshold = 90;
      upThreshold = 160;
    } else if (this.exercise === 'squat') {
      downThreshold = 95;
      upThreshold = 160;
    } else if (this.exercise === 'lunge') {
      downThreshold = 90;
      upThreshold = 165;
    }

    const now = Date.now();

    if (this.state === 'up' && medianAngle < downThreshold) {
      this.state = 'down';
    } else if (this.state === 'down' && medianAngle > upThreshold) {
      if (now - this.lastRepTimestamp > 500) { // 0.5s debounce
        this.repCount++;
        this.lastRepTimestamp = now;
        this.state = 'up';
      }
    }
  }

  reset() {
    this.repCount = 0;
    this.lastRepTimestamp = 0;
    this.buffer = [];
    this.state = 'up';
  }
}
