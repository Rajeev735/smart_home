import { v4 as uuidv4 } from "uuid";
import Room from "../models/roomModel";
import mongoose from "mongoose";
import { io } from "../src/socket";

import { Request, Response } from "express";

interface Device {
  deviceName: string;
  deviceId: string;
  status?:Boolean
}

interface RoomDoc extends mongoose.Document {
  roomName: string;
  roomId: string;

  devices: Device[];
}

export const createRoom = async (req: Request, res: Response) => {
  const { roomName } = req.body;

  if (!roomName) {
    return res.status(400).json("Rooom name and user ID is required");
  }

  const room = new Room({
    roomName: roomName,
    roomId: uuidv4()
 
  });

  await room.save();

  return res
    .status(200)
    .json({ success: true, message: "Room Created Successfully" });
};

export const createDevice = async (req: Request, res: Response) => {
  const {  roomId, deviceName } = req.body;

  if ( !roomId || !deviceName ) {
    return res
      .status(400)
      .json({ success: false, message: "All fields are required." });
  }

  try {
    const room = await Room.findOne({  roomId });

    if (!room) {
      return res
        .status(404)
        .json({ success: false, message: "Room does not exist." });
    }

    const plainRoom = room.toObject();

    const isDuplicate = plainRoom.devices.find(
      (device) => device.deviceName === deviceName
    );

    if (isDuplicate) {
      return res.status(409).json({
        success: false,
        message: "Device with the same name already exists in the room.",
      });
    }

    const newDevice = {
      deviceName,
      deviceId: uuidv4(),
    };

    room.devices.push(newDevice as any);
    await room.save();

    return res.status(201).json({
      success: true,
      message: "Device created successfully.",
      device: newDevice,
    });
  } catch (error) {
    console.error("Create Device Error:", error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong while creating the device.",
    });
  }
};


export const toggleDevice = async (req: Request, res: Response) => {
  const { roomId, deviceId } = req.body;

  if (!roomId || !deviceId) {
    return res.status(400).json({ success: false, message: "roomId and deviceId are required" });
  }

  const room = await Room.findOne({ roomId });
  if (!room) {
    return res.status(404).json({ success: false, message: "Room not found" });
  }

  const device = room.devices.find((d) => d.deviceId === deviceId);
  if (!device) {
    return res.status(404).json({ success: false, message: "Device not found in this room" });
  }

  device.status = !device.status;
  await room.save();

  // ✅ Emit the update
  io.emit("device-updated", {
    deviceId: device.deviceId,
    newStatus: device.status,
  });

  return res.json({ success: true, message: "Device status toggled", room });
};



export const getAllRooms = async (req:Request, res:Response) => {
  try {
    const rooms = await Room.find();
    res.json({ success: true, rooms });
  } catch (error) {
    console.error("Failed to fetch rooms:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};


export const getDevicesByRoom = async (req:Request, res:Response) => {
  const { roomId } = req.params;

  try {
    const room = await Room.findOne({ roomId });
    if (!room) {
      return res.status(404).json({ success: false, message: "Room not found" });
    }

    res.json({ success: true, devices: room.devices });
  } catch (error) {
    console.error("Error getting devices by room:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};



export const voiceControll = async (req: Request, res: Response) => {
  try {
    const { room, device, action } = req.body;

    if (!room || !device || !action) {
      return res.status(400).json({ error: "Missing fields in request" });
    }

    const targetRoom = await Room.findOne({ roomName: new RegExp(`^${room}$`, "i") });

    if (!targetRoom) {
      return res.status(404).json({ error: `Room "${room}" not found` });
    }

    const targetDevice = targetRoom.devices.find(
      (d) => d.deviceName.toLowerCase() === device.toLowerCase()
    );

    if (!targetDevice) {
      return res.status(404).json({ error: `Device "${device}" not found in room "${room}"` });
    }

    // Update status
    const newStatus = action.toLowerCase() === "turn on";
    targetDevice.status = newStatus;

    await targetRoom.save();

    // ✅ Emit device update event to all connected clients
    io.emit("device-updated", {
      deviceId: targetDevice.deviceId,
      status: newStatus,
      roomId: targetRoom.roomId,
    });

    console.log("📡 Emitted device update:", {
      deviceId: targetDevice.deviceId,
      status: newStatus,
    });

    res.json({
      message: `${device} in ${room} has been ${newStatus ? "turned ON" : "turned OFF"}`,
      status: newStatus,
    });

  } catch (err) {
    console.error("API error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};
