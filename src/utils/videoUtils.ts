export const generateThumbnail = (videoFile: File): Promise<string> => {
  console.log('[VIDEO_UTILS] generateThumbnail START:', {
    fileName: videoFile.name,
    fileSize: videoFile.size,
    fileType: videoFile.type,
  });
  
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    video.preload = 'metadata';
    
    const blobUrl = URL.createObjectURL(videoFile);
    console.log('[VIDEO_UTILS] generateThumbnail - Created blob URL:', blobUrl);
    video.src = blobUrl;

    video.onloadedmetadata = () => {
      console.log('[VIDEO_UTILS] generateThumbnail - Metadata loaded:', {
        videoWidth: video.videoWidth,
        videoHeight: video.videoHeight,
        duration: video.duration,
      });
      video.currentTime = 0.1; // Get frame at 0.1 seconds
    };

    video.oncanplay = () => {
      console.log('[VIDEO_UTILS] generateThumbnail - Can play, generating thumbnail');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const thumbnail = canvas.toDataURL('image/jpeg', 0.7);
      console.log('[VIDEO_UTILS] generateThumbnail - Thumbnail generated:', {
        thumbnailLength: thumbnail.length,
        canvasSize: `${canvas.width}x${canvas.height}`,
      });
      URL.revokeObjectURL(blobUrl);
      resolve(thumbnail);
    };

    video.onerror = () => {
      console.error('[VIDEO_UTILS] generateThumbnail - ERROR:', {
        error: video.error,
        errorCode: video.error?.code,
        errorMessage: video.error?.message,
      });
      URL.revokeObjectURL(blobUrl);
      reject(new Error('Failed to load video'));
    };
  });
};

export const createVideoUrl = (file: File): string => {
  const blobUrl = URL.createObjectURL(file);
  console.log('[VIDEO_UTILS] createVideoUrl:', {
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type,
    blobUrl,
    blobUrlType: typeof blobUrl,
    blobUrlLength: blobUrl.length,
  });
  
  // Verify blob URL is valid
  if (!blobUrl || blobUrl.trim() === '') {
    console.error('[VIDEO_UTILS] Failed to create blob URL:', {
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type,
    });
    throw new Error('Failed to create blob URL');
  }
  
  return blobUrl;
};

export const getVideoDimensions = (videoFile: File): Promise<{ width: number; height: number }> => {
  console.log('[VIDEO_UTILS] getVideoDimensions START:', {
    fileName: videoFile.name,
  });
  
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    
    const blobUrl = URL.createObjectURL(videoFile);
    console.log('[VIDEO_UTILS] getVideoDimensions - Created blob URL:', blobUrl);
    video.src = blobUrl;
    
    video.onloadedmetadata = () => {
      const dimensions = {
        width: video.videoWidth,
        height: video.videoHeight,
      };
      console.log('[VIDEO_UTILS] getVideoDimensions - SUCCESS:', dimensions);
      URL.revokeObjectURL(blobUrl);
      resolve(dimensions);
    };
    video.onerror = () => {
      console.error('[VIDEO_UTILS] getVideoDimensions - ERROR:', {
        error: video.error,
        errorCode: video.error?.code,
        errorMessage: video.error?.message,
      });
      URL.revokeObjectURL(blobUrl);
      reject(new Error('Failed to load video'));
    };
  });
};

