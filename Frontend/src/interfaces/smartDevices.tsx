import React, { useEffect, useState } from "react";
import axios from "axios";
import socket from "../components/socket";
import CreateRoom from "../components/createRoom";
import CreateDevice from "../components/createDevice";

interface Device {
  deviceId: string;
  deviceName: string;
  status: boolean;
  _id: string;
}

interface Room {
  _id: string;
  roomName: string;
  roomId: string;
}

function SmartDevices() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<string>("");
  const [devices, setDevices] = useState<Device[]>([]);

  useEffect(() => {
    axios
      .get("http://localhost:4000/api/room/all")
      .then((res) => setRooms(res.data.rooms))
      .catch((err) => console.error("Error fetching rooms:", err));
  }, []);

  useEffect(() => {
    if (selectedRoom) {
      console.log(selectedRoom)
       console.log(devices)
      axios
        .get(`http://localhost:4000/api/device/all-device/${selectedRoom}`)
        .then((res) => setDevices(res.data.devices))
        .catch((err) => console.error("Error fetching devices:", err));
    }

  }, [selectedRoom,]);

  useEffect(() => {
   
    const handleDeviceUpdate = (data: { deviceId: string; newStatus: boolean }) => {
  setDevices((prev) =>
    prev.map((d) =>
      d.deviceId === data.deviceId ? { ...d, status: data.newStatus } : d
    )
  );
};


    socket.on("device-updated", handleDeviceUpdate);

    return () => {
      socket.off("device-updated", handleDeviceUpdate);
    };
    
  }, []);

const toggleDevice = async (device: Device) => {
  try {
    const res = await axios.post("http://localhost:4000/api/device/toggle", {
      deviceId: device.deviceId,
      roomId: selectedRoom,
    });

    const updatedStatus = res.data.room.devices.find((d: Device) => d.deviceId === device.deviceId)?.status;

    console.log("Updated status:", updatedStatus);

   
    setDevices((prevDevices) =>
      prevDevices.map((d) =>
        d.deviceId === device.deviceId ? { ...d, status: updatedStatus ?? d.status } : d
      )
    );

    // Then emit the socket event to update others (optional for this client)
    // socket.emit("toggle-device", {
    //   deviceId: device.deviceId,
    //   newStatus: updatedStatus,
    // });
  } catch (error) {
    console.error("Toggle failed:", error);
  }
};




  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6 text-center">Smart Home Devices</h1>

      {/* Create Room Form */}
      <CreateRoom
        onRoomCreated={() => {
          axios
            .get("http://localhost:4000/api/room/all")
            .then((res) => setRooms(res.data.rooms))
            .catch((err) => console.error("Error fetching rooms:", err));
        }}
      />

      <div className="mb-6">
        <label className="block text-lg font-medium mb-2">Select Room:</label>
        <select
          className="w-full border border-gray-300 rounded px-3 py-2"
          value={selectedRoom}
          onChange={(e) => setSelectedRoom(e.target.value)}
        >
          <option value="">-- Select a room --</option>
          {rooms.map((room) => (
            <option key={room._id} value={room.roomId}>
              {room.roomName}
            </option>
          ))}
        </select>
      </div>

      {selectedRoom && (
        <>
          {/* Create Device Form */}
          <CreateDevice
            roomId={selectedRoom}
            onDeviceCreated={() => {
              axios
                .get(`http://localhost:4000/api/device/all-device/${selectedRoom}`)
                .then((res) => setDevices(res.data.devices))
                .catch((err) => console.error("Error fetching devices:", err));
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {devices.map((device) => (
              <div
                key={device._id}
                className="p-4 bg-white border border-gray-200 rounded-xl shadow flex flex-col items-center"
              >
                <h2 className="text-lg font-semibold mb-3">{device.deviceName}</h2>
                <button
                  onClick={() => toggleDevice(device)}
                  className={`px-5 py-2 rounded text-white font-medium transition ${
                    device.status ? "bg-green-500 hover:bg-green-600" : "bg-gray-500 hover:bg-gray-600"
                  }`}
                >
             
                  {device.status ? "Turn Off" : "Turn On"}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default SmartDevices;