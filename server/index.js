const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");

const app = express();
app.use(cors());

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST"],
  },
});

let users = [];

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  socket.on("join", (username) => {
    users.push({
      id: socket.id,
      username,
    });

    io.emit("users", users);
  });

  socket.on("privateMessage", ({ receiverId, message, sender }) => {
    io.to(receiverId).emit("receivePrivateMessage", {
      message,
      sender,
      senderId: socket.id,
    });

    socket.emit("receivePrivateMessage", {
      message,
      sender,
      senderId: socket.id,
    });
  });

  socket.on("disconnect", () => {
    users = users.filter((u) => u.id !== socket.id);
    io.emit("users", users);
    console.log("User disconnected:", socket.id);
  });
});

server.listen(3001, () => {
  console.log("Server running on port 3001");
});