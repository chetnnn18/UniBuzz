# UniBuzz

UniBuzz is a campus community platform focused on placement preparation, student discussions, communities, chat, and a small marketplace.
It provides a responsive React frontend for the student-facing experience and an Express/MongoDB backend API for authentication, content, search, and real-time messaging.

## Features

- Responsive React UI with login, signup, dashboard layout, sidebar navigation, and mobile navigation.
- Placement-focused home feed with company filters, feed tabs, post composer, saved posts, and add-post flow.
- Community pages for browsing, creating, and managing campus communities.
- Latest happenings and marketplace screens for campus updates and student item listings.
- JWT-based backend authentication with profile, preferences, and password update endpoints.
- REST API for posts, comments, communities, marketplace products, happenings, search, and user profiles.
- Authenticated Socket.io backend for real-time group chat and direct messages.

## Tech Stack

**Frontend**
- React 19
- Vite
- React Router DOM
- Tailwind CSS

**Backend**
- Node.js
- Express 5
- Mongoose
- Socket.io

**Database**
- MongoDB

**Other tools/libraries**
- JWT and bcryptjs for authentication
- dotenv for environment configuration
- CORS, cookie-parser, and morgan
- Nodemon for backend development
- Lucide React and Framer Motion for frontend UI
- oxlint for frontend linting

## Project Structure

```text
UniBuzz/
|-- unibuzz-frontend/      # React + Vite frontend application
|   |-- public/            # Static assets
|   |-- src/
|   |   |-- components/    # Reusable UI and layout components
|   |   |-- data/          # Local mock data used by the frontend
|   |   |-- pages/         # Route-level pages
|   |   |-- App.jsx        # Frontend routing
|   |   `-- main.jsx       # React entry point
|   |-- package.json
|   `-- vite.config.js
|-- unibuzz-backend/       # Express + MongoDB backend API
|   |-- src/
|   |   |-- config/        # MongoDB connection
|   |   |-- controllers/   # Request handlers
|   |   |-- middleware/    # Auth and error middleware
|   |   |-- models/        # Mongoose models
|   |   |-- routes/        # API routes
|   |   |-- seed/          # Demo data seeding script
|   |   |-- sockets/       # Socket.io chat setup
|   |   |-- app.js         # Express app configuration
|   |   `-- server.js      # Backend entry point
|   |-- .env.example
|   `-- package.json
`-- README.md
```

## Why This Architecture

The project is split into a frontend and backend so the user interface and server-side logic can evolve independently.
The frontend handles routing, layout, and the campus community experience, while the backend manages data, authentication, REST APIs, and real-time chat events.
The backend is configured to accept requests from the frontend origin through `CLIENT_URL`.
The current frontend uses local mock data, and the backend exposes API routes that can be connected to replace that mock data.

## How to Run

1. Clone the repository:

```bash
git clone <repository-url>
cd UniBuzz
```

2. Install frontend dependencies:

```bash
cd unibuzz-frontend
npm install
```

3. Install backend dependencies:

```bash
cd ../unibuzz-backend
npm install
```

4. Configure backend environment variables:

```bash
cp .env.example .env
```

Update `.env` with your MongoDB connection string, JWT secret, and frontend URL.

5. Start the backend:

```bash
npm run dev
```

The backend runs on `http://localhost:5000` by default.

6. Start the frontend in a separate terminal:

```bash
cd unibuzz-frontend
npm run dev
```

The frontend runs on the local Vite URL, usually `http://localhost:5173`.

Optional: seed demo backend data from `unibuzz-backend`:

```bash
npm run seed
```

## Environment Variables

Backend environment variables are defined in `unibuzz-backend/.env.example`:

```env
NODE_ENV=
PORT=
MONGO_URI=
JWT_SECRET=
JWT_EXPIRES_IN=
CLIENT_URL=
```

## Author

Chetan Kumar
