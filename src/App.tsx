import { Canvas } from './components/Canvas';
import { Toolbar } from './components/Toolbar';
import { ErrorDisplay } from './components/ErrorDisplay';
import { AnalysisPanel } from './components/AnalysisPanel';

function App() {
  return (
    <div className="w-screen h-screen overflow-hidden bg-gray-100" style={{ width: '100vw', height: '100vh' }}>
      <Toolbar />
      <Canvas />
      <ErrorDisplay />
      <AnalysisPanel />
    </div>
  );
}

export default App;

