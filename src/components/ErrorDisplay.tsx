import React from 'react';
import { useStore } from '../store';

export const ErrorDisplay: React.FC = () => {
  const errors = useStore((state) => state.errors || []);
  const clearErrors = useStore((state) => state.clearErrors);

  if (!errors || errors.length === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        top: '80px',
        right: '20px',
        zIndex: 10000,
        maxWidth: '400px',
        backgroundColor: '#fee2e2',
        border: '2px solid #ef4444',
        borderRadius: '8px',
        padding: '16px',
        boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0, color: '#dc2626', fontSize: '16px', fontWeight: 'bold' }}>
          ⚠️ Errors ({errors.length})
        </h3>
        <button
          onClick={() => clearErrors?.()}
          style={{
            backgroundColor: '#ef4444',
            color: 'white',
            border: 'none',
            borderRadius: '4px',
            padding: '4px 8px',
            cursor: 'pointer',
            fontSize: '12px',
          }}
        >
          Clear
        </button>
      </div>
      <div style={{ maxHeight: '300px', overflowY: 'auto' }}>
        {errors.map((error: any, index: number) => (
          <div
            key={index}
            style={{
              backgroundColor: 'white',
              padding: '12px',
              marginBottom: '8px',
              borderRadius: '4px',
              borderLeft: '4px solid #ef4444',
            }}
          >
            <div style={{ fontSize: '12px', color: '#666', marginBottom: '4px' }}>
              {error.timestamp ? new Date(error.timestamp).toLocaleTimeString() : 'Just now'}
            </div>
            <div style={{ fontSize: '14px', color: '#111', fontWeight: '600', marginBottom: '4px' }}>
              {error.message || 'Unknown error'}
            </div>
            {error.details && (
              <details style={{ marginTop: '8px' }}>
                <summary style={{ cursor: 'pointer', fontSize: '12px', color: '#666' }}>Details</summary>
                <pre
                  style={{
                    fontSize: '11px',
                    color: '#666',
                    whiteSpace: 'pre-wrap',
                    marginTop: '4px',
                    padding: '8px',
                    backgroundColor: '#f9fafb',
                    borderRadius: '4px',
                    overflow: 'auto',
                  }}
                >
                  {typeof error.details === 'string' ? error.details : JSON.stringify(error.details, null, 2)}
                </pre>
              </details>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

