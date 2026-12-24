# Slotify

A real-time appointment booking calendar. Users who join the same room see its appointments, can add and delete them, and get updates instantly.

**Frontend demo (static files only):** http://slotify-v1.s3-website.eu-north-1.amazonaws.com/

## Features
- Rooms: each room has its own appointments
- Add and delete appointments
- Real-time updates with Socket.IO

## Technologies
- Backend: Node.js, Express, Socket.IO, Prisma, SQLite
- Frontend: React, Vite, react-big-calendar

## Run locally
Server:
```bash
npm install
npx prisma db push
node index.js
```
Client (second terminal):
```bash
cd client
npm install
npm run dev
```

## Socket.IO events
- `join_room`
- `add_appointment`
- `delete_appointment`

## Project structure
```text
client/     React frontend
prisma/     database schema
index.js    server
```

## Future improvements
- Authentication and user roles
- Input validation and error handling
- Prevent overlapping appointments

## Author
Maxcer222
