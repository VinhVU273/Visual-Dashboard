import React, { useRef, useEffect } from 'react';
import { Canvas, Image } from 'fabric';
import { useStore } from '../store';
import type { Video } from '../types';

interface VideoCardProps {
  video: Video;
  scale: number;
  stagePos?: { x: number; y: number };
  fabricCanvas: Canvas | null;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, scale, stagePos = { x: 0, y: 0 }, fabricCanvas }) => {
  console.log('[VIDEO_CARD] RENDER:', {
    videoId: video.id,
    title: video.title,
    url: video.url,
    isPlaying: video.isPlaying,
    position: { x: video.x, y: video.y },
    scale,
    stagePos,
  });
  
  const videoObjectRef = useRef<Image | null>(null);
  const videoElementRef = useRef<HTMLVideoElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const { updateVideo, setSelectedVideo, deleteVideo } = useStore();
  const isPlaying = video.isPlaying;

  // Use video's actual dimensions to maintain aspect ratio
  const VIDEO_WIDTH = video.width || 320;
  const VIDEO_HEIGHT = video.height || 240;
  const TITLE_HEIGHT = 30;
  const NOTE_HEIGHT = 60;

  // Create video element and Fabric.js object
  useEffect(() => {
    if (!video.url || !fabricCanvas) {
      console.log('[VIDEO_CARD] No video URL or canvas, skipping video element creation');
      return;
    }

    console.log('[VIDEO_CARD] Creating video element for Fabric.js:', {
      videoId: video.id,
      title: video.title,
      url: video.url,
      urlType: typeof video.url,
      urlLength: video.url?.length,
      isValidBlob: video.url?.startsWith('blob:'),
    });

    if (!video.url || video.url.trim() === '') {
      console.error('[VIDEO_CARD] Invalid video URL:', {
        videoId: video.id,
        title: video.title,
        url: video.url,
      });
      return;
    }

    const videoEl = document.createElement('video');
    
    // Set video properties BEFORE setting src
    videoEl.preload = 'auto';
    videoEl.playsInline = true;
    videoEl.muted = false;
    videoEl.crossOrigin = 'anonymous';
    videoEl.style.width = `${VIDEO_WIDTH}px`;
    videoEl.style.height = `${VIDEO_HEIGHT}px`;
    videoEl.style.position = 'absolute';
    videoEl.style.top = '-9999px'; // Hide video element off-screen, Fabric.js will render it
    videoEl.style.left = '-9999px';
    
    // Append to DOM FIRST, then set src (so video can load properly)
    document.body.appendChild(videoEl);
    
    // Set src using both methods to ensure it sticks
    // Method 1: Direct assignment
    videoEl.src = video.url;
    
    // Method 2: Set attribute (more reliable for blob URLs)
    videoEl.setAttribute('src', video.url);
    
    // Force reload to ensure src is applied
    videoEl.load();
    
    // Wait a bit and verify src was set correctly
    setTimeout(() => {
      console.log('[VIDEO_CARD] Video element created with src (after delay):', {
        videoId: video.id,
        title: video.title,
        src: videoEl.src,
        currentSrc: videoEl.currentSrc,
        hasSrc: !!videoEl.src,
        srcLength: videoEl.src?.length,
        readyState: videoEl.readyState,
        isConnected: videoEl.isConnected,
        parentElement: videoEl.parentElement?.tagName,
        expectedUrl: video.url,
      });
      
      // Verify src was set correctly
      if (!videoEl.src || 
          videoEl.src.trim() === '' || 
          videoEl.src === window.location.href ||
          !videoEl.src.startsWith('blob:')) {
        console.error('[VIDEO_CARD] Video src not set correctly after delay:', {
          videoId: video.id,
          title: video.title,
          expectedUrl: video.url,
          actualSrc: videoEl.src,
          currentSrc: videoEl.currentSrc,
        });
        
        // Try to set again
        videoEl.src = video.url;
        videoEl.setAttribute('src', video.url);
        videoEl.load();
        
        // Check again after another delay
        setTimeout(() => {
          if (!videoEl.src || 
              videoEl.src.trim() === '' || 
              videoEl.src === window.location.href ||
              !videoEl.src.startsWith('blob:')) {
            console.error('[VIDEO_CARD] Video src still not set correctly after retry:', {
              videoId: video.id,
              title: video.title,
              expectedUrl: video.url,
              actualSrc: videoEl.src,
              currentSrc: videoEl.currentSrc,
            });
            // Cleanup
            if (videoEl.parentNode) {
              videoEl.parentNode.removeChild(videoEl);
            }
          }
        }, 100);
      }
    }, 50);
    
    videoElementRef.current = videoEl;

    // Wait for video to load metadata before creating Fabric.js Image
    const createFabricImage = () => {
      // Triple check src is still set and valid
      // Use currentSrc as fallback since src might be reset by browser
      const actualSrc = videoEl.currentSrc || videoEl.src;
      if (!actualSrc || 
          actualSrc.trim() === '' || 
          actualSrc === window.location.href ||
          !actualSrc.startsWith('blob:')) {
        console.error('[VIDEO_CARD] Video src lost or invalid before creating Fabric Image:', {
          videoId: video.id,
          title: video.title,
          expectedUrl: video.url,
          actualSrc: videoEl.src,
          currentSrc: videoEl.currentSrc,
          readyState: videoEl.readyState,
          networkState: videoEl.networkState,
        });
        
        // Try to fix src
        videoEl.src = video.url;
        videoEl.setAttribute('src', video.url);
        videoEl.load();
        
        return;
      }
      
      // Ensure src is set correctly before proceeding
      if (videoEl.src !== video.url && videoEl.currentSrc !== video.url) {
        console.warn('[VIDEO_CARD] Video src mismatch, resetting:', {
          videoId: video.id,
          title: video.title,
          expectedUrl: video.url,
          actualSrc: videoEl.src,
          currentSrc: videoEl.currentSrc,
        });
        videoEl.src = video.url;
        videoEl.setAttribute('src', video.url);
        videoEl.load();
      }

      // Verify video element is still in DOM
      if (!videoEl.isConnected) {
        console.error('[VIDEO_CARD] Video element not in DOM:', {
          videoId: video.id,
          title: video.title,
        });
        return;
      }

      console.log('[VIDEO_CARD] Creating Fabric.js Image from video element:', {
        videoId: video.id,
        title: video.title,
        videoSrc: videoEl.src,
        readyState: videoEl.readyState,
        networkState: videoEl.networkState,
        videoWidth: videoEl.videoWidth,
        videoHeight: videoEl.videoHeight,
        isConnected: videoEl.isConnected,
      });

      try {
        // Create a canvas to render video frames with video's aspect ratio
        const canvas = document.createElement('canvas');
        canvas.width = VIDEO_WIDTH;
        canvas.height = VIDEO_HEIGHT;
        const ctx = canvas.getContext('2d');
        
        if (!ctx) {
          throw new Error('Failed to get canvas context');
        }

        // Draw video frame to canvas
        const drawFrame = () => {
          if (videoEl && !videoEl.paused && !videoEl.ended && ctx) {
            try {
              // Check if video element is ready
              if (videoEl.readyState >= 2) {
                ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
              } else {
                console.warn('[VIDEO_CARD] Video not ready for drawing:', {
                  videoId: video.id,
                  readyState: videoEl.readyState,
                });
              }
            } catch (drawError) {
              console.error('[VIDEO_CARD] Error drawing video frame:', {
                videoId: video.id,
                title: video.title,
                error: drawError,
                readyState: videoEl.readyState,
                videoWidth: videoEl.videoWidth,
                videoHeight: videoEl.videoHeight,
              });
            }
          }
        };

        // Update canvas when video plays
        videoEl.addEventListener('play', () => {
          const updateFrame = () => {
            if (videoEl && !videoEl.paused && !videoEl.ended) {
              drawFrame();
              if (fabricCanvas) {
                fabricCanvas.renderAll();
              }
              animationFrameRef.current = requestAnimationFrame(updateFrame);
            }
          };
          updateFrame();
        });

        // Draw initial frame when video is ready
        videoEl.addEventListener('loadeddata', () => {
          console.log('[VIDEO_CARD] Video loadeddata event, drawing initial frame:', {
            videoId: video.id,
            title: video.title,
            readyState: videoEl.readyState,
            videoWidth: videoEl.videoWidth,
            videoHeight: videoEl.videoHeight,
          });
          drawFrame();
          if (fabricCanvas) {
            fabricCanvas.renderAll();
          }
        }, { once: true });
        
        // Also try to draw when canplay fires
        videoEl.addEventListener('canplay', () => {
          console.log('[VIDEO_CARD] Video canplay event, drawing frame:', {
            videoId: video.id,
            title: video.title,
            readyState: videoEl.readyState,
          });
          drawFrame();
          if (fabricCanvas) {
            fabricCanvas.renderAll();
          }
        }, { once: true });

        // Get current canvas zoom to calculate inverse scale (always 1 now since canvas is locked)
        const currentZoom = fabricCanvas.getZoom();
        const inverseScale = 1 / currentZoom;

        // Create Fabric.js image from canvas with video's actual dimensions
        const fabricVideo = new Image(canvas, {
          left: video.x,
          top: video.y + TITLE_HEIGHT,
          width: VIDEO_WIDTH,
          height: VIDEO_HEIGHT,
          scaleX: inverseScale,
          scaleY: inverseScale,
          selectable: true, // Allow selection
          evented: true, // Allow events
          hasControls: false,
          hasBorders: false,
          lockMovementX: false, // Allow movement
          lockMovementY: false,
          // Prevent video from being affected by canvas zoom
          // objectCaching: false is used to identify video objects
          objectCaching: false,
        });

        // Handle object movement (drag and drop) - when drag ends
        fabricVideo.on('modified', () => {
          const newX = fabricVideo.left || 0;
          const newY = (fabricVideo.top || 0) - TITLE_HEIGHT;
          updateVideo(video.id, { x: newX, y: newY });
        });

        // Handle click (only when not dragging)
        let isDragging = false;
        let dragStartTime = 0;
        let dragStartPos = { x: 0, y: 0 };
        
        fabricVideo.on('mousedown', () => {
          dragStartTime = Date.now();
          dragStartPos = { x: fabricVideo.left || 0, y: fabricVideo.top || 0 };
          isDragging = false;
        });

        fabricVideo.on('moving', () => {
          isDragging = true;
        });

        fabricVideo.on('mouseup', () => {
          const dragDuration = Date.now() - dragStartTime;
          const currentPos = { x: fabricVideo.left || 0, y: fabricVideo.top || 0 };
          const moved = Math.abs(currentPos.x - dragStartPos.x) > 5 || Math.abs(currentPos.y - dragStartPos.y) > 5;
          
          // Only toggle play/pause if it was a click (not a drag)
          if (!isDragging && !moved && dragDuration < 300) {
            setSelectedVideo(video.id);
            updateVideo(video.id, { isPlaying: !video.isPlaying });
          }
          
          isDragging = false;
        });

        videoObjectRef.current = fabricVideo;
        fabricCanvas.add(fabricVideo);
        console.log('[VIDEO_CARD] Fabric.js Image created and added to canvas:', {
          videoId: video.id,
          title: video.title,
        });
      } catch (error) {
        console.error('[VIDEO_CARD] Error creating Fabric.js Image:', {
          videoId: video.id,
          title: video.title,
          error,
          videoSrc: videoEl.src,
        });
      }
    };

    // Wait for loadedmetadata before creating Fabric Image
    // Also listen for error events
    videoEl.addEventListener('error', () => {
      const error = videoEl.error;
      console.error('[VIDEO_CARD] Video error event fired:', {
        videoId: video.id,
        title: video.title,
        errorCode: error?.code,
        errorMessage: error?.message,
        src: videoEl.src,
        currentSrc: videoEl.currentSrc,
        readyState: videoEl.readyState,
        networkState: videoEl.networkState,
        videoUrl: video.url,
        errorCodes: {
          1: 'MEDIA_ERR_ABORTED',
          2: 'MEDIA_ERR_NETWORK',
          3: 'MEDIA_ERR_DECODE',
          4: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
        },
      });
      
      // Check if blob URL is still valid
      if (video.url && video.url.startsWith('blob:')) {
        fetch(video.url, { method: 'HEAD' })
          .then(() => {
            console.log('[VIDEO_CARD] Blob URL is still valid after error:', video.url);
          })
          .catch((fetchError) => {
            console.error('[VIDEO_CARD] Blob URL is invalid or revoked after error:', {
              videoId: video.id,
              videoUrl: video.url,
              fetchError,
            });
          });
      }
    }, { once: true });

    if (videoEl.readyState >= 1) {
      // Already has metadata
      console.log('[VIDEO_CARD] Video already has metadata, creating Fabric Image immediately');
      createFabricImage();
    } else {
      // Wait for metadata
      console.log('[VIDEO_CARD] Waiting for video metadata...');
      videoEl.addEventListener('loadedmetadata', () => {
        console.log('[VIDEO_CARD] Video metadata loaded, creating Fabric Image');
        // Double check src is still valid
        if (videoEl.src && videoEl.src.trim() !== '' && videoEl.src !== window.location.href) {
          createFabricImage();
        } else {
          console.error('[VIDEO_CARD] Video src invalid when metadata loaded:', {
            videoId: video.id,
            title: video.title,
            src: videoEl.src,
          });
        }
      }, { once: true });
      
      // Fallback timeout
      setTimeout(() => {
        if (videoEl.readyState >= 1 && videoEl.src && videoEl.src.trim() !== '' && videoEl.src !== window.location.href) {
          console.log('[VIDEO_CARD] Fallback: Video ready, creating Fabric Image');
          createFabricImage();
        } else {
          console.warn('[VIDEO_CARD] Fallback: Video metadata not loaded after timeout:', {
            videoId: video.id,
            title: video.title,
            readyState: videoEl.readyState,
            src: videoEl.src,
            hasValidSrc: videoEl.src && videoEl.src.trim() !== '' && videoEl.src !== window.location.href,
          });
          // Try anyway if src is valid
          if (videoEl.src && videoEl.src.trim() !== '' && videoEl.src !== window.location.href) {
            createFabricImage();
          }
        }
      }, 5000); // Increased timeout to 5 seconds
    }

    // Event handlers for video element
    videoEl.onloadstart = () => {
      console.log('[VIDEO_CARD] Video onLoadStart:', {
        videoId: video.id,
        title: video.title,
        readyState: videoEl.readyState,
        networkState: videoEl.networkState,
      });
    };

    videoEl.onloadedmetadata = () => {
      console.log('[VIDEO_CARD] Video onLoadedMetadata:', {
        videoId: video.id,
        title: video.title,
        videoWidth: videoEl.videoWidth,
        videoHeight: videoEl.videoHeight,
        duration: videoEl.duration,
        readyState: videoEl.readyState,
      });
      
      // Update video dimensions if they don't match the actual video dimensions
      if (videoEl.videoWidth && videoEl.videoHeight) {
        const aspectRatio = videoEl.videoWidth / videoEl.videoHeight;
        const baseWidth = 320;
        const calculatedHeight = baseWidth / aspectRatio;
        
        // Only update if dimensions are significantly different (more than 5px)
        if (Math.abs(video.width - baseWidth) > 5 || Math.abs(video.height - calculatedHeight) > 5) {
          console.log('[VIDEO_CARD] Updating video dimensions to match actual video:', {
            videoId: video.id,
            oldWidth: video.width,
            oldHeight: video.height,
            newWidth: baseWidth,
            newHeight: calculatedHeight,
            aspectRatio,
          });
          updateVideo(video.id, {
            width: baseWidth,
            height: calculatedHeight,
          });
        }
      }
    };

    videoEl.onloadeddata = () => {
      console.log('[VIDEO_CARD] Video onLoadedData:', {
        videoId: video.id,
        title: video.title,
        readyState: videoEl.readyState,
      });
    };

    videoEl.oncanplay = () => {
      console.log('[VIDEO_CARD] Video onCanPlay:', {
        videoId: video.id,
        title: video.title,
        isPlaying,
        paused: videoEl.paused,
        readyState: videoEl.readyState,
      });
      
      // Auto-play if needed
      if (isPlaying && videoEl.paused) {
        console.log('[VIDEO_CARD] Auto-playing video on canplay');
        videoEl.play().catch((error) => {
          console.error('[VIDEO_CARD] Error auto-playing video:', {
            videoId: video.id,
            title: video.title,
            error,
          });
        });
      }
    };

    // Note: onplay handler is now in createFabricImage function

    videoEl.onpause = () => {
      console.log('[VIDEO_CARD] Video onPause:', {
        videoId: video.id,
        title: video.title,
      });
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };

    videoEl.onended = () => {
      console.log('[VIDEO_CARD] Video onEnded:', {
        videoId: video.id,
        title: video.title,
      });
      updateVideo(video.id, { isPlaying: false });
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
    };

    videoEl.onerror = () => {
      const error = videoEl.error;
      console.error('[VIDEO_CARD] Video onError:', {
        videoId: video.id,
        title: video.title,
        errorCode: error?.code,
        errorMessage: error?.message,
        networkState: videoEl.networkState,
        readyState: videoEl.readyState,
        src: videoEl.src,
        currentSrc: videoEl.currentSrc,
        videoUrl: video.url,
        errorCodes: {
          1: 'MEDIA_ERR_ABORTED',
          2: 'MEDIA_ERR_NETWORK',
          3: 'MEDIA_ERR_DECODE',
          4: 'MEDIA_ERR_SRC_NOT_SUPPORTED',
        },
      });
      
      // Check if blob URL is still valid
      if (video.url && video.url.startsWith('blob:')) {
        fetch(video.url, { method: 'HEAD' })
          .then(() => {
            console.log('[VIDEO_CARD] Blob URL is still valid:', video.url);
          })
          .catch((fetchError) => {
            console.error('[VIDEO_CARD] Blob URL is invalid or revoked:', {
              videoId: video.id,
              videoUrl: video.url,
              fetchError,
            });
          });
      }
      
    };

    return () => {
      console.log('[VIDEO_CARD] Cleaning up video element:', {
        videoId: video.id,
        title: video.title,
      });
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      if (videoObjectRef.current && fabricCanvas) {
        fabricCanvas.remove(videoObjectRef.current);
      }
      if (videoEl) {
        videoEl.pause();
        videoEl.src = '';
        videoEl.load();
        // Remove from DOM
        if (videoEl.parentNode) {
          videoEl.parentNode.removeChild(videoEl);
        }
      }
      videoElementRef.current = null;
      videoObjectRef.current = null;
    };
  }, [video.id, video.url, video.title, video.x, video.y, isPlaying, fabricCanvas, updateVideo, setSelectedVideo]);

  // Handle play/pause
  useEffect(() => {
    if (!videoElementRef.current) return;

    if (isPlaying) {
      console.log('[VIDEO_CARD] Play effect - Attempting to play:', {
        videoId: video.id,
        title: video.title,
        readyState: videoElementRef.current.readyState,
        paused: videoElementRef.current.paused,
      });

      const playVideo = async () => {
        if (!videoElementRef.current) return;

        try {
          // Wait for video to be ready
          if (videoElementRef.current.readyState < 2) {
            console.log('[VIDEO_CARD] Video not ready, waiting for canplay');
            await new Promise<void>((resolve) => {
              if (!videoElementRef.current) {
                resolve();
                return;
              }
              const handler = () => {
                console.log('[VIDEO_CARD] Video canplay event fired');
                resolve();
              };
              videoElementRef.current.addEventListener('canplay', handler, { once: true });
              setTimeout(() => {
                console.log('[VIDEO_CARD] Video canplay timeout');
                resolve();
              }, 3000);
            });
          }

          if (videoElementRef.current && videoElementRef.current.paused) {
            console.log('[VIDEO_CARD] Calling play()');
            await videoElementRef.current.play();
            console.log('[VIDEO_CARD] Video playing successfully');
          }
        } catch (error) {
          console.error('[VIDEO_CARD] Error playing video:', error);
        }
      };

      const timeoutId = setTimeout(playVideo, 100);
      return () => clearTimeout(timeoutId);
    } else {
      // Pause video
      if (videoElementRef.current && !videoElementRef.current.paused) {
        console.log('[VIDEO_CARD] Pausing video:', {
          videoId: video.id,
          title: video.title,
        });
        videoElementRef.current.pause();
      }
    }
  }, [isPlaying, video.id, video.title]);

  // Update video object position when video position changes
  useEffect(() => {
    if (!videoObjectRef.current || !fabricCanvas) return;

    const newX = video.x;
    const newY = video.y + TITLE_HEIGHT;
    const currentZoom = fabricCanvas.getZoom();
    
    // Calculate inverse scale to keep video size constant regardless of canvas zoom
    const inverseScale = 1 / currentZoom;
    
    if (videoObjectRef.current.left !== newX || videoObjectRef.current.top !== newY || videoObjectRef.current.scaleX !== inverseScale) {
      videoObjectRef.current.set({
        left: newX,
        top: newY,
        scaleX: inverseScale,
        scaleY: inverseScale,
      });
      videoObjectRef.current.setCoords();
      fabricCanvas.renderAll();
    }
  }, [video.x, video.y, fabricCanvas]);

  // Update video scale when canvas zoom changes
  useEffect(() => {
    if (!videoObjectRef.current || !fabricCanvas) return;

    const currentZoom = fabricCanvas.getZoom();
    const inverseScale = 1 / currentZoom;

    if (videoObjectRef.current.scaleX !== inverseScale) {
      videoObjectRef.current.set({
        scaleX: inverseScale,
        scaleY: inverseScale,
      });
      videoObjectRef.current.setCoords();
      fabricCanvas.renderAll();
    }
  }, [scale, fabricCanvas]);


  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    updateVideo(video.id, { title: e.target.value });
  };

  const handleNoteChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateVideo(video.id, { note: e.target.value });
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this video?')) {
      deleteVideo(video.id);
    }
  };

  // Calculate position for HTML overlays
  const vpt = fabricCanvas?.viewportTransform || [1, 0, 0, 1, 0, 0];
  const zoom = vpt[0];
  const offsetX = vpt[4];
  const offsetY = vpt[5];

  const cardX = (video.x * zoom) + offsetX;
  const cardY = (video.y * zoom) + offsetY;

  return (
    <>
      {/* HTML Overlays for Title and Note */}
      <>
        <input
          type="text"
          value={video.title}
          onChange={handleTitleChange}
          placeholder="Video title"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: `${cardX + 5}px`,
            top: `${cardY + 5}px`,
            width: `${(VIDEO_WIDTH - 40) * zoom}px`,
            height: `${20 * zoom}px`,
            border: 'none',
            background: 'transparent',
            fontSize: `${14 * zoom}px`,
            fontWeight: '600',
            color: '#111827',
            outline: 'none',
            zIndex: 1001,
            pointerEvents: 'auto',
          }}
        />
        <textarea
          value={video.note}
          onChange={handleNoteChange}
          placeholder="Add a note..."
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: `${cardX + 5}px`,
            top: `${(cardY + TITLE_HEIGHT + VIDEO_HEIGHT + 5) * zoom}px`,
            width: `${(VIDEO_WIDTH - 10) * zoom}px`,
            height: `${(NOTE_HEIGHT - 10) * zoom}px`,
            border: 'none',
            background: 'transparent',
            fontSize: `${12 * zoom}px`,
            color: '#6b7280',
            outline: 'none',
            resize: 'none',
            zIndex: 1001,
            pointerEvents: 'auto',
          }}
        />
        {/* Delete Button */}
        <button
          onClick={handleDelete}
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            left: `${cardX + VIDEO_WIDTH - 30}px`,
            top: `${cardY + 5}px`,
            width: `${25 * zoom}px`,
            height: `${25 * zoom}px`,
            backgroundColor: '#ef4444',
            color: '#ffffff',
            border: 'none',
            borderRadius: `${4 * zoom}px`,
            cursor: 'pointer',
            fontSize: `${16 * zoom}px`,
            fontWeight: 'bold',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1002,
            pointerEvents: 'auto',
            boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)',
          }}
          title="Delete video"
        >
          ×
        </button>
      </>
    </>
  );
};
