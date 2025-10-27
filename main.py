# Add this to your existing backend
import asyncio
import json
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, Query
from typing import Dict, List

app = FastAPI()

class ConnectionManager:
    def __init__(self):
        self.rooms: Dict[str, Dict[str, Dict[str, WebSocket]]] = {}
        self.user_names: Dict[str, Dict[str, str]] = {}
        self.chat_history: Dict[str, List[dict]] = {}
        self.screen_share: Dict[str, Dict] = {}  # room_id -> {'sharer': email, 'role': role, 'name': name}

    async def connect(self, websocket: WebSocket, room_id: str, role: str, client_id: str, name: str):
        await websocket.accept()
        if room_id not in self.rooms:
            self.rooms[room_id] = {}
        if room_id not in self.user_names:
            self.user_names[room_id] = {}
        if role not in self.rooms[room_id]:
            self.rooms[room_id][role] = {}
        if room_id not in self.chat_history:
            self.chat_history[room_id] = []

        if client_id in self.rooms[room_id][role]:
            await websocket.send_text(json.dumps({
                "type": "error",
                "message": f"User '{client_id}' already in role '{role}' of room '{room_id}'."
            }))
            await websocket.close()
            return

        self.rooms[room_id][role][client_id] = websocket
        self.user_names[room_id][client_id] = name

        # Send chat history
        await websocket.send_text(json.dumps({
            "type": "chat-history",
            "history": self.chat_history[room_id]
        }))

        # Current peers info
        current_peers = []
        for r, clients in self.rooms[room_id].items():
            for c_id in clients.keys():
                if not (r == role and c_id == client_id):
                    peer_name = self.user_names[room_id].get(c_id, "Unknown")
                    current_peers.append({"clientId": c_id, "role": r, "name": peer_name})
        await websocket.send_text(json.dumps({
            "type": "room-info",
            "peers": current_peers
        }))
        # Notify new user about any active screen share
        if room_id in self.screen_share:
            ss = self.screen_share[room_id]
            await websocket.send_text(json.dumps({
                "type": "screen-share-started",
                "by": ss["sharer"],
                "role": ss["role"],
                "name": ss["name"]
            }))

    def disconnect(self, room_id: str, role: str, client_id: str):
        if room_id in self.rooms and role in self.rooms[room_id]:
            if client_id in self.rooms[room_id][role]:
                del self.rooms[room_id][role][client_id]
                if room_id in self.user_names and client_id in self.user_names[room_id]:
                    del self.user_names[room_id][client_id]
                if not self.rooms[room_id][role]:
                    del self.rooms[room_id][role]
                if not self.rooms[room_id]:
                    del self.rooms[room_id]
                if room_id in self.user_names and not self.user_names[room_id]:
                    del self.user_names[room_id]

    async def broadcast(self, message: dict, room_id: str, sender_role: str, sender_id: str):
        if room_id in self.rooms:
            message_to_send = json.dumps({**message, "senderRole": sender_role, "senderId": sender_id})
            for role, role_clients in self.rooms[room_id].items():
                for client_id, websocket in role_clients.items():
                    if not (role == sender_role and client_id == sender_id):
                        try:
                            await websocket.send_text(message_to_send)
                        except Exception as e:
                            print(f"Failed to send to '{client_id}': {e}")

    async def broadcast_chat(self, room_id: str, chat_obj: dict):
        self.chat_history[room_id].append(chat_obj)
        if room_id in self.rooms:
            msg = json.dumps({"type": "chat-message", **chat_obj})
            for role_clients in self.rooms[room_id].values():
                for websocket in role_clients.values():
                    try:
                        await websocket.send_text(msg)
                    except Exception as e:
                        print(f"Failed to send chat message: {e}")

    async def send_to_user(self, message: dict, room_id: str, role: str, client_id: str):
        if room_id in self.rooms and role in self.rooms[room_id]:
            if client_id in self.rooms[room_id][role]:
                ws = self.rooms[room_id][role][client_id]
                try:
                    await ws.send_text(json.dumps(message))
                except Exception as e:
                    print(f"Failed to send to '{client_id}': {e}")

