export interface Video {
  id: string;
  url: string;
  thumbnail?: string;
  title: string;
  note: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isPlaying: boolean;
  createdAt: number;
}

export interface FloatingNote {
  id: string;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  createdAt: number;
}

export interface BoardState {
  scale: number;
  position: { x: number; y: number };
}

export interface ErrorLog {
  message: string;
  details?: any;
  timestamp: number;
}

export interface VideoAnalysis {
  videoId: string;
  title: string;
  description: string;
  themes: string[];
  objects: string[];
  colors: string[];
  mood: string;
  sceneType: string;
}

export interface CommonThemes {
  commonThemes: string[];
  commonObjects: string[];
  commonColors: string[];
  commonMood: string;
  summary: string;
}

export interface AppState {
  videos: Video[];
  floatingNotes: FloatingNote[];
  boardState: BoardState;
  selectedVideoId: string | null;
  errors: ErrorLog[];
  addVideo: (video: Omit<Video, 'id' | 'createdAt'>) => void;
  updateVideo: (id: string, updates: Partial<Video>) => void;
  deleteVideo: (id: string) => void;
  addFloatingNote: (note: Omit<FloatingNote, 'id' | 'createdAt'>) => void;
  updateFloatingNote: (id: string, updates: Partial<FloatingNote>) => void;
  deleteFloatingNote: (id: string) => void;
  updateBoardState: (state: Partial<BoardState>) => void;
  setSelectedVideo: (id: string | null) => void;
  addError: (message: string, details?: any) => void;
  clearErrors: () => void;
  videoAnalyses: VideoAnalysis[];
  commonThemes: CommonThemes | null;
  isAnalyzing: boolean;
  analyzeVideos: () => Promise<void>;
  setGeminiApiKey: (key: string) => void;
}

