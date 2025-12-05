import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api';

const Register = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    age: '',
    parentEmail: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    console.log('Register form submitted with:', formData);
    
    const ageNum = parseInt(formData.age, 10);
    if (isNaN(ageNum)) {
      setError('Please enter a valid age.');
      return;
    }
    if (ageNum < 18 && !formData.parentEmail.trim()) {
      setError('Parent email is required for users under 18.');
      return;
    }
    try {
      console.log('Making API call to /auth/register');
      const res = await API.post('/auth/register', {
        name: formData.name,
        email: formData.email,
        password: formData.password,
        age: ageNum,
        parentEmail: ageNum < 18 ? formData.parentEmail : undefined,
      });
      console.log('Registration successful:', res.data);
      // Axios throws an error for non-2xx status codes, so no need for res.ok check here
      const { token, id, name, email, age } = res.data;
      localStorage.setItem('token', token);
      localStorage.setItem('user_id', id);
      localStorage.setItem('user_name', name);
      localStorage.setItem('email', email);
      localStorage.setItem('user_age', age);

      setSuccess('Registration successful! Please add friends.');
      setTimeout(() => navigate('/add-friends'), 1200);
    } catch (err) {
      console.error('Registration error:', err);
      setError(err.response?.data?.error || err.message || 'Registration failed.');
    }
  };

  const ageNum = parseInt(formData.age, 10);

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100dvh', background: 'white', overflow: 'hidden' }}>
      {/* FULL FORM in one scrollable container */}
      <div
        className="smooth-fade-in"
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflowY: 'auto',
          zIndex: 3,
          background: 'white',
          borderBottomRightRadius: '70% 20%',
          padding: '2rem',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginTop: '3rem',
        }}
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.8rem', width: '100%', maxWidth: 400 }}>
          <div>
            <label style={{ fontSize: '2rem' }}>What’s your username?</label>
            <input type="text" name="name" placeholder="John Doe" value={formData.name} onChange={handleChange} style={inputStyle} />
          </div>

          <div>
            <label style={{ fontSize: '2rem' }}>What’s your email?</label>
            <input type="email" name="email" placeholder="john.doe@example.com" value={formData.email} onChange={handleChange} style={inputStyle} required />
          </div>

          <div>
            <label style={{ fontSize: '2rem' }}>Set up password</label>
            <input type="password" name="password" placeholder="Password" value={formData.password} onChange={handleChange} style={inputStyle} />
          </div>

          <div>
            <label style={{ fontSize: '2rem', color: '#060E53' }}>What’s your age?</label>
            <input type="number" name="age" placeholder="Age" value={formData.age} onChange={handleChange} style={inputStyle} />
          </div>

          {/* Show parent username only if age < 18 */}
          {ageNum < 18 && !isNaN(ageNum) && (
            <div>
              <label style={{ fontSize: '2rem', color: '#060E53' }}>Parent’s Email <span style={{color:'red'}}>*</span></label>
              <input type="email" name="parentEmail" placeholder="parent@example.com" value={formData.parentEmail} onChange={handleChange} style={inputStyle} required />
            </div>
          )}

          {error && <div style={{ color: 'red', fontSize: '1rem' }}>{error}</div>}
          {success && <div style={{ color: 'green', fontSize: '1rem' }}>{success}</div>}

          <button type="submit" style={buttonStyle}>SUBMIT</button>
        </form>
        {/* Back Button */}
        <button
          onClick={() => navigate('/?stage=2')}
          style={{
            marginTop: '1.5rem',
            color: '#060E53',
            fontWeight: 'bold',
            padding: '0.8rem 2.5rem',
            border: 'none',
            borderRadius: '15px',
            fontSize: '1.1rem',
            cursor: 'pointer',
            maxWidth: 400,
            width: '100%',
            backgroundColor: 'transparent',
          }}
        >
          Back
        </button>
      </div>
      {/* Decorative Blue Background Curve (zIndex < 3) */}
      <svg
        viewBox="0 0 1440 500"
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          width: '100%',
          height: '70vh',
          zIndex: 1,
          transform: 'scale(13)',
          transformOrigin: 'bottom center',
        }}
        preserveAspectRatio="none"
      >
        <path
          fill="#060E53"
          d="M0,64L60,96C120,128,240,192,360,197.3C480,203,600,149,720,138.7C840,128,960,160,1080,154.7C1200,149,1320,107,1380,85.3L1440,64L1440,320L1380,320C1320,320,1200,320,1080,320C960,320,840,320,720,320C600,320,480,320,360,320C240,320,120,320,60,320L0,320Z"
        />
      </svg>
    </div>
  );
};

// Styles
const inputStyle = {
  width: '100%',
  maxWidth: '400px',
  padding: '0.8rem 1rem',
  borderRadius: '10px',
  border: '2px solid #060E53',
  fontSize: '1rem',
  outline: 'none',
  boxSizing: 'border-box',
};

const buttonStyle = {
  marginTop: '1.5rem',
  backgroundColor: '#060E53',
  color: 'white',
  fontWeight: 'bold',
  padding: '0.9rem',
  border: 'none',
  borderRadius: '15px',
  fontSize: '1.1rem',
  cursor: 'pointer',
};

export default Register;
