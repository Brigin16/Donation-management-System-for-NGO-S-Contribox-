# Contribox - NGO Donation Management System

Contribox is a comprehensive donation management system designed for NGOs to efficiently manage their operations, from donor registration to donation tracking, event organization, and reporting.

## Features

- Multi-role user system (Admin, Donor, Staff, Volunteer)
- Campaign management
- Event management
- Donor management
- Volunteer management
- Inventory tracking
- Real-time statistics and reporting

## Prerequisites

- Node.js (v14 or higher)
- MySQL (v8 or higher)
- npm or yarn package manager

## Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd contribox
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Set up the database:
- Create a MySQL database named 'don'
- Import the schema from `backend/schema.sql`

4. Configure environment variables:
Create a `.env` file in the backend directory with the following:
```
PORT=3000
DB_HOST=127.0.0.1
DB_USER=root
DB_PASSWORD=Jnanav7581
DB_NAME=don
JWT_SECRET=your-secret-key
```

5. Start the backend server:
```bash
npm run dev
```

The server will start on http://localhost:3000

## API Endpoints

### Authentication
- POST /api/auth/register - Register a new user
- POST /api/auth/login - Login user
- GET /api/auth/me - Get current user

### Users
- GET /api/users - Get all users (admin only)
- GET /api/users/:id - Get user by ID
- PUT /api/users/:id - Update user
- DELETE /api/users/:id - Delete user (admin only)

### Campaigns
- GET /api/campaigns - Get all campaigns
- POST /api/campaigns - Create new campaign
- GET /api/campaigns/:id - Get campaign by ID
- PUT /api/campaigns/:id - Update campaign
- DELETE /api/campaigns/:id - Delete campaign

### Events
- GET /api/events - Get all events
- POST /api/events - Create new event
- GET /api/events/:id - Get event by ID
- PUT /api/events/:id - Update event
- DELETE /api/events/:id - Delete event

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details. 