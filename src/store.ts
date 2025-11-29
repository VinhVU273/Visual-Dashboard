import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { AppState, Video, FloatingNote, BoardState, ErrorLog, VideoAnalysis } from './types';
import { analyzeVideo, findCommonThemes } from './services/geminiService';
import { extractVideoFrames } from './utils/videoAnalysis';

const STORAGE_KEY = 'video-dashboard-board';

const defaultBoardState: BoardState = {
  scale: 1,
  position: { x: 0, y: 0 },
};

const loadFromStorage = (): { videos: Video[]; floatingNotes: FloatingNote[]; boardState: BoardState } | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error('Failed to load from storage:', error);
  }
  return null;
};

const saveToStorage = (videos: Video[], floatingNotes: FloatingNote[], boardState: BoardState) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ videos, floatingNotes, boardState }));
  } catch (error) {
    console.error('Failed to save to storage:', error);
  }
};

export const useStore = create<AppState>((set, get) => {
  const stored = loadFromStorage();
  
  const initialState: AppState = {
    videos: stored?.videos || [],
    floatingNotes: stored?.floatingNotes || [],
    boardState: stored?.boardState || defaultBoardState,
    selectedVideoId: null,
    errors: [],
    videoAnalyses: [],
    commonThemes: null,
    isAnalyzing: false,
    setGeminiApiKey: (key: string) => {
      localStorage.setItem('gemini_api_key', key);
    },
    analyzeVideos: async () => {
      const state = get();
      if (state.videos.length === 0) {
        alert('No videos to analyze');
        return;
      }

      // Check for API key first
      const envKey = (import.meta as any).env?.VITE_GEMINI_API_KEY;
      const storedKey = localStorage.getItem('gemini_api_key');
      if (!envKey && !storedKey) {
        const apiKey = prompt('Please enter your Gemini API key:\n\nGet it from: https://aistudio.google.com/apikey');
        if (!apiKey || apiKey.trim() === '') {
          alert('API key is required to analyze videos');
          return;
        }
        localStorage.setItem('gemini_api_key', apiKey.trim());
      }

      set({ isAnalyzing: true });
      
      try {
        const analyses: VideoAnalysis[] = [];
        const errors: string[] = [];
        
        // Analyze each video
        for (const video of state.videos) {
          try {
            console.log(`[ANALYZE] Starting analysis for: ${video.title}`);
            
            // Get video file from blob URL
            console.log(`[ANALYZE] Fetching video from: ${video.url}`);
            const response = await fetch(video.url);
            if (!response.ok) {
              throw new Error(`Failed to fetch video: ${response.status} ${response.statusText}`);
            }
            
            const blob = await response.blob();
            console.log(`[ANALYZE] Blob created: ${blob.size} bytes, type: ${blob.type}`);
            
            const file = new File([blob], video.title, { type: blob.type || 'video/mp4' });
            
            // Extract frames
            console.log(`[ANALYZE] Extracting frames from: ${video.title}`);
            const frames = await extractVideoFrames(file, 5);
            console.log(`[ANALYZE] Extracted ${frames.length} frames`);
            
            if (frames.length === 0) {
              throw new Error('No frames extracted from video');
            }
            
            // Analyze with Gemini
            console.log(`[ANALYZE] Sending to Gemini API: ${video.title}`);
            const analysis = await analyzeVideo(video.id, video.title, frames);
            console.log(`[ANALYZE] Analysis complete for: ${video.title}`, analysis);
            analyses.push(analysis);
          } catch (error: any) {
            const errorMsg = `Error analyzing "${video.title}": ${error?.message || error}`;
            console.error(`[ANALYZE] ${errorMsg}`, error);
            errors.push(errorMsg);
          }
        }
        
        console.log(`[ANALYZE] Completed: ${analyses.length}/${state.videos.length} videos analyzed`);
        
        // Find common themes
        if (analyses.length > 0) {
          console.log('[ANALYZE] Finding common themes...');
          const common = await findCommonThemes(analyses);
          console.log('[ANALYZE] Common themes found:', common);
          set({ 
            videoAnalyses: analyses,
            commonThemes: common,
            isAnalyzing: false 
          });
          
          if (errors.length > 0) {
            console.warn('[ANALYZE] Some videos failed to analyze:', errors);
          }
        } else {
          set({ isAnalyzing: false });
          const errorDetails = errors.length > 0 ? `\n\nErrors:\n${errors.join('\n')}` : '';
          alert(`Failed to analyze videos. No videos were successfully analyzed.${errorDetails}`);
        }
      } catch (error: any) {
        console.error('[ANALYZE] Fatal error in analyzeVideos:', error);
        set({ isAnalyzing: false });
        const errorMessage = error?.message || 'Error analyzing videos. Please check your API key and console for details.';
        alert(errorMessage);
      }
    },
    addVideo: (video) => {
      console.log('[STORE] addVideo CALLED with:', {
        title: video.title,
        url: video.url,
        hasThumbnail: !!video.thumbnail,
        isPlaying: video.isPlaying,
        position: { x: video.x, y: video.y },
        size: { width: video.width, height: video.height },
      });
      
      const newVideo: Video = {
        ...video,
        id: uuidv4(),
        createdAt: Date.now(),
      };
      
      console.log('[STORE] addVideo - Created video object:', {
        id: newVideo.id,
        url: newVideo.url,
        isPlaying: newVideo.isPlaying,
      });
      
      set((state) => {
        const newVideos = [...state.videos, newVideo];
        console.log('[STORE] addVideo - Updating state, total videos:', newVideos.length);
        saveToStorage(newVideos, state.floatingNotes, state.boardState);
        console.log('[STORE] addVideo - State updated and saved to storage');
        return { videos: newVideos };
      });
    },
    updateVideo: (id, updates) => {
      set((state) => {
        const newVideos = state.videos.map((v) =>
          v.id === id ? { ...v, ...updates } : v
        );
        saveToStorage(newVideos, state.floatingNotes, state.boardState);
        return { videos: newVideos };
      });
    },
    deleteVideo: (id) => {
      set((state) => {
        const newVideos = state.videos.filter((v) => v.id !== id);
        saveToStorage(newVideos, state.floatingNotes, state.boardState);
        return { videos: newVideos };
      });
    },
    addFloatingNote: (note) => {
      const newNote: FloatingNote = {
        ...note,
        id: uuidv4(),
        createdAt: Date.now(),
      };
      set((state) => {
        const newNotes = [...state.floatingNotes, newNote];
        saveToStorage(state.videos, newNotes, state.boardState);
        return { floatingNotes: newNotes };
      });
    },
    updateFloatingNote: (id, updates) => {
      set((state) => {
        const newNotes = state.floatingNotes.map((n) =>
          n.id === id ? { ...n, ...updates } : n
        );
        saveToStorage(state.videos, newNotes, state.boardState);
        return { floatingNotes: newNotes };
      });
    },
    deleteFloatingNote: (id) => {
      set((state) => {
        const newNotes = state.floatingNotes.filter((n) => n.id !== id);
        saveToStorage(state.videos, newNotes, state.boardState);
        return { floatingNotes: newNotes };
      });
    },
    updateBoardState: (updates) => {
      set((state) => {
        const newBoardState = { ...state.boardState, ...updates };
        saveToStorage(state.videos, state.floatingNotes, newBoardState);
        return { boardState: newBoardState };
      });
    },
    setSelectedVideo: (id) => {
      set({ selectedVideoId: id });
    },
    addError: (message, details) => {
      const error: ErrorLog = {
        message,
        details,
        timestamp: Date.now(),
      };
      set((state) => ({
        errors: [...state.errors, error].slice(-10), // Keep last 10 errors
      }));
      console.error('App Error:', message, details);
    },
    clearErrors: () => {
      set({ errors: [] });
    },
  };

  return initialState;
});

