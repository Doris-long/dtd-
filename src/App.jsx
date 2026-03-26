import { useState, useEffect, useRef } from "react";
import { io } from "socket.io-client";
import "./App.css";

const socket = io("http://localhost:3001");

function App() {
  const [username, setUsername] = useState("");
  const [joined, setJoined] = useState(false);
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState({});
  const [unread, setUnread] = useState({});

  const inputRef = useRef(null);

  const joinChat = () => {
    if (username.trim() !== "") {
      socket.emit("join", username);
      setJoined(true);
    }
  };

  const logout = () => {
    socket.disconnect();
    window.location.reload(); // reset sạch luôn
  };

  const sendMessage = () => {
    if (message.trim() !== "" && selectedUser) {
      const msgData = {
        receiverId: selectedUser.id,
        message,
        sender: username,
      };

      socket.emit("privateMessage", msgData);

      setMessages((prev) => ({
        ...prev,
        [selectedUser.id]: [
          ...(prev[selectedUser.id] || []),
          {
            ...msgData,
            senderId: socket.id,
          },
        ],
      }));

      setMessage("");
      inputRef.current?.focus();
    }
  };

  useEffect(() => {
    socket.on("users", (usersList) => {
      setUsers(usersList.filter((u) => u.username !== username));
    });

    socket.on("receivePrivateMessage", (data) => {
      const chatWith =
        data.senderId === socket.id ? data.receiverId : data.senderId;

      setMessages((prev) => ({
        ...prev,
        [chatWith]: [...(prev[chatWith] || []), data],
      }));

      if (selectedUser?.id !== chatWith) {
        setUnread((prev) => ({
          ...prev,
          [chatWith]: true,
        }));
      }
    });

    return () => {
      socket.off("users");
      socket.off("receivePrivateMessage");
    };
  }, [username, selectedUser]);

  if (!joined) {
    return (
      <div className="join-container">
        <div className="join-box">
          <h2>Join Chat</h2>
          <input
            placeholder="Enter username"
            onChange={(e) => setUsername(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") joinChat();
            }}
          />
          <button onClick={joinChat}>Join</button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      {/* Sidebar */}
      <div className="sidebar">
        <h3>Users</h3>

        {users.map((user) => {
          const lastMsg =
            messages[user.id]?.[messages[user.id].length - 1]?.message;

          return (
            <div
              key={user.id}
              className={`user ${
                selectedUser?.id === user.id ? "active" : ""
              }`}
              onClick={() => {
                setSelectedUser(user);

                setUnread((prev) => ({
                  ...prev,
                  [user.id]: false,
                }));

                setTimeout(() => {
                  inputRef.current?.focus();
                }, 0);
              }}
            >
              <div className="name">
                ● {user.username}
                {unread[user.id] && (
                  <span style={{ color: "red", marginLeft: 5 }}>●</span>
                )}
              </div>

              {/* ✅ HIỂN THỊ TIN CUỐI */}
              <div className="preview">
                {lastMsg
                  ? lastMsg.length > 20
                    ? lastMsg.slice(0, 20) + "..."
                    : lastMsg
                  : "No messages yet"}
              </div>
            </div>
          );
        })}
      </div>

      {/* Chat */}
      <div className="chat">
        {/* Header */}
        <div className="chat-header">
          <span>
            {selectedUser ? selectedUser.username : "Select a user"}
          </span>

          {/* ✅ LOGOUT */}
          <button className="logout-btn" onClick={logout}>
            Logout
          </button>
        </div>

        {/* Messages */}
        <div className="messages">
          {selectedUser ? (
            (messages[selectedUser.id] || []).map((msg, index) => (
              <div
                key={index}
                className={`message ${
                  msg.sender === username ? "right" : "left"
                }`}
              >
                <div
                  className={`bubble ${
                    msg.sender === username ? "right" : "left"
                  }`}
                >
                  {msg.message}
                </div>
              </div>
            ))
          ) : (
            <h3>Select a user to chat</h3>
          )}
        </div>

        {/* Input */}
        {selectedUser && (
          <div className="input-area">
            <input
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
              onKeyDown={(e) => {
                if (e.key === "Enter") sendMessage();
              }}
            />
            <button onClick={sendMessage}>➤</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;