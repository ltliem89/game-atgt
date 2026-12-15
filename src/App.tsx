import { useState } from 'react';
import { KidsTrafficQuiz } from './components/KidsTrafficQuiz';
import { TrafficGame3D } from './components/TrafficGame3D';

export default function App() {
  const [mode, setMode] = useState<'3d' | 'kids'>('3d');

  return mode === '3d' ? (
    <TrafficGame3D onOpenKidsMode={() => setMode('kids')} />
  ) : (
    <KidsTrafficQuiz onBackTo3D={() => setMode('3d')} />
  );
}
