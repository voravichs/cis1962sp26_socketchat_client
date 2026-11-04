import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { io } from "socket.io-client";
import { AnimatePresence, MotionConfig, motion } from "motion/react";

interface ChatMessage {
  username: string;
  message: string;
}

interface RoomUser {
  id: string;
  username: string;
}

const socket = io(
  "https://cis1962sp26-socketchat-server.onrender.com"
);

const inputClass =
  "w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 " +
  "text-sm text-slate-100 placeholder:text-slate-500 outline-none " +
  "transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-400/20";

const buttonClass =
  "rounded-xl bg-indigo-500 px-5 py-3 text-sm font-semibold text-white " +
  "transition-colors hover:bg-indigo-400 focus-visible:outline-none " +
  "focus-visible:ring-2 focus-visible:ring-indigo-300 " +
  "focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900 " +
  "disabled:cursor-not-allowed disabled:opacity-40";

export default function ChatRoom() {
  const [username, setUsername] = useState("");
  const [room, setRoom] = useState("");
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [users, setUsers] = useState<RoomUser[]>([]);
  const [joined, setJoined] = useState(false);

  const messageListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMessage = (msg: ChatMessage) => {
      setMessages((prev) => [...prev, msg]);
    };

    const onSystemMessage = (text: string) => {
      setMessages((prev) => [
        ...prev,
        { username: "System", message: text },
      ]);
    };

    const onUsers = (roomUsers: RoomUser[]) => {
      setUsers(roomUsers);
    };

    socket.on("chat_message", onMessage);
    socket.on("user_joined", onSystemMessage);
    socket.on("user_left", onSystemMessage);
    socket.on("room_users", onUsers);

    return () => {
      // Remove only this component's listeners.
      socket.off("chat_message", onMessage);
      socket.off("user_joined", onSystemMessage);
      socket.off("user_left", onSystemMessage);
      socket.off("room_users", onUsers);
    };
  }, []);

  useEffect(() => {
    const list = messageListRef.current;

    if (list) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages]);

  const handleJoin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleanUsername = username.trim();
    const cleanRoom = room.trim();

    if (!cleanUsername || !cleanRoom) return;

    socket.connect();
    setUsername(cleanUsername);
    setRoom(cleanRoom);
    socket.emit("join_room", {
      username: cleanUsername,
      room: cleanRoom,
    });
    setJoined(true);
  };

  const handleSend = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const text = message.trim();
    if (!text) return;

    socket.emit("chat_message", {
      username,
      room,
      message: text,
    });
    setMessage("");
  };
  
  const handleLeave = () => {
    socket.disconnect();
    setJoined(false);
    setMessages([]);
    setUsers([]);
    setMessage("");
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-slate-950 p-4 text-slate-100 sm:p-8">
        {/* Decorative background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10"
        >
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-600/20 blur-3xl" />
          <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-fuchsia-600/10 blur-3xl" />
        </div>

        <AnimatePresence mode="wait">
          {!joined ? (
            <motion.section
              key="join"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="w-full max-w-md rounded-3xl border border-white/10 bg-slate-900/80 p-8 shadow-2xl backdrop-blur-xl"
            >
              <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 text-3xl font-bold text-indigo-300">
                #
              </div>

              <h1 className="text-3xl font-bold tracking-tight">
                CIS 1962 Group Chat
              </h1>

              <form onSubmit={handleJoin} className="mt-8 space-y-5">
                <div>
                  <label
                    htmlFor="username"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Display name
                  </label>
                  <input
                    id="username"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    placeholder="e.g. Angela"
                    autoComplete="nickname"
                    maxLength={40}
                    required
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="room"
                    className="mb-2 block text-sm font-medium text-slate-300"
                  >
                    Room
                  </label>
                  <input
                    id="room"
                    value={room}
                    onChange={(event) => setRoom(event.target.value)}
                    placeholder="e.g. the-library"
                    maxLength={60}
                    required
                    className={inputClass}
                  />
                </div>

                <motion.button
                  type="submit"
                  disabled={!username.trim() || !room.trim()}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`${buttonClass} w-full`}
                >
                  Enter room →
                </motion.button>
              </form>
            </motion.section>
          ) : (
            <motion.section
              key="chat"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="flex h-[85dvh] max-h-[800px] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-slate-900/90 shadow-2xl backdrop-blur-xl"
            >
              {/* Room header */}
              <motion.button
                type="button"
                onClick={handleLeave}
                whileHover={{ x: -2 }}
                whileTap={{ scale: 0.95 }}
                className="shrink-0 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
                aria-label="Disconnect and return to the join screen"
              >
                ← Back
              </motion.button>
              <header className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-7">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-2xl font-bold text-indigo-300">
                    #
                  </div>
                  <div className="min-w-0">
                    <h1 className="truncate text-lg font-semibold">
                      {room}
                    </h1>
                    <p className="text-xs text-slate-400">
                      {users.length}{" "}
                      {users.length === 1 ? "member" : "members"}
                    </p>
                  </div>
                </div>

                <div className="min-w-0 max-w-[40%] text-right">
                  <p className="text-xs text-slate-500">Chatting as</p>
                  <p className="truncate text-sm font-medium text-indigo-300">
                    {username}
                  </p>
                </div>
              </header>

              {/* Members */}
              <div
                aria-label="Room members"
                className="flex shrink-0 gap-2 overflow-x-auto border-b border-white/5 px-5 py-3 sm:px-7"
              >
                <AnimatePresence initial={false}>
                  {users.map((user) => (
                    <motion.span
                      key={user.id}
                      layout
                      initial={{ opacity: 0, scale: 0.85 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.85 }}
                      className="flex shrink-0 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-300"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      {user.username}
                    </motion.span>
                  ))}
                </AnimatePresence>

                {users.length === 0 && (
                  <span className="text-xs text-slate-500">
                    Waiting for room members…
                  </span>
                )}
              </div>

              {/* Messages */}
              <div
                ref={messageListRef}
                role="log"
                aria-label="Chat messages"
                aria-live="polite"
                aria-relevant="additions"
                className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-6 sm:px-7"
              >
                {messages.length === 0 && (
                  <div className="flex h-full flex-col items-center justify-center text-center">
                    <div className="mb-3 text-4xl" aria-hidden="true">
                      👋
                    </div>
                    <p className="font-medium text-slate-300">
                      Start the conversation
                    </p>
                    <p className="mt-1 text-sm text-slate-500">
                      Send a message to say hello.
                    </p>
                  </div>
                )}

                {messages.map((msg, index) => {
                  const isSystem = msg.username === "System";
                  const isOwn = msg.username === username;

                  if (isSystem) {
                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="text-center"
                      >
                        <span className="inline-block rounded-full bg-white/5 px-3 py-1 text-xs text-slate-400">
                          {msg.message}
                        </span>
                      </motion.div>
                    );
                  }

                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.2 }}
                      className={`flex ${
                        isOwn ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div className="min-w-0 max-w-[85%] sm:max-w-[70%]">
                        <p
                          className={`mb-1 px-1 text-xs text-slate-400 ${
                            isOwn ? "text-right" : ""
                          }`}
                        >
                          {isOwn ? "You" : msg.username}
                        </p>

                        <div
                          className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                            isOwn
                              ? "rounded-br-md bg-indigo-500 text-white"
                              : "rounded-bl-md border border-white/10 bg-slate-800 text-slate-100"
                          }`}
                        >
                          {msg.message}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="shrink-0 border-t border-white/10 bg-slate-900/80 p-4 sm:px-7 sm:py-5"
              >
                <div className="flex items-center gap-3">
                  <label htmlFor="message" className="sr-only">
                    Message
                  </label>
                  <input
                    id="message"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder={`Message #${room}`}
                    autoComplete="off"
                    className={`${inputClass} min-w-0 flex-1`}
                  />

                  <motion.button
                    type="submit"
                    disabled={!message.trim()}
                    whileTap={{ scale: 0.95 }}
                    className={`${buttonClass} shrink-0`}
                  >
                    Send
                  </motion.button>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Press Enter to send
                </p>
              </form>
            </motion.section>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}