manager = ConnectionManager()

# Update your backend WebSocket handler
@app.websocket("/ws/{room_id}/{role}")
async def websocket_endpoint(
    websocket: WebSocket,
    room_id: str,
    role: str,
    email: str = Query(...),
    name: str = Query(...)
):
    client_id = email
    if role not in ["hr", "candidate", "observer", "tech"]:
        await websocket.accept()
        await websocket.send_text(json.dumps({"type": "error", "message": "Invalid role."}))
        await websocket.close()
        return

    await manager.connect(websocket, room_id, role, client_id, name)
    await manager.broadcast({
        "type": "peer-joined",
        "clientId": client_id,
        "name": name,
        "role": role
    }, room_id, sender_role=role, sender_id=client_id)

    try:
        while True:
            data_str = await websocket.receive_text()
            data = json.loads(data_str)
            message_type = data.get("type")
            if message_type in ["offer", "answer", "ice-candidate"]:
                target_role = data.get("targetRole")
                target_id = data.get("targetId")
                if target_role and target_id:
                    await manager.send_to_user(data, room_id, target_role, target_id)
                else:
                    await manager.broadcast(data, room_id, sender_role=role, sender_id=client_id)
            elif message_type == "control":
                if role != "hr":
                    continue
                action = data.get("action")
                action_to_command_map = {
                    "mute_candidate": "mute_self",
                    "unmute_candidate": "unmute_self",
                    "turn_off_candidate_camera": "turn_off_camera_self",
                    "turn_on_candidate_camera": "turn_on_camera_self",
                }
                command_action = action_to_command_map.get(action)
                target_role = data.get("targetRole")
                target_id = data.get("targetId")
                if command_action and target_role and target_id:
                    command_msg = {"type": "command", "action": command_action}
                    await manager.send_to_user(command_msg, room_id, target_role, target_id)
            elif message_type == "chat":
                chat_obj = {
                    "sender": name,
                    "senderEmail": email,
                    "role": role,
                    "text": data.get("text", "").strip(),
                    "timestamp": data.get("timestamp")
                }
                if chat_obj["text"]:
                    await manager.broadcast_chat(room_id, chat_obj)
            elif message_type == "start-screen-share":
                # Only one screen share allowed at a time
                if room_id in manager.screen_share:
                    # Notify current user that someone is already sharing
                    await websocket.send_text(json.dumps({
                        "type": "error",
                        "message": "Someone is already sharing their screen"
                    }))
                else:
                    manager.screen_share[room_id] = {
                        "sharer": client_id,
                        "role": role,
                        "name": name
                    }
                    await manager.broadcast({
                        "type": "screen-share-started",
                        "by": client_id,
                        "role": role,
                        "name": name
                    }, room_id, sender_role=role, sender_id=client_id)
            elif message_type == "stop-screen-share":
                if room_id in manager.screen_share and manager.screen_share[room_id].get("sharer") == client_id:
                    del manager.screen_share[room_id]
                    await manager.broadcast({
                        "type": "screen-share-stopped",
                        "by": client_id,
                        "role": role,
                        "name": name,
                    }, room_id, sender_role=role, sender_id=client_id)

    except WebSocketDisconnect:
        print(f"WebSocket disconnected for {client_id} ({role}) in room {room_id}.")
    except Exception as e:
        print(f"An error occurred for {client_id}: {e}")
    finally:
        # Stop sharing if owner disconnects
        if room_id in manager.screen_share and manager.screen_share[room_id].get('sharer') == client_id:
            del manager.screen_share[room_id]
            await manager.broadcast({
                "type": "screen-share-stopped",
                "by": client_id,
                "role": role,
                "name": name,
            }, room_id, sender_role=role, sender_id=client_id)
        await manager.broadcast({
            "type": "peer-left",
            "clientId": client_id,
            "name": name,
            "role": role
        }, room_id, sender_role=role, sender_id=client_id)
        manager.disconnect(room_id, role, client_id)
@app.get("/")
def read_root():
    return {"status": "AI Interview Backend is running"}