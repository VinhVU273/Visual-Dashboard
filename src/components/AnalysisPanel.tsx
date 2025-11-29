import React from 'react';
import { useStore } from '../store';

export const AnalysisPanel: React.FC = () => {
  const { commonThemes, isAnalyzing, analyzeVideos } = useStore();

  if (isAnalyzing) {
    return (
      <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-4 z-50 max-w-md">
        <div className="flex items-center gap-2">
          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
          <span>Analyzing videos...</span>
        </div>
      </div>
    );
  }

  if (!commonThemes) return null;

  return (
    <div className="absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-6 z-50 max-w-2xl max-h-96 overflow-y-auto">
      <h2 className="text-xl font-bold mb-4">📊 Video Analysis Results</h2>
      
      <div className="mb-4">
        <h3 className="font-semibold text-lg mb-2">Common Themes</h3>
        <div className="flex flex-wrap gap-2">
          {commonThemes.commonThemes.map((theme, i) => (
            <span key={i} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
              {theme}
            </span>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <h3 className="font-semibold text-lg mb-2">Common Objects</h3>
        <div className="flex flex-wrap gap-2">
          {commonThemes.commonObjects.map((obj, i) => (
            <span key={i} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
              {obj}
            </span>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <h3 className="font-semibold text-lg mb-2">Common Colors</h3>
        <div className="flex flex-wrap gap-2">
          {commonThemes.commonColors.map((color, i) => (
            <span key={i} className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
              {color}
            </span>
          ))}
        </div>
      </div>

      <div className="mb-4">
        <h3 className="font-semibold text-lg mb-2">Overall Mood</h3>
        <p className="text-gray-700">{commonThemes.commonMood}</p>
      </div>

      <div className="mb-4">
        <h3 className="font-semibold text-lg mb-2">Summary</h3>
        <p className="text-gray-700">{commonThemes.summary}</p>
      </div>

      <button
        onClick={analyzeVideos}
        className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        🔄 Re-analyze
      </button>
    </div>
  );
};

