# How to Run the Messaging Platform

## Prerequisites
1. **MongoDB** - Make sure MongoDB is installed and running on `localhost:27017`
2. **Node.js** - Make sure Node.js is installed

## Setup Steps

### 1. Install Frontend Dependencies
```bash
npm install
```

### 2. Install Backend Dependencies
```bash
cd nodejs-backend
npm install
cd ..
```

## Running the Application

### Option 1: Run Both Separately (Recommended)

**Terminal 1 - Start Backend Server:**
```bash
cd nodejs-backend
npm start
# or for development with auto-reload:
npm run dev
```

The backend will run on **http://localhost:5000**

**Terminal 2 - Start Frontend:**
```bash
npm run dev
```

The frontend will run on **http://localhost:5173**

### Option 2: Use the Start Script (Backend Only)
```bash
cd nodejs-backend
bash start-server.sh
```

## Important Notes

1. **MongoDB Connection**: The backend expects MongoDB at `mongodb://localhost:27017/messagingapp`
   - If your MongoDB is different, create a `.env` file in `nodejs-backend/` with:
     ```
     MONGO_URI=your_mongodb_connection_string
     PORT=5000
     JWT_SECRET=your-secret-key
     ```

2. **Proxy Configuration**: The frontend proxies API requests to the backend. If your IP address changes, update `vite.config.js`:
   ```javascript
   proxy: {
     '/api': 'http://YOUR_IP:5000',  // Update this IP
   },
   ```

3. **Ports**:
   - Frontend: `5173` (Vite default)
   - Backend: `5000` (or set via PORT env variable)

## Access the Application

Once both servers are running:
- Open your browser to: **http://localhost:5173**
- The frontend will automatically connect to the backend API

## Troubleshooting

- **Port 5000 already in use**: Use the `start-server.sh` script or kill the process manually
- **MongoDB connection error**: Make sure MongoDB is running: `mongod` or `brew services start mongodb-community` (macOS)
- **CORS errors**: Check that the backend is running and the proxy in `vite.config.js` matches your network IP

