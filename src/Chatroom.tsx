import React, { useState, useEffect, type ChangeEvent } from "react";
import { io, Socket } from "socket.io-client";

interface ChatMessage {
  username: string;
  message: string;
}

interface RoomUser {
  id: string;
  username: string;
}

const socket: Socket = io("https://cis1962sp26-socketchat-server.onrender.com");

const ChatRoom: React.FC = () => {
  const [username, setUsername] = useState<string>("");
  const [room, setRoom] = useState<string>("");
  const [message, setMessage] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<RoomUser[]>([]);
  const [joined, setJoined] = useState<boolean>(false);

  // Listen for server events
  useEffect(() => {
    socket.on("chat_message", (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    });

    socket.on("user_joined", (msg: string) => {
      setMessages((prev) => [...prev, { username: "System", message: msg }]);
    });

    socket.on("user_left", (msg: string) => {
      setMessages((prev) => [...prev, { username: "System", message: msg }]);
    });

    socket.on("room_users", (roomUsers: RoomUser[]) => {
      setUsers(roomUsers);
    });

    return () => {
      socket.off("chat_message");
      socket.off("user_joined");
      socket.off("user_left");
      socket.off("room_users");
    };
  }, []);

  const handleJoin = () => {
    if (!username || !room) return;
    socket.emit("join_room", { username, room });
    setJoined(true);
  };

  const handleSend = () => {
    if (!message) return;
    socket.emit("chat_message", { username, room, message });
    setMessage("");
  };

  if (!joined) {
    return (
      <div style={{ maxWidth: "300px", margin: "auto" }}>
        <h3>Join Chat Room</h3>
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setUsername(e.target.value)}
        />
        <input
          type="text"
          placeholder="Room"
          value={room}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setRoom(e.target.value)}
        />
        <button onClick={handleJoin}>Join</button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: "500px", margin: "auto" }}>
      <h3>Room: {room}</h3>
      <div>
        <strong>Users:</strong> {users.map((u) => u.username).join(", ")}
      </div>
      <div
        style={{
          border: "1px solid #ccc",
          height: "300px",
          overflowY: "scroll",
          padding: "10px",
          marginTop: "10px",
        }}
      >
        {messages.map((m, i) => (
          <div key={i}>
            <strong>{m.username}:</strong> {m.message}
          </div>
        ))}
      </div>
      <input
        type="text"
        placeholder="Message"
        value={message}
        onChange={(e: ChangeEvent<HTMLInputElement>) => setMessage(e.target.value)}
      />
      <button onClick={handleSend}>Send</button>
    </div>
  );
};

export default ChatRoom;