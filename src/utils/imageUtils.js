// Utility function to get the correct backend URL for images
export const getImageUrl = (imagePath) => {
  if (!imagePath) return null;
  
  // If we're on localhost, use localhost
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return `http://localhost:5000${imagePath}`;
  }
  // Otherwise, use the same hostname as the frontend but with port 5000
  return `http://${window.location.hostname}:5000${imagePath}`;
};
