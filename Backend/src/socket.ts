// socket.ts
import { Server } from "socket.io";
import http from "http";

let io: Server;

export const initSocket = (server: http.Server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // change this in production
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    console.log("🟢 New client connected:", socket.id);

    socket.on("disconnect", () => {
      console.log("🔴 Client disconnected:", socket.id);
    });

    // Example custom event
    socket.on("device-status-update", (data) => {
      console.log("Device status update received:", data);
      io.emit("device-status-broadcast", data);
    });
  });

  return io;
};

export { io };
