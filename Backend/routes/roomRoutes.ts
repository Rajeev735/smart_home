import express from "express"
import { createRoom, getAllRooms } from "../controllers/room";

const roomRouter = express.Router();

roomRouter.post("/create",createRoom)
roomRouter.get("/all",getAllRooms)

export default roomRouter;