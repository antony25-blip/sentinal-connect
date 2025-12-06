import React from 'react';
import { FaCompactDisc } from 'react-icons/fa';

const DemoTag = () => {
  return (
    <div
      style={{
        position: 'fixed',
        top: '20px',
        left: '-35px',
        backgroundColor: '#32cd32', // Lime green
        color: '#000',
        padding: '8px 50px',
        transform: 'rotate(-45deg)',
        transformOrigin: 'center',
        zIndex: 9999,
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        fontWeight: 'bold',
        fontSize: '14px',
        letterSpacing: '1px',
        pointerEvents: 'none',
        userSelect: 'none',
      }}
    >
      <FaCompactDisc style={{ fontSize: '16px' }} />
      <span>DEMO</span>
    </div>
  );
};

export default DemoTag;

