# Frontend Environment Variables Setup

Create a `.env` file in the root directory with the following variables:

```env
# API Base URL (Backend API endpoint)
# Development: http://localhost:5000/api
# Production: https://<your-render-backend-url>/api
VITE_API_BASE_URL=http://localhost:5000/api

# Socket.io URL (Backend WebSocket endpoint)
# Development: http://localhost:5000
# Production: https://<your-render-backend-url>
VITE_SOCKET_URL=http://localhost:5000
```

## For Vercel Deployment

Set these environment variables in your Vercel dashboard:
- `VITE_API_BASE_URL`: `https://<your-render-backend-url>/api`
- `VITE_SOCKET_URL`: `https://<your-render-backend-url>`

**Important:** Never commit the `.env` file to version control. It contains sensitive information.

