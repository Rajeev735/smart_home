import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import connectDB from "../config/mongodb";
import roomRouter from "../routes/roomRoutes";
import deviceRouter from "../routes/deviceRoutes";
import http from "http";
import { initSocket } from "./socket";



connectDB

const app = express();
const port = process.env.PORT || 5000;

app.use(express.json());
app.use(cors());


app.use("/api/room", roomRouter);
app.use("/api/device", deviceRouter);
app.get("/", (_req, res) => {
  res.send("Smart Home API is working!");
});




const server = http.createServer(app);

// initialize socket
initSocket(server);



server.listen(port, () => {
  console.log(`Server with API & Socket.IO running on http://localhost:${port}`);
});
