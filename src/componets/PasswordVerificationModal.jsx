import React, { useState } from 'react';
import styled from 'styled-components';

const ModalBackdrop = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0, 0, 0, 0.7);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
`;

const ModalContent = styled.div`
  background: ${props => props.darkMode ? '#1a1a1a' : '#fff'};
  padding: 30px;
  border-radius: 8px;
  box-shadow: 0 4px 8px rgba(0, 0, 0, 0.2);
  width: 90%;
  max-width: 400px;
  text-align: center;
  color: ${props => props.darkMode ? '#f0f0f0' : '#333'};
`;

const Title = styled.h2`
  margin-bottom: 20px;
  color: ${props => props.darkMode ? '#fff' : '#060E53'};
`;

const Input = styled.input`
  width: calc(100% - 20px);
  padding: 10px;
  margin-bottom: 20px;
  border: 1px solid ${props => props.darkMode ? '#fff' : '#ccc'};
  border-radius: 4px;
  background: ${props => props.darkMode ? '#3a3f4b' : '#f8f8f8'};
  color: ${props => props.darkMode ? '#f0f0f0' : '#333'};
  font-size: 1rem;

  &::placeholder {
    color: ${props => props.darkMode ? '#bbb' : '#888'};
  }
`;

const Button = styled.button`
  background-color: ${props => props.darkMode ? '#fff' : '#060E53'};
  color: ${props => props.darkMode ? '#282c34' : '#fff'};
  padding: 10px 20px;
  border: none;
  border-radius: 5px;
  cursor: pointer;
  font-size: 1rem;
  transition: background-color 0.3s ease;

  &:hover {
    background-color: ${props => props.darkMode ? '#eee' : '#040a3f'};
  }

  &:disabled {
    background-color: ${props => props.darkMode ? '#555' : '#ccc'};
    cursor: not-allowed;
  }
`;

const ErrorMessage = styled.p`
  color: #ff6b6b;
  margin-top: 10px;
`;

const PasswordVerificationModal = ({ isOpen, onClose, onVerify, darkMode }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!password) {
      setError('Password cannot be empty.');
      return;
    }
    setError('');
    try {
      const success = await onVerify(password);
      if (success) {
        setPassword('');
        onClose();
      } else {
        setError('Incorrect password.');
      }
    } catch (err) {
      setError('Verification failed. Please try again.');
      console.error('Password verification error:', err);
    }
  };

  if (!isOpen) return null;

  return (
    <ModalBackdrop onClick={onClose}>
      <ModalContent onClick={(e) => e.stopPropagation()} darkMode={darkMode}>
        <Title darkMode={darkMode}>Verify Your Account</Title>
        <p style={{ color: darkMode ? '#f0f0f0' : '#333' }}>Please enter your account password to proceed.</p>
        <Input
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleSubmit();
            }
          }}
          darkMode={darkMode}
        />
        {error && <ErrorMessage>{error}</ErrorMessage>}
        <Button onClick={handleSubmit} darkMode={darkMode}>Verify</Button>
      </ModalContent>
    </ModalBackdrop>
  );
};

export default PasswordVerificationModal;
