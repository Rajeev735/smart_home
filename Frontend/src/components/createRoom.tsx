// components/CreateRoom.tsx
import React, { useState } from "react";
import axios from "axios";

interface Props {
  onRoomCreated: () => void;
}

const CreateRoom: React.FC<Props> = ({ onRoomCreated }) => {
  const [roomName, setRoomName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;

    try {
      await axios.post("http://localhost:4000/api/room/create", {
        roomName,
      });
      setRoomName("");
      onRoomCreated(); // Notify parent to reload room list
    } catch (err) {
      console.error("Room creation failed:", err);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="mb-6 bg-white p-4 rounded shadow">
      <h2 className="text-lg font-semibold mb-2">Create New Room</h2>
      <input
        type="text"
        className="w-full border px-3 py-2 rounded mb-2"
        placeholder="Room name"
        value={roomName}
        onChange={(e) => setRoomName(e.target.value)}
      />
      <button
        type="submit"
        className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
      >
        Create Room
      </button>
    </form>
  );
};

export default CreateRoom;
