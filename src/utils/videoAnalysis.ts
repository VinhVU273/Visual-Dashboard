// Extract multiple frames from video for analysis
export const extractVideoFrames = async (
  videoFile: File,
  frameCount: number = 5
): Promise<string[]> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const frames: string[] = [];
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (!ctx) {
      reject(new Error('Canvas context not available'));
      return;
    }

    video.preload = 'metadata';
    video.crossOrigin = 'anonymous';
    const blobUrl = URL.createObjectURL(videoFile);
    video.src = blobUrl;

    // Set timeout for loading
    timeoutId = setTimeout(() => {
      URL.revokeObjectURL(blobUrl);
      reject(new Error('Video loading timeout'));
    }, 30000); // 30 second timeout

    video.onloadedmetadata = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      const duration = video.duration;
      if (!isFinite(duration) || duration <= 0) {
        URL.revokeObjectURL(blobUrl);
        reject(new Error('Invalid video duration'));
        return;
      }

      const interval = duration / (frameCount + 1); // Get frames evenly distributed
      
      let loadedFrames = 0;
      let seekTimeout: ReturnType<typeof setTimeout> | null = null;
      
      const loadFrame = (time: number) => {
        if (seekTimeout) clearTimeout(seekTimeout);
        seekTimeout = setTimeout(() => {
          URL.revokeObjectURL(blobUrl);
          reject(new Error(`Timeout seeking to frame at ${time}s`));
        }, 5000); // 5 second timeout per frame
        
        video.currentTime = Math.max(0, Math.min(time, duration));
      };

      video.onseeked = () => {
        if (seekTimeout) {
          clearTimeout(seekTimeout);
          seekTimeout = null;
        }

        try {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frameData = canvas.toDataURL('image/jpeg', 0.8);
          frames.push(frameData);
          loadedFrames++;
          
          if (loadedFrames < frameCount) {
            loadFrame((loadedFrames + 1) * interval);
          } else {
            URL.revokeObjectURL(blobUrl);
            resolve(frames);
          }
        } catch (error) {
          URL.revokeObjectURL(blobUrl);
          reject(new Error(`Failed to extract frame: ${error}`));
        }
      };

      // Start loading first frame
      loadFrame(interval);
    };

    video.onerror = () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
        timeoutId = null;
      }
      URL.revokeObjectURL(blobUrl);
      const error = video.error;
      reject(new Error(`Video load error: ${error?.code} - ${error?.message || 'Unknown error'}`));
    };
  });
};

