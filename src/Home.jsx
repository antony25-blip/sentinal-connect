import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import SafetyMessageScreen from './componets/SafetyMessageScreen';
import bluelogo from './image/bluelogo.png';
import logo from './image/logo.png';
import './index.css';

function Home() {
  const location = useLocation();
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const stageParam = parseInt(params.get('stage'), 10);
    if (stageParam === 2) {
      setStage(2);
    }
  }, [location.search]);

  const handleClick = () => {
    if (stage === 0) {
      setStage(1);
      setTimeout(() => setStage(2), 2500);
    }
  };

  return (
    <div className="app-container" onClick={handleClick}>
      <img
        src={bluelogo}
        alt="Blue Background Logo"
        className={`bg-bluelogo ${stage === 0 ? 'initial-bluelogo' : ''} ${stage > 0 ? 'scale-bg' : ''}`}
      />

      <div className={`logo-wrapper ${stage >= 1 ? 'move-up' : ''}`}>
        <img
          src={logo}
          alt="Logo"
          className="centered-logo"
          style={stage === 2 ? { transform: 'scale(1)' } : {}}
        />
      </div>

      {stage === 1 && (
        <h1 className="welcome-text fade-in absolute-center" style={{ textAlign: 'center', animationDelay: '0.8s' }}>
          Welcome
        </h1>
      )}

      {stage === 2 && (
        <div className="content-below-logo fade-in">
          <SafetyMessageScreen />
        </div>
      )}
    </div>
  );
}

export default Home;
