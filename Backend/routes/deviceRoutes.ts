import express from "express"
import { createDevice, getDevicesByRoom, toggleDevice, voiceControll } from "../controllers/room";

const deviceRouter = express.Router();

deviceRouter.post("/create",createDevice)
deviceRouter.post("/toggle",toggleDevice)
deviceRouter.get("/all-device/:roomId",getDevicesByRoom)
deviceRouter.post("/control",voiceControll)

export default deviceRouter;