# Environment Variables Setup

Create a `.env` file in the `nodejs-backend/` directory with the following variables:

```env
# MongoDB Connection
MONGO_URI=mongodb://localhost:27017/messagingapp

# Server Port (Render will set this automatically)
PORT=5000

# JWT Secret (use a strong random string in production)
JWT_SECRET=change-me
```

**Important:** Never commit the `.env` file to version control. It contains sensitive information.

## For Render Deployment

Set these environment variables in your Render dashboard:
- `MONGO_URI`: Your MongoDB connection string (e.g., MongoDB Atlas)
- `JWT_SECRET`: A strong random string for JWT token signing
- `PORT`: Automatically set by Render (no need to set manually)

