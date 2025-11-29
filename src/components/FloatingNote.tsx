import React, { useState, useRef, useEffect } from 'react';
import { Canvas, Rect, Text, Group, Shadow } from 'fabric';
import { useStore } from '../store';
import type { FloatingNote as FloatingNoteType } from '../types';

interface FloatingNoteProps {
  note: FloatingNoteType;
  scale: number;
  stagePos?: { x: number; y: number };
  fabricCanvas: Canvas | null;
}

export const FloatingNote: React.FC<FloatingNoteProps> = ({ note, fabricCanvas }) => {
  const { updateFloatingNote } = useStore();
  const [isEditing, setIsEditing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const noteGroupRef = useRef<Group | null>(null);

  // Create Fabric.js note object
  useEffect(() => {
    if (!fabricCanvas) return;

    // Create background rectangle
    const rect = new Rect({
      width: note.width,
      height: note.height,
      fill: note.color,
      stroke: '#d1d5db',
      strokeWidth: 1,
      rx: 4,
      ry: 4,
      shadow: new Shadow({
        color: 'rgba(0,0,0,0.1)',
        blur: 4,
        offsetX: 0,
        offsetY: 2,
      }),
    });

    // Create text object
    const text = new Text(note.text || 'Write a note...', {
      left: 10,
      top: 10,
      width: note.width - 20,
      fontSize: 14,
      fontFamily: 'Arial',
      fill: '#111827',
      textAlign: 'left',
      splitByGrapheme: true,
    });

    // Create group
    const group = new Group([rect, text], {
      left: note.x,
      top: note.y,
      selectable: true,
      evented: true,
      lockMovementX: false,
      lockMovementY: false,
    });

    // Handle movement
    group.on('modified', () => {
      const newX = group.left || 0;
      const newY = group.top || 0;
      updateFloatingNote(note.id, { x: newX, y: newY });
    });

    // Handle double click for editing
    group.on('mousedblclick', () => {
      setIsEditing(true);
      setTimeout(() => textareaRef.current?.focus(), 0);
    });

    noteGroupRef.current = group;
    fabricCanvas.add(group);

    return () => {
      if (noteGroupRef.current && fabricCanvas) {
        fabricCanvas.remove(noteGroupRef.current);
      }
    };
  }, [fabricCanvas, note.id, note.x, note.y, note.width, note.height, note.color, updateFloatingNote]);

  // Update note object when note changes
  useEffect(() => {
    if (!noteGroupRef.current) return;

    const group = noteGroupRef.current;
    const objects = group.getObjects();
    const rect = objects[0] as Rect;
    const text = objects[1] as Text;

    // Update position
    if (group.left !== note.x || group.top !== note.y) {
      group.set({
        left: note.x,
        top: note.y,
      });
    }

    // Update color
    if (rect && rect.fill !== note.color) {
      rect.set({ fill: note.color });
    }

    // Update text
    if (text && text.text !== note.text) {
      text.set({ text: note.text || 'Write a note...' });
    }

    // Update size
    if (rect && (rect.width !== note.width || rect.height !== note.height)) {
      rect.set({
        width: note.width,
        height: note.height,
      });
      if (text) {
        text.set({ width: note.width - 20 });
      }
    }

    if (fabricCanvas) {
      fabricCanvas.renderAll();
    }
  }, [note.x, note.y, note.width, note.height, note.color, note.text, fabricCanvas]);

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateFloatingNote(note.id, { text: e.target.value });
  };

  const handleBlur = () => {
    setIsEditing(false);
  };

  // Calculate position for HTML textarea overlay
  const vpt = fabricCanvas?.viewportTransform || [1, 0, 0, 1, 0, 0];
  const zoom = vpt[0];
  const offsetX = vpt[4];
  const offsetY = vpt[5];

  const noteX = (note.x * zoom) + offsetX;
  const noteY = (note.y * zoom) + offsetY;

  return (
    <>
      {/* HTML Textarea for editing */}
      <textarea
        ref={textareaRef}
        value={note.text}
        onChange={handleTextChange}
        onBlur={handleBlur}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        placeholder="Write a note..."
        style={{
          position: 'fixed',
          left: `${noteX + 10}px`,
          top: `${noteY + 10}px`,
          width: `${(note.width - 20) * zoom}px`,
          height: `${(note.height - 50) * zoom}px`,
          border: 'none',
          background: 'transparent',
          fontSize: `${14 * zoom}px`,
          color: '#111827',
          outline: isEditing ? '2px solid #3b82f6' : 'none',
          resize: 'none',
          zIndex: 1002,
          fontFamily: 'inherit',
          pointerEvents: isEditing ? 'auto' : 'none',
          opacity: isEditing ? 1 : 0,
        }}
      />
    </>
  );
};
