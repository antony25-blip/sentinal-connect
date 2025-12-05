import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../index.css';

const SafetyMessageScreen = () => {
  const navigate = useNavigate();

  return (
    <div className="fade-in content-centered">
      <h2 className="tagline">Where safety meets every message</h2>
      <button className="get-started" onClick={() => navigate('/login')}>Login</button>
      <p className="signin-text">
        Not a member?{' '}
        <span className="signin-link" onClick={() => navigate('/register')}>
          Sign up
        </span>
      </p>
    </div>
  );
};

export default SafetyMessageScreen;
