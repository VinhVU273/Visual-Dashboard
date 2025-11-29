import React, { useRef, useEffect } from 'react';
import { Canvas as FabricCanvas } from 'fabric';
import { useStore } from '../store';
import { VideoCard } from './VideoCard';
import { FloatingNote } from './FloatingNote';

export const Canvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<FabricCanvas | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    videos,
    floatingNotes,
    boardState,
    addVideo,
  } = useStore();

  // Initialize Fabric.js canvas
  useEffect(() => {
    if (!canvasRef.current) return;

    console.log('[CANVAS] Initializing Fabric.js canvas');

    const canvas = new FabricCanvas(canvasRef.current, {
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#f3f4f6',
      selection: true, // Allow selection
      allowTouchScrolling: false, // Disable touch scrolling
    });

    fabricCanvasRef.current = canvas;

    // Lock canvas - màn hình cứng
    canvas.setZoom(1);
    canvas.viewportTransform = [1, 0, 0, 1, 0, 0];

    // Handle window resize
    const handleResize = () => {
      canvas.setWidth(window.innerWidth);
      canvas.setHeight(window.innerHeight);
      canvas.renderAll();
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      canvas.dispose();
      fabricCanvasRef.current = null;
    };
  }, []); // Only run on mount

  // Lock canvas position and zoom - màn hình cứng
  useEffect(() => {
    if (!fabricCanvasRef.current) return;

    const canvas = fabricCanvasRef.current;
    // Lock zoom to 1
    canvas.setZoom(1);
    
    // Lock position to center (0, 0)
    canvas.viewportTransform = [1, 0, 0, 1, 0, 0];
    
    // Enable selection for dragging
    canvas.selection = true;
    
    // Update all video objects to maintain constant size (scale = 1)
    canvas.getObjects().forEach((obj) => {
      if (obj.type === 'image' && (obj as any).objectCaching === false) {
        obj.set({
          scaleX: 1,
          scaleY: 1,
          selectable: true,
          evented: true,
          lockMovementX: false,
          lockMovementY: false,
        });
        obj.setCoords();
      }
    });
    
    canvas.renderAll();
  }, []); // Only run once on mount

  // Zoom disabled - màn hình cứng
  // useEffect(() => {
  //   // Zoom functionality disabled
  // }, [updateBoardState]);

  // Panning disabled - màn hình cứng
  // useEffect(() => {
  //   // Panning functionality disabled
  // }, [updateBoardState, presentationMode]);

  // Handle drag and drop
  useEffect(() => {
    if (!containerRef.current) return;

    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDrop = async (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (!fabricCanvasRef.current) return;

      const canvas = fabricCanvasRef.current;
      const pointer = canvas.getPointer(e);
      const vpt = canvas.viewportTransform;
      if (!vpt) return;

      // Convert screen coordinates to canvas coordinates
      // Canvas is locked at zoom 1 and position (0, 0)
      const dropX = pointer.x;
      const dropY = pointer.y;

      const files = Array.from(e.dataTransfer?.files || []);

      for (const file of files) {
        if (file.type.startsWith('video/')) {
          try {
            const { generateThumbnail, createVideoUrl, getVideoDimensions } = await import('../utils/videoUtils');
            const [thumbnail, url, dimensions] = await Promise.all([
              generateThumbnail(file),
              Promise.resolve(createVideoUrl(file)),
              getVideoDimensions(file),
            ]);

            const aspectRatio = dimensions.width / dimensions.height;
            const baseWidth = 320;
            const baseHeight = baseWidth / aspectRatio;

            addVideo({
              url,
              thumbnail,
              title: file.name.replace(/\.[^/.]+$/, ''),
              note: '',
              x: dropX,
              y: dropY,
              width: baseWidth,
              height: baseHeight,
              isPlaying: true, // Auto-play when dropped
            });
          } catch (error) {
            console.error('Error processing video:', error);
            alert(`Failed to process ${file.name}`);
          }
        }
      }
    };

    const container = containerRef.current;
    container.addEventListener('dragover', handleDragOver);
    container.addEventListener('drop', handleDrop);

    return () => {
      container.removeEventListener('dragover', handleDragOver);
      container.removeEventListener('drop', handleDrop);
    };
  }, [addVideo]);

  return (
    <div 
      ref={containerRef}
      className="w-full h-full relative overflow-hidden"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => e.preventDefault()}
    >
      <canvas ref={canvasRef} />
      
      {/* Render videos and notes as HTML overlays */}
      {videos.map((video) => (
        <VideoCard 
          key={video.id} 
          video={video} 
          scale={boardState.scale || 1} 
          stagePos={boardState.position || { x: 0, y: 0 }}
          fabricCanvas={fabricCanvasRef.current}
        />
      ))}
      {floatingNotes.map((note) => (
        <FloatingNote 
          key={note.id} 
          note={note} 
          scale={boardState.scale || 1} 
          stagePos={boardState.position || { x: 0, y: 0 }}
          fabricCanvas={fabricCanvasRef.current}
        />
      ))}
    </div>
  );
};
