// components/CreateDevice.tsx
import React, { useState } from "react";
import axios from "axios";

interface Props {
  roomId: string;
  onDeviceCreated: () => void;
}

const CreateDevice: React.FC<Props> = ({ roomId, onDeviceCreated }) => {
  const [deviceName, setDeviceName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deviceName.trim()) return;

    try {
      await axios.post("http://localhost:4000/api/device/create", {
        deviceName,
        roomId,
      });
      setDeviceName("");
      onDeviceCreated(); 
    } catch (err) {
      console.error("Device creation failed:", err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mb-6 bg-white p-4 rounded shadow">
      <h2 className="text-lg font-semibold mb-2">Add Device to Room</h2>
      <input
        type="text"
        className="w-full border px-3 py-2 rounded mb-2"
        placeholder="Device name"
        value={deviceName}
        onChange={(e) => setDeviceName(e.target.value)}
      />
      <button
        type="submit"
        className="bg-indigo-500 text-white px-4 py-2 rounded hover:bg-indigo-600"
      >
        Add Device
      </button>
    </form>
  );
};

export default CreateDevice;
