# Environment Variables Setup

Create a `.env` file in the `nodejs-backend/` directory with the following variables:

```env
# MongoDB Connection
MONGO_URI=mongodb://localhost:27017/messagingapp

# Server Port
PORT=5000

# JWT Secret (use a strong random string in production)
JWT_SECRET=your-secret-key-here
```

**Important:** Never commit the `.env` file to version control. It contains sensitive information.

