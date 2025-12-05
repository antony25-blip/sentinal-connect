# Sentimal Connect - Messaging Platform

A secure messaging application built with React (Vite) frontend and Node.js/Express backend.

## Features

- 🔐 Secure user authentication
- 💬 Real-time messaging with Socket.io
- 👥 Friend management system
- 🔒 End-to-end message encryption
- 📱 Responsive design with dark mode support
- 🔔 Notification system

## Tech Stack

- **Frontend:** React, Vite, Socket.io-client
- **Backend:** Node.js, Express, MongoDB, Socket.io
- **Database:** MongoDB

## Setup Instructions

See [RUN_INSTRUCTIONS.md](./RUN_INSTRUCTIONS.md) for detailed setup and running instructions.

### Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   cd nodejs-backend && npm install && cd ..
   ```

2. **Configure environment variables:**
   - Create `nodejs-backend/.env` file (see `nodejs-backend/ENV_SETUP.md`)

3. **Start MongoDB:**
   ```bash
   brew services start mongodb-community  # macOS
   # or start MongoDB service on your system
   ```

4. **Run the application:**
   - Backend: `cd nodejs-backend && npm start`
   - Frontend: `npm run dev`

## Environment Variables

Create a `.env` file in `nodejs-backend/` directory:
```env
MONGO_URI=mongodb://localhost:27017/messagingapp
PORT=5000
JWT_SECRET=your-secret-key-here
```

## Project Structure

```
├── src/                    # Frontend React application
├── nodejs-backend/         # Backend Express server
│   ├── controllers/        # Route controllers
│   ├── models/             # MongoDB models
│   ├── routes/             # API routes
│   ├── middleware/         # Custom middleware
│   └── utils/              # Utility functions
└── public/                 # Static files
```

## License

This project is for educational purposes.
