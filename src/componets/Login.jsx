import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../image/logo.png';
import '../index.css';
import API from '../api';

const Login = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    console.log('Login form submitted with:', formData);

    // Form validation
    if (!formData.email.trim() || !formData.password.trim()) {
      setError('Email and password are required.');
      return;
    }

    try {
      console.log('Making API call to /auth/login');
      const res = await API.post('/auth/login', {
        email: formData.email,
        password: formData.password,
      });
      console.log('Login successful:', res.data);
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user_id', res.data.user.id);
      localStorage.setItem('name', res.data.user.name);
      localStorage.setItem('email', res.data.user.email);
      navigate('/messages');
    } catch (err) {
      console.error('Login error:', err);
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else if (err.message) {
        setError(`Network error: ${err.message}`);
      } else {
        setError('An unknown error occurred.');
      }
    }
  };

  return (
    <div
      className="page-fade-in"
      style={{
        height: '100vh',
        backgroundColor: '#060E53',
        color: 'white',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '1rem',
        position: 'relative',
      }}
    >
      {/*  Back Button */}
      <button
        onClick={() => navigate('/?stage=2')}
        style={{
          position: 'absolute',
          top: '1rem',
          left: '1rem',
          background: 'transparent',
          border: 'none',
          color: 'white',
          fontSize: '1.8rem',
          cursor: 'pointer',
        }}
      >
        ←
      </button>

      <form
        onSubmit={handleSubmit}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
          width: '100%',
          maxWidth: '300px',
          alignItems: 'center',
        }}
      >
        <img
          src={logo}
          alt="App Logo"
          style={{ width: '320px', marginBottom: '-10rem', marginTop: '-10rem' }}
          className="fade-in-login-item fade-in-delay-0"
        />

        <div className="fade-in-login-item fade-in-delay-1" style={{ width: '100%' }}>
          <label style={{ fontSize: '1.5rem' }}>Email</label>
          <input
            type="email"
            name="email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            style={inputStyle}
          />
        </div>

        <div className="fade-in-login-item fade-in-delay-2" style={{ width: '100%' }}>
          <label style={{ fontSize: '1.5rem' }}>Password</label>
          <input
            type="password"
            name="password"
            placeholder="Password"
            value={formData.password}
            onChange={handleChange}
            style={inputStyle}
          />
        </div>

        {error && <div style={{ color: 'red', fontSize: '1rem' }}>{error}</div>}

        <div className="fade-in-login-item fade-in-delay-3" style={{ width: '100%' }}>
          <center>
            <button type="submit" style={buttonStyle}>Login</button>
          </center>
        </div>
      </form>
    </div>
  );
};

const inputStyle = {
  width: '100%',
  padding: '0.6rem 1rem',
  borderRadius: '6px',
  border: 'none',
  fontSize: '0.95rem',
  outline: 'none',
  color: '#060E53',
};

const buttonStyle = {
  backgroundColor: 'white',
  color: '#060E53',
  padding: '0.7rem 1rem',
  fontWeight: 'bold',
  fontSize: '1rem',
  border: 'none',
  borderRadius: '10px',
  cursor: 'pointer',
};

export default Login;
