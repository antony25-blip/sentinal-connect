import { socket } from '../socket';

// Create a Socket.io connection using the centralized socket instance
export const createSocketConnection = () => {
  return socket;
};
