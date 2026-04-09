import { Server } from "socket.io";

// 3001 পোর্টে সার্ভার চালু করা হলো, এবং যেকোনো ডিভাইস থেকে কানেকশনের পারমিশন (cors) দেওয়া হলো
const PORT = process.env.PORT || 3001;

const io = new Server(PORT, {
    cors: {
        origin: "*", // Allows your Netlify app to connect
    }
});

const rooms = {};

io.on("connection", (socket) => {
    console.log("Player connected:", socket.id);

    socket.on("createRoom", (code, userId) => {
        rooms[code] = {
            phase: 'LOBBY', players: { P1: userId, P2: null },
            turn: 'P1', turnPhase: 'DRAW', round: 1, winner: null, deck: [], discardPile: [],
            hands: { P1: [], P2: [] }, table: { P1: [], P2: [] }, secrets: { P1: null, P2: null },
            availActions: {
                P1: { secret: true, discard: true, gift: true, comp: true },
                P2: { secret: true, discard: true, gift: true, comp: true }
            },
            owners: { 1: null, 2: null, 3: null, 4: null, 5: null, 6: null, 7: null },
            pendingChoice: null, lastAction: null
        };
        socket.join(code);
        socket.emit("roomJoined", { role: "P1", code });
        io.to(code).emit("gameState", rooms[code]);
    });

    socket.on("joinRoom", (code, userId) => {
        const room = rooms[code];
        if (!room) {
            return socket.emit("roomError", "রুম পাওয়া যায়নি বা ভুল কোড!");
        }
        if (room.players.P1 === userId) {
            socket.join(code);
            socket.emit("roomJoined", { role: "P1", code });
        } else if (room.players.P2 === userId) {
            socket.join(code);
            socket.emit("roomJoined", { role: "P2", code });
        } else if (!room.players.P2) {
            room.players.P2 = userId;
            socket.join(code);
            socket.emit("roomJoined", { role: "P2", code });
            io.to(code).emit("gameState", room);
        } else {
            socket.emit("roomError", "রুম পূর্ণ হয়ে গেছে!");
        }
    });

    socket.on("pushUpdate", ({ roomCode, updates }) => {
        if (rooms[roomCode]) {
            rooms[roomCode] = { ...rooms[roomCode], ...updates };
            io.to(roomCode).emit("gameState", rooms[roomCode]);
        }
    });
});

console.log("✅ Game Server is running on port 3001");
