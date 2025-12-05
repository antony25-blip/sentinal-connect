import axios from 'axios';

// Dynamic API base URL that works for both localhost and mobile access
const getBaseURL = () => {
  // If we're on localhost, use localhost
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:5000/api';
  }
  // Otherwise, use the same hostname as the frontend but with port 5000
  return `http://${window.location.hostname}:5000/api`;
};

const API = axios.create({
  baseURL: getBaseURL()
});

// Debug: Log the base URL being used
console.log('API Base URL:', getBaseURL());

// Attach token to each request automatically
API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }
  return req;
});

// Optional: handle response errors globally
API.interceptors.response.use(
  response => {
    console.log('API Response:', response);
    return response;
  },
  error => {
    console.error('API Error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      response: error.response?.data,
      status: error.response?.status
    });
    return Promise.reject(error);
  }
);

export default API;
