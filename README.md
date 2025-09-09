# Support System Backend

A comprehensive customer support system backend built with Node.js, Express, and MongoDB.

## Features

- **Real-time Chat**: WebSocket-based messaging with Socket.io
- **Ticket Management**: Full CRUD operations for support tickets
- **User Authentication**: JWT-based auth with role-based access control
- **Analytics Dashboard**: Comprehensive metrics and reporting
- **AI Integration**: Basic AI responses for customer queries
- **Email Notifications**: Transcript sending via nodemailer
- **Rate Limiting**: Protection against abuse
- **Data Validation**: Comprehensive input validation and sanitization

## Tech Stack

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose ODM
- **Authentication**: JWT with bcrypt
- **Real-time**: Socket.io
- **Email**: Nodemailer
- **Validation**: Mongoose built-in validation
- **Security**: Rate limiting, CORS, input sanitization

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Set up environment variables in `.env`:
   ```env
   MONGO_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASS=your_app_password
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   ```

4. Start the server:
   ```bash
   npm start
   ```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PATCH /api/auth/profile` - Update profile
- `PATCH /api/auth/change-password` - Change password
- `POST /api/auth/logout` - Logout

### Chat
- `POST /api/chat` - Send customer message
- `POST /api/chat/agent` - Send agent message
- `GET /api/chat/ticket/:ticketId` - Get chat history
- `PATCH /api/chat/messages/:messageId/read` - Mark message as read

### Tickets
- `GET /api/tickets` - Get all tickets (with filtering)
- `GET /api/tickets/:id` - Get single ticket
- `POST /api/tickets` - Create new ticket
- `PATCH /api/tickets/:id` - Update ticket
- `POST /api/tickets/:id/notes` - Add agent note
- `POST /api/tickets/:id/tags` - Add/remove tags
- `POST /api/tickets/:id/assign` - Assign to agent
- `POST /api/tickets/:id/reopen` - Reopen ticket
- `POST /api/tickets/:id/transcript` - Send email transcript
- `GET /api/tickets/stats/overview` - Get ticket statistics

### Analytics
- `POST /api/analytics/:id/csat` - Submit CSAT score
- `GET /api/analytics/dashboard` - Get dashboard analytics
- `GET /api/analytics/agents` - Get agent performance
- `GET /api/analytics/categories` - Get category analytics
- `GET /api/analytics/realtime` - Get real-time metrics

## Models

### User
- Email, password, name, role (customer/agent/admin)
- Profile information and preferences
- Authentication and authorization

### Ticket
- Customer ID, title, description
- Status, priority, category
- Assigned agent, tags, notes
- CSAT score and feedback
- Timestamps and metrics

### ChatMessage
- Ticket reference, sender information
- Message content and metadata
- Read status and attachments
- Message type and source tracking

## WebSocket Events

- `connection` - User connects
- `join-room` - Join ticket room
- `send-message` - Send message to room
- `new-message` - Receive new message
- `disconnect` - User disconnects

## Security Features

- JWT authentication with 7-day expiration
- Password hashing with bcrypt (12 rounds)
- Rate limiting (100 requests per 15 minutes)
- CORS protection
- Input validation and sanitization
- Role-based access control

## Development

Run in development mode with auto-restart:
```bash
npm run dev
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGO_URI` | MongoDB connection string | Required |
| `JWT_SECRET` | JWT signing secret | Required |
| `PORT` | Server port | 5000 |
| `NODE_ENV` | Environment | development |
| `FRONTEND_URL` | Frontend URL for CORS | http://localhost:3000 |
| `EMAIL_USER` | Gmail username | Optional |
| `EMAIL_PASS` | Gmail app password | Optional |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window | 900000 |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per window | 100 |

## Health Check

The server provides a health check endpoint:
```
GET /health
```

Returns server status and timestamp.