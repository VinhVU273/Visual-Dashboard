import React, { useRef } from 'react';
import { useStore } from '../store';
import { generateThumbnail, createVideoUrl, getVideoDimensions } from '../utils/videoUtils';

export const Toolbar: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const {
    addVideo,
    addFloatingNote,
    analyzeVideos,
    isAnalyzing,
  } = useStore();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    console.log('[TOOLBAR] handleFileUpload START:', {
      fileCount: files.length,
      files: files.map(f => ({ name: f.name, type: f.type, size: f.size })),
    });
    
    for (const file of files) {
      if (file.type.startsWith('video/')) {
        console.log('[TOOLBAR] Processing video file:', file.name);
        try {
          console.log('[TOOLBAR] Step 1: Starting Promise.all for thumbnail, URL, dimensions');
          const [thumbnail, url, dimensions] = await Promise.all([
            generateThumbnail(file),
            Promise.resolve(createVideoUrl(file)),
            getVideoDimensions(file),
          ]);

          console.log('[TOOLBAR] Step 2: Promise.all completed:', {
            hasThumbnail: !!thumbnail,
            thumbnailLength: thumbnail?.length,
            videoUrl: url,
            dimensions,
          });

          const aspectRatio = dimensions.width / dimensions.height;
          const baseWidth = 320;
          const baseHeight = baseWidth / aspectRatio;

          const videoData = {
            url,
            thumbnail,
            title: file.name.replace(/\.[^/.]+$/, ''),
            note: '',
            x: Math.random() * 500 + 100,
            y: Math.random() * 500 + 100,
            width: baseWidth,
            height: baseHeight,
            isPlaying: true, // Auto-play when imported
          };

          console.log('[TOOLBAR] Step 3: Calling addVideo with data:', {
            ...videoData,
            thumbnail: `[${thumbnail?.substring(0, 50)}...]`,
          });

          addVideo(videoData);
          
          console.log('[TOOLBAR] Step 4: addVideo called successfully for:', file.name);
        } catch (error) {
          console.error('[TOOLBAR] ERROR processing video:', file.name, error);
          alert(`Failed to process ${file.name}`);
        }
      } else {
        console.log('[TOOLBAR] Skipping non-video file:', file.name, file.type);
      }
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    
    console.log('[TOOLBAR] handleFileUpload COMPLETE');
  };

  const handleAddNote = () => {
    addFloatingNote({
      text: '',
      x: Math.random() * 500 + 100,
      y: Math.random() * 500 + 100,
      width: 200,
      height: 150,
      color: '#fef3c7',
    });
  };

  return (
    <div className="absolute top-4 left-4 right-4 z-50 flex gap-2 flex-wrap">
      <button
        onClick={() => fileInputRef.current?.click()}
        className="px-4 py-2 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 font-medium"
      >
        📹 Upload Videos
      </button>
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="video/*"
        onChange={handleFileUpload}
        className="hidden"
      />
      
      <button
        onClick={handleAddNote}
        className="px-4 py-2 bg-yellow-400 text-gray-800 rounded-lg shadow-md hover:bg-yellow-500 font-medium"
      >
        📝 Add Note
      </button>

      <button
        onClick={analyzeVideos}
        disabled={isAnalyzing}
        className="px-4 py-2 bg-purple-600 text-white rounded-lg shadow-md hover:bg-purple-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isAnalyzing ? '⏳ Analyzing...' : '🔍 Analyze Videos'}
      </button>
    </div>
  );
};

