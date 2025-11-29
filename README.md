# Interactive Video Dashboard

A web-based dashboard for visually arranging and playing multiple videos on an infinite canvas, perfect for creative brainstorming and presentations.

## Features

### 🎯 Core Features

- **Infinite Canvas**: Zoomable and pannable board with free video placement
- **Inline Video Playback**: Videos play directly on the board (no pop-ups or page switching)
- **Video Cards**: Each video has a thumbnail, title, and per-video notes
- **Floating Notes**: Add post-it style notes anywhere on the board
- **Presentation Mode**: Clean, readonly view optimized for client presentations
- **Drag & Drop Upload**: Upload multiple videos at once
- **Local Storage**: Auto-saves your board
- **AI Video Analysis**: Analyze videos with Google Gemini API to find common themes, objects, colors, and mood

### 🎨 UI Features

- Clean, minimal light theme
- Rounded corners and subtle shadows
- Smooth dragging and playback
- Supports MP4, MOV, and vertical 9:16 formats

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

The app will open at `http://localhost:3000`

### Build

```bash
npm run build
```

The production build will be in the `dist` folder.

## Usage

### Adding Videos

1. Click "📹 Upload Videos" button or drag and drop video files onto the canvas
2. Videos will appear as cards with thumbnails
3. Click a video to play it inline on the board

### Managing Videos

- **Drag**: Click and drag videos to reposition them
- **Edit Title**: Click on the title area to edit
- **Add Notes**: Type in the note area below each video
- **Delete**: Click the × button on a video card

### Adding Floating Notes

1. Click "📝 Add Note" button
2. Double-click a note to edit its text
3. Click the color squares to change note color
4. Drag notes to reposition them

### Presentation Mode

1. Click "🎬 Presentation Mode" to enter presentation view
2. UI buttons are hidden
3. Click videos to play/pause
4. Scroll to zoom, Ctrl+Click to pan
5. Click "Exit Presentation" to return to edit mode

### AI Video Analysis

1. Upload multiple videos to your board
2. Click "🔍 Analyze Videos" button
3. The AI will analyze all videos and find common themes, objects, colors, and mood
4. Results will appear in a panel at the bottom left

**Setup:**
- Get your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)
- Add it to `.env` file: `VITE_GEMINI_API_KEY=your_api_key_here`
- Or the app will prompt you to set it if not found

## Technical Stack

- **React 18** with TypeScript
- **Fabric.js** for canvas rendering
- **Zustand** for state management
- **Tailwind CSS** for styling
- **Vite** for build tooling
- **Google Gemini API** for AI video analysis

## Browser Support

Works best in modern browsers (Chrome, Firefox, Safari, Edge) with HTML5 video support.

## License

MIT

