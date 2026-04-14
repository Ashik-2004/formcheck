/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ExercisePickerScreen } from './screens/ExercisePickerScreen';
import { CameraScreen } from './screens/CameraScreen';
import { SessionSummaryScreen } from './screens/SessionSummaryScreen';

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<ExercisePickerScreen />} />
        <Route path="/camera/:exerciseId" element={<CameraScreen />} />
        <Route path="/summary/:sessionId" element={<SessionSummaryScreen />} />
      </Routes>
    </Router>
  );
}
