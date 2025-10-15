import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import dayjs from "dayjs";
import { MdMic, MdMicOff, MdVideocam, MdVideocamOff, MdCallEnd, MdScreenShare, MdStopScreenShare, MdChatBubble } from "react-icons/md";

function useQuery() {
    const { search } = useLocation();
    return React.useMemo(() => new URLSearchParams(search), [search]);
}

const iceServers = {
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

const HostMenu = ({ onMute, onCamOff }) => (
    <div className="absolute top-2 right-3 z-30 bg-gray-800 rounded-md shadow-md flex flex-col">
        <button onClick={onMute} className="px-4 py-2 text-sm text-white hover:bg-gray-700 transition rounded-t-md">
            Mute Mic
        </button>
        <button onClick={onCamOff} className="px-4 py-2 text-sm text-white hover:bg-gray-700 transition rounded-b-md">
            Turn Off Camera
        </button>
    </div>
);

const VideoTile = ({
    streamRef, name, isMuted = false, isCameraOff = false,
    showHostControls = false, onHostMute, onHostCameraOff, isScreenSharing = false
}) => {
    const [hovered, setHovered] = useState(false);
    const [menuOpen, setMenuOpen] = useState(false);

    return (
        <div
            className="relative aspect-video bg-black rounded-lg overflow-hidden shadow-lg"
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => { setHovered(false); setMenuOpen(false); }}
        >
            <video
                ref={streamRef}
                autoPlay
                playsInline
                muted={isMuted}
                className={`w-full h-full object-cover transition-opacity duration-300 ${isCameraOff ? 'opacity-0' : 'opacity-100'}`}
            />
            {!isCameraOff &&
                <div className="absolute bottom-2 left-3 bg-black/50 text-white text-sm px-2 py-1 rounded-md flex items-center gap-2">
                    {isScreenSharing && <MdScreenShare className="w-4 h-4 text-green-400" />}
                    {name}
                </div>
            }
            {isCameraOff &&
                <div className="absolute inset-0 flex items-center justify-center bg-gray-800">
                    <div className="h-16 w-16 bg-gray-700 rounded-full flex items-center justify-center">
                        <span className="text-3xl font-bold text-gray-500">{name.charAt(0)}</span>
                    </div>
                </div>
            }
            {showHostControls && hovered &&
                <div className="absolute top-2 right-2">
                    <button
                        className="bg-black/60 p-2 rounded-full text-white focus:outline-none"
                        onClick={e => { e.stopPropagation(); setMenuOpen(m => !m); }}
                        aria-label="Host Controls"
                    >⋮</button>
                    {menuOpen &&
                        <HostMenu
                            onMute={e => { setMenuOpen(false); onHostMute(); }}
                            onCamOff={e => { setMenuOpen(false); onHostCameraOff(); }}
                        />
                    }
                </div>
            }
        </div>
    );
};

// New Screen Share Display Component
// New Screen Share Display Component with PiP camera
// Screen Share Display Component (without PiP)
const ScreenShareDisplay = ({ screenStream, sharerName, onStopSharing, isLocalSharing }) => {
    const videoRef = useRef(null);

    useEffect(() => {
        if (videoRef.current && screenStream) {
            console.log("Setting screen stream to video element:", screenStream);
            videoRef.current.srcObject = screenStream;
            videoRef.current.play().catch(e => {
                console.log("Auto-play prevented:", e);
            });
        }
    }, [screenStream]);

    return (
        <div className="w-full max-w-6xl mx-auto mb-6 bg-black rounded-xl shadow-2xl overflow-hidden border-2 border-green-500">
            <div className="relative aspect-video bg-black">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black"
                    onLoadedMetadata={() => console.log("Screen share video metadata loaded")}
                    onCanPlay={() => console.log("Screen share video can play")}
                    onError={(e) => console.error("Screen share video error:", e)}
                />
                <div className="absolute top-4 left-4 bg-red-600 text-white px-3 py-1 rounded-full text-sm font-semibold flex items-center gap-2">
                    <MdScreenShare className="w-4 h-4" />
                    LIVE - Screen Sharing
                </div>
                <div className="absolute bottom-4 left-4 bg-black/70 text-white px-3 py-2 rounded-lg text-sm">
                    {sharerName} is sharing their screen
                </div>
                {isLocalSharing && (
                    <button
                        onClick={onStopSharing}
                        className="absolute top-4 right-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors"
                    >
                        <MdStopScreenShare className="w-4 h-4" />
                        Stop Sharing
                    </button>
                )}
            </div>
        </div>
    );
};

function ChatPanel({ visible, toggle, messages, sendMessage, name, role, email }) {
    const [input, setInput] = useState("");
    const [isSending, setIsSending] = useState(false);
    const bottomRef = useRef(null);

    useEffect(() => {
        if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }, [messages, visible]);

    function handleSend() {
        const text = input.trim();
        if (!text) return;
        setIsSending(true);
        sendMessage({ type: "chat", text, timestamp: new Date().toISOString() });
        setInput("");
        setTimeout(() => setIsSending(false), 250);
    }

    return (
        <div className={`fixed top-0 right-0 h-screen w-full sm:w-96 bg-gray-950 text-white z-30 shadow-lg transition-transform duration-300 flex flex-col ${visible ? 'translate-x-0' : 'translate-x-full'}`}>
            <header className="p-4 flex items-center justify-between border-b border-gray-800 bg-gray-900">
                <span className="font-bold text-lg">Group Chat</span>
                <button onClick={toggle} className="text-gray-300 hover:text-white font-bold text-2xl">&times;</button>
            </header>
            <main className="flex-1 overflow-y-auto px-4 py-2 gap-2 flex flex-col">
                {messages.length === 0 &&
                    <div className="text-gray-400 text-sm text-center my-4">No messages yet</div>
                }
                {messages.map((msg, idx) =>
                    <div key={idx} className={`flex flex-col mb-2 ${msg.senderEmail === email ? 'items-end' : 'items-start'}`}>
                        <div className="flex items-center gap-2">
                            <span className={`font-semibold text-xs ${msg.role === "hr" ? "text-blue-400" : msg.role === "tech" ? "text-green-400" : "text-pink-400"}`}>{msg.sender}</span>
                            <span className="text-gray-500 text-xs">[{msg.role}]</span>
                            <span className="text-gray-600 text-[10px]">{dayjs(msg.timestamp).format("HH:mm")}</span>
                        </div>
                        <div className={`max-w-xs px-3 py-2 rounded-lg text-sm ${msg.senderEmail === email ? 'bg-blue-700 text-white' : 'bg-gray-800 text-gray-200'}`}>{msg.text}</div>
                    </div>
                )}
                <div ref={bottomRef} />
            </main>
            <footer className="p-4 flex gap-2 border-t border-gray-800 bg-gray-900">
                <input
                    type="text"
                    className="flex-1 px-3 py-2 rounded-lg bg-gray-800 text-white border-none outline-none"
                    placeholder="Type your message..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") handleSend(); }}
                    disabled={isSending}
                />
                <button className="px-4 py-2 bg-blue-700 rounded-lg text-white font-bold" onClick={handleSend} disabled={isSending || !input.trim()}>
                    Send
                </button>
            </footer>
        </div>
    );
}

export default function InterviewRoom() {
    const { interviewId, role } = useParams();
    const navigate = useNavigate();
    const query = useQuery();
    const name = query.get("name") || "";
    const email = query.get("email") || "";

    const [unreadCount, setUnreadCount] = useState(0);
    const [isSharingScreen, setIsSharingScreen] = useState(false);
    const [screenSharer, setScreenSharer] = useState(null);
    const [screenStream, setScreenStream] = useState(null);
    const screenSendersRef = useRef({});
    const localScreenStreamRef = useRef(null);

    const localVideoRef = useRef(null);
    const websocketRef = useRef(null);
    const localStreamRef = useRef(null);
    const isNegotiating = useRef({});
    const peerConnections = useRef({});
    const remoteStreams = useRef({});
    const screenStreams = useRef({});

    const [peers, setPeers] = useState({});
    const [status, setStatus] = useState("Connecting...");
    const [isSelfMuted, setIsSelfMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(false);
    const [showControls, setShowControls] = useState(true);

    const [chatOpen, setChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState([]);

    let controlTimeout = useRef();

    const handleMouseMove = () => {
        setShowControls(true);
        clearTimeout(controlTimeout.current);
        controlTimeout.current = setTimeout(() => setShowControls(false), 3000);
    };
    useEffect(() => {
        console.log("Screen stream effect - Sharer:", screenSharer?.email, "My email:", email);
        console.log("Available screen streams:", Object.keys(screenStreams.current));

        if (screenSharer) {
            if (screenSharer.email === email && localScreenStreamRef.current) {
                // I'm sharing - show my local screen stream
                console.log("Setting my own screen stream");
                setScreenStream(localScreenStreamRef.current);
            } else if (screenStreams.current[screenSharer.email]) {
                // Someone else is sharing - show their screen stream
                console.log("Setting remote screen stream from:", screenSharer.email);
                const remoteScreenStream = screenStreams.current[screenSharer.email];
                setScreenStream(remoteScreenStream);

                // Extra: force video play when stream is set
                setTimeout(() => {
                    const videoElements = document.querySelectorAll('video');
                    videoElements.forEach(video => {
                        if (video.srcObject === remoteScreenStream) {
                            video.play().catch(e => console.log("Play error:", e));
                        }
                    });
                }, 200);
            } else {
                console.log("⏳ Waiting for screen stream from:", screenSharer.email);
                // Don't set to null - keep waiting
            }
        } else {
            // No one is sharing anymore
            console.log("❌ Clearing screen stream");
            setScreenStream(null);
        }
    }, [screenSharer, email]);


    // Updated camera grid
    function renderCameraGrid() {
        const filteredPeers = peers; // Don't filter out the screen sharer

        const totalParticipants = Object.keys(filteredPeers).length + 1;

        const getGridClasses = () => {
            if (totalParticipants <= 2) return "grid grid-cols-1 sm:grid-cols-2 gap-4";
            if (totalParticipants <= 4) return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4";
            if (totalParticipants <= 6) return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4";
            return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4";
        };

        return (
            <div className={getGridClasses()}>
                <VideoTile
                    streamRef={localVideoRef}
                    name={`You (${role})`}
                    isMuted={true}
                    isCameraOff={isCameraOff}
                    showHostControls={false}
                    isScreenSharing={isSharingScreen}
                />
                {Object.entries(filteredPeers).map(([peerId, { name: peerName, role: peerRole, stream, isCameraOff }]) => (
                    <VideoTile
                        key={peerId}
                        streamRef={el => {
                            if (el && stream) {
                                el.srcObject = stream;
                            }
                        }}
                        name={peerName}
                        isMuted={false}
                        isCameraOff={isCameraOff}
                        showHostControls={role === 'hr' && peerRole !== 'hr' && peerId !== email}
                        onHostMute={() => sendMessage({ type: 'control', action: 'mute_candidate', targetRole: peerRole, targetId: peerId })}
                        onHostCameraOff={() => sendMessage({ type: 'control', action: 'turn_off_candidate_camera', targetRole: peerRole, targetId: peerId })}
                        isScreenSharing={screenSharer && screenSharer.email === peerId}
                    />
                ))}
            </div>
        );
    }

    useEffect(() => {
        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then((stream) => {
                localStreamRef.current = stream;
                if (localVideoRef.current) {
                    localVideoRef.current.srcObject = stream;
                    localVideoRef.current.play().catch(console.error);
                }
                const encodedName = encodeURIComponent(name);
                const encodedEmail = encodeURIComponent(email);
                const wsUrl = `ws://127.0.0.1:8000/ws/${interviewId}/${role}?name=${encodedName}&email=${encodedEmail}`;
                websocketRef.current = new WebSocket(wsUrl);
                setupWebSocketListeners();
            })
            .catch((err) => {
                console.error("Error accessing media devices.", err);
                setStatus("Failed to access camera/mic.");
            });
        handleMouseMove();
        return () => {
            localStreamRef.current?.getTracks().forEach((track) => track.stop());
            localScreenStreamRef.current?.getTracks().forEach((track) => track.stop());
            Object.values(peerConnections.current).forEach((pc) => pc.close());
            peerConnections.current = {};
            remoteStreams.current = {};
            screenStreams.current = {};
            websocketRef.current?.close();
            clearTimeout(controlTimeout.current);
        };
        // eslint-disable-next-line
    }, [interviewId, role, name, email]);

    const sendMessage = (message) => {
        if (websocketRef.current?.readyState === WebSocket.OPEN) {
            websocketRef.current.send(JSON.stringify(message));
        }
    };

    const createPeerConnection = (peerId, peerName, peerRole, polite) => {
        if (peerConnections.current[peerId]) {
            console.log("Peer connection already exists for:", peerId);
            return;
        }

        console.log("Creating peer connection for:", peerId);
        const pc = new RTCPeerConnection(iceServers);

        // Add local camera tracks
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => {
                console.log("Adding local camera track:", track.kind);
                pc.addTrack(track, localStreamRef.current);
            });
        }

        // IMPORTANT: If I'm currently sharing, add screen tracks immediately
        if (isSharingScreen && localScreenStreamRef.current) {
            console.log("Adding screen share tracks for new peer:", peerId);
            const senders = [];
            localScreenStreamRef.current.getTracks().forEach((track) => {
                console.log("Adding screen share track:", track.kind);
                const sender = pc.addTrack(track, localScreenStreamRef.current);
                senders.push(sender);
            });

            // Store senders for this peer
            if (!screenSendersRef.current[peerId]) {
                screenSendersRef.current[peerId] = [];
            }
            screenSendersRef.current[peerId].push(...senders);
        }

        pc.onicecandidate = (event) => {
            if (event.candidate) {
                console.log("Sending ICE candidate to:", peerId);
                sendMessage({
                    type: "ice-candidate",
                    targetId: peerId,
                    candidate: event.candidate,
                    senderId: email
                });
            }
        };

        pc.ontrack = (event) => {
            console.log("Track received from:", peerId, event.track.kind, event.track.label, "Stream ID:", event.streams[0]?.id);
            const stream = event.streams[0];
            const streamId = stream.id;

            if (!remoteStreams.current[peerId]) {
                remoteStreams.current[peerId] = {};
            }

            const existingStreamIds = Object.keys(remoteStreams.current[peerId]);
            const isFirstStream = existingStreamIds.length === 0;

            const isKnownStream = existingStreamIds.some(id => {
                const existingStream = remoteStreams.current[peerId][id];
                return existingStream && existingStream.id === streamId;
            });

            if (isKnownStream) {
                console.log("Stream already processed, skipping:", streamId);
                return;
            }

            if (isFirstStream) {
                console.log("✅ Camera stream from:", peerId);
                remoteStreams.current[peerId][streamId] = stream;

                setPeers((prev) => {
                    const existing = prev[peerId] || {};
                    return {
                        ...prev,
                        [peerId]: {
                            ...existing,
                            stream: stream,
                            isCameraOff: false
                        }
                    };
                });
            } else {
                console.log("✅✅✅ SCREEN SHARE stream detected from:", peerId);
                screenStreams.current[peerId] = stream;
                setScreenStream(stream);

                setTimeout(() => {
                    const videoElements = document.querySelectorAll('video');
                    videoElements.forEach(video => {
                        if (video.srcObject === stream) {
                            console.log("Force playing screen share video");
                            video.play().catch(e => console.log("Play error:", e));
                        }
                    });
                }, 100);
            }
        };
        pc.onconnectionstatechange = () => {
            console.log(`Connection state with ${peerId}: ${pc.connectionState}`);
            if (["failed", "disconnected", "closed"].includes(pc.connectionState)) {
                closePeerConnection(peerId);
            }
        };

        pc.onnegotiationneeded = async () => {
            // Skip if we're already negotiating
            if (isNegotiating.current[peerId]) {
                console.log(`Already negotiating with ${peerId}, skipping...`);
                return;
            }

            // Skip if we're in the middle of setting remote description
            if (pc.signalingState !== "stable") {
                console.log(`Signaling state not stable for ${peerId}: ${pc.signalingState}`);
                return;
            }

            isNegotiating.current[peerId] = true;

            try {
                if (!polite) {
                    console.log("Auto-negotiation for:", peerId);
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);

                    sendMessage({
                        type: "offer",
                        targetId: peerId,
                        sdp: pc.localDescription,
                        senderId: email
                    });
                }
            } catch (err) {
                console.error("Negotiation error:", err);
            } finally {
                // Use a small delay before allowing next negotiation
                setTimeout(() => {
                    isNegotiating.current[peerId] = false;
                }, 1000);
            }
        };

        peerConnections.current[peerId] = pc;
    };

    const closePeerConnection = (peerId) => {
        console.log("Closing peer connection for:", peerId);
        if (peerConnections.current[peerId]) {
            peerConnections.current[peerId].close();
            delete peerConnections.current[peerId];
        }
        if (remoteStreams.current[peerId]) {
            delete remoteStreams.current[peerId];
        }
        if (screenStreams.current[peerId]) {
            delete screenStreams.current[peerId];
            if (screenSharer && screenSharer.email === peerId) {
                setScreenSharer(null);
                setScreenStream(null);
            }
        }
        setPeers((prev) => { const c = { ...prev }; delete c[peerId]; return c; });
    };

    const handleOffer = async (message) => {
        const { senderId, sdp, name: peerName, role: peerRole } = message;
        console.log("Received offer from:", senderId);

        if (!peerConnections.current[senderId]) {
            createPeerConnection(senderId, peerName, peerRole, true);
        }
        try {
            const pc = peerConnections.current[senderId];
            await pc.setRemoteDescription(new window.RTCSessionDescription(sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendMessage({
                type: "answer",
                targetId: senderId,
                sdp: pc.localDescription,
                senderId: email
            });
        } catch (err) {
            console.error("Error handling offer:", err);
        }
    };

    const handleAnswer = async (message) => {
        const { senderId, sdp } = message;
        console.log("Received answer from:", senderId);
        const pc = peerConnections.current[senderId];
        if (!pc) return;

        try {
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            // Reset negotiating flag after successful answer
            isNegotiating.current[senderId] = false;
        } catch (err) {
            console.error("Error handling answer:", err);
        }
    };

    const handleIceCandidate = async (message) => {
        const { senderId, candidate } = message;
        console.log("Received ICE candidate from:", senderId);
        const pc = peerConnections.current[senderId];
        if (!pc || !candidate) return;
        try {
            await pc.addIceCandidate(new window.RTCIceCandidate(candidate));
        }
        catch (err) {
            console.error("Error adding ICE candidate:", err);
        }
    };

    const setOrUpdatePeer = (peerId, peerName, peerRole) => {
        setPeers((prev) => {
            const existing = prev[peerId] || {};
            return {
                ...prev,
                [peerId]: {
                    name: peerName || existing.name || "Unknown",
                    role: peerRole || existing.role || "unknown",
                    stream: existing.stream || null,
                    isCameraOff: false
                }
            };
        });
    };

    const handlePeerJoined = (message) => {
        const { clientId, name: peerName, role: peerRole } = message;
        if (clientId === email) return;
        console.log("Peer joined:", clientId, peerName);
        setOrUpdatePeer(clientId, peerName, peerRole);
        if (!peerConnections.current[clientId]) {
            const polite = email > clientId;
            createPeerConnection(clientId, peerName, peerRole, polite);
        }
    };

    const handleChatMessage = (msg) => {
        setChatMessages(prev => [...prev, msg]);
        if (!chatOpen && msg.senderEmail !== email) {
            setUnreadCount(count => count + 1);
        }
    };

    useEffect(() => {
        setUnreadCount(0);
    }, [chatOpen]);

    const handleChatHistory = (history) => {
        setChatMessages(history || []);
        setUnreadCount(0);
    };

    const setupWebSocketListeners = () => {
        websocketRef.current.onopen = () => {
            setStatus('Connected to server, waiting for peers...');
            console.log("✅ WebSocket connected");
        };

        websocketRef.current.onmessage = async (event) => {
            const message = JSON.parse(event.data);
            console.log("📨 WebSocket message received:", message.type, message);

            const { type, senderId, targetId } = message;
            switch (type) {
                case "room-info":
                    console.log("Room info received, peers:", message.peers);
                    const peerList = message.peers || [];
                    peerList.forEach(({ clientId, role, name: peerName }) => {
                        if (clientId !== email) {
                            setOrUpdatePeer(clientId, peerName, role);
                            if (!peerConnections.current[clientId]) {
                                const polite = email > clientId;
                                createPeerConnection(clientId, peerName, role, polite);
                            }
                        }
                    });
                    break;
                case "peer-joined":
                    handlePeerJoined(message);
                    break;
                case "offer":
                    if (targetId === email) await handleOffer(message);
                    break;
                case "answer":
                    if (targetId === email) await handleAnswer(message);
                    break;
                case "ice-candidate":
                    if (targetId === email) await handleIceCandidate(message);
                    break;
                case "peer-left":
                    console.log("Peer left:", message.clientId);
                    closePeerConnection(message.clientId);
                    break;
                case "error":
                    console.error("WebSocket error:", message.message);
                    if (message.message === "Someone is already sharing their screen") {
                        alert("Someone is already sharing their screen. Please wait for them to finish.");
                    } else {
                        setStatus(`Error: ${message.message}`);
                    }
                    break;
                case "command":
                    if (message.action === "mute_self") {
                        const track = localStreamRef.current?.getAudioTracks()[0];
                        if (track) track.enabled = false;
                        setIsSelfMuted(true);
                    }
                    if (message.action === "turn_off_camera_self") {
                        const track = localStreamRef.current?.getVideoTracks()[0];
                        if (track) track.enabled = false;
                        setIsCameraOff(true);
                    }
                    break;
                case "chat-message":
                    handleChatMessage(message);
                    break;
                case "chat-history":
                    handleChatHistory(message.history);
                    break;
                case "screen-share-started":
                    console.log("🎥 Screen share started by:", message.by);
                    setScreenSharer({
                        email: message.by,
                        name: message.name,
                        role: message.role
                    });
                    break;
                case "screen-share-stopped":
                    console.log("🛑 Screen share stopped by:", message.by);

                    // Clear screen streams for this user
                    if (screenStreams.current[message.by]) {
                        delete screenStreams.current[message.by];
                    }

                    // If this was the active sharer, clear the state
                    if (screenSharer && screenSharer.email === message.by) {
                        setScreenSharer(null);
                        setScreenStream(null);
                    }

                    // ONLY clean up local resources if I was sharing
                    if (isSharingScreen && message.by === email) {
                        if (localScreenStreamRef.current) {
                            localScreenStreamRef.current.getTracks().forEach(track => track.stop());
                            localScreenStreamRef.current = null;
                        }
                        setIsSharingScreen(false);

                        // Remove screen tracks from peer connections
                        Object.entries(peerConnections.current).forEach(([peerId, pc]) => {
                            if (screenSendersRef.current[peerId]) {
                                screenSendersRef.current[peerId].forEach(sender => {
                                    if (pc.getSenders().includes(sender)) {
                                        pc.removeTrack(sender);
                                    }
                                });
                            }
                        });
                        screenSendersRef.current = {};
                    }
                    break;

                default:
                    console.log("Unknown message type:", type);
                    break;
            }
        };

        websocketRef.current.onclose = () => {
            setStatus('Connection closed.');
            console.log("🔌 WebSocket closed");
        };

        websocketRef.current.onerror = (error) => {
            setStatus('Connection error.');
            console.error("❌ WebSocket error:", error);
        };
    };

    const handleSelfMuteToggle = () => {
        const track = localStreamRef.current?.getAudioTracks()[0];
        if (track) {
            track.enabled = !track.enabled;
            setIsSelfMuted(!track.enabled);
        }
    };

    const handleSelfCameraToggle = () => {
        const track = localStreamRef.current?.getVideoTracks()[0];
        if (track) {
            track.enabled = !track.enabled;
            setIsCameraOff(!track.enabled);
        }
    };

    const handleEndCall = () => navigate('/');

    const handleStartScreenShare = async () => {
        try {
            console.log("🖥️ Starting screen share...");
            const mediaStream = await navigator.mediaDevices.getDisplayMedia({
                video: {
                    cursor: "always",
                },
                audio: false // Set to false for now to avoid audio issues
            });

            console.log("✅ Screen share stream obtained:", mediaStream.id);
            localScreenStreamRef.current = mediaStream;
            setIsSharingScreen(true);
            setScreenStream(mediaStream);

            // Notify server FIRST
            sendMessage({ type: "start-screen-share" });

            const newSenders = {};

            // Add screen share tracks to all existing peer connections
            // and trigger renegotiation manually
            for (const [peerId, pc] of Object.entries(peerConnections.current)) {
                newSenders[peerId] = [];

                console.log(`Adding screen tracks to peer: ${peerId}`);

                for (const track of mediaStream.getTracks()) {
                    const sender = pc.addTrack(track, mediaStream);
                    newSenders[peerId].push(sender);
                    console.log(`Added ${track.kind} track to ${peerId}`);
                }

                // Manually trigger negotiation for this peer
                try {
                    console.log(`Creating offer for screen share to: ${peerId}`);
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);

                    sendMessage({
                        type: "offer",
                        targetId: peerId,
                        sdp: pc.localDescription,
                        senderId: email
                    });
                } catch (err) {
                    console.error(`Failed to negotiate screen share with ${peerId}:`, err);
                }
            }

            screenSendersRef.current = newSenders;

            // Handle when user stops sharing via browser UI
            mediaStream.getVideoTracks()[0].onended = () => {
                console.log("Screen share ended by browser UI");
                handleStopScreenShare();
            };

            console.log("✅ Screen share started successfully");
        } catch (err) {
            console.error("❌ Error starting screen share:", err);
            if (err.name !== "NotAllowedError") {
                alert("Failed to start screen sharing. Please check your browser permissions.");
            }
            setIsSharingScreen(false);
        }
    };

    const handleStopScreenShare = () => {
        console.log("🛑 Stopping screen share...");

        if (localScreenStreamRef.current) {
            localScreenStreamRef.current.getTracks().forEach(track => track.stop());
            localScreenStreamRef.current = null;
        }

        setIsSharingScreen(false);
        setScreenSharer(null); // ← ADD THIS LINE - clear the sharer state
        setScreenStream(null);
        sendMessage({ type: "stop-screen-share" });

        // Remove the screen share tracks from each peer connection
        Object.entries(peerConnections.current).forEach(([peerId, pc]) => {
            if (screenSendersRef.current[peerId]) {
                screenSendersRef.current[peerId].forEach(sender => {
                    if (pc.getSenders().includes(sender)) {
                        console.log(`Removing screen track from peer: ${peerId}`);
                        pc.removeTrack(sender);
                    }
                });
            }
        });

        // Clear the stored senders
        screenSendersRef.current = {};
    };

    useEffect(() => {
        const totalPeers = Object.keys(peers).length + 1;
        if (totalPeers >= 2) setStatus("Connected");
        else setStatus("Connected to server, waiting for peers...");
    }, [peers]);

    // Debug effect to log state changes
    useEffect(() => {
        console.log("=== DEBUG STATE ===");
        console.log("Screen sharer:", screenSharer);
        console.log("Screen stream:", screenStream);
        console.log("Is sharing screen:", isSharingScreen);
        console.log("Peers:", Object.keys(peers));
        console.log("Peer connections:", Object.keys(peerConnections.current));
        console.log("Screen streams:", Object.keys(screenStreams.current));
        console.log("===================");
    }, [screenSharer, screenStream, isSharingScreen, peers]);

    return (
        <div className="h-screen w-screen bg-gray-900 text-white flex flex-col antialiased" onMouseMove={handleMouseMove}>
            <header className="absolute top-0 left-0 right-0 p-4 z-20 flex flex-wrap justify-between items-center gap-4">
                <span className="text-xl font-bold font-mono">Aagati</span>
                <span className="ml-2 text-md font-semibold">{`${name} [${role}]`}</span>
                <span className="text-sm">Peers: {Object.keys(peers).length + 1}</span>
                {screenSharer && (
                    <span className="text-sm text-green-400 flex items-center gap-2">
                        <MdScreenShare className="w-4 h-4" />
                        {screenSharer.name} is sharing screen
                    </span>
                )}
            </header>

            <main className="flex-1 p-4 pt-24 pb-24 overflow-auto">
                {/* Screen Share Display - Teams-like big screen at the top */}
                {/* Screen Share Display - Teams-like big screen at the top */}
                {/* Screen Share Display - Teams-like big screen at the top */}
                {screenSharer && (
                    <ScreenShareDisplay
                        screenStream={screenStream}
                        sharerName={screenSharer.name}
                        onStopSharing={isSharingScreen ? handleStopScreenShare : null}
                        isLocalSharing={isSharingScreen}
                    />
                )}

                {/* Show message if someone is sharing but stream isn't available yet */}
                {screenSharer && !screenStream && (
                    <div className="w-full max-w-6xl mx-auto mb-6 bg-yellow-900 border border-yellow-600 rounded-xl p-8 text-center">
                        <div className="flex items-center justify-center gap-3 mb-2">
                            <MdScreenShare className="w-6 h-6 text-yellow-400" />
                            <span className="text-lg font-semibold text-yellow-400">Screen Share in Progress</span>
                        </div>
                        <p className="text-yellow-200">{screenSharer.name} is sharing their screen</p>
                        <p className="text-yellow-300 text-sm mt-2">Waiting for stream to connect...</p>
                    </div>
                )}

                {/* Camera Grid */}
                <div className="mt-6">
                    {renderCameraGrid()}
                </div>
            </main>

            <footer className="fixed bottom-0 left-0 right-0 z-30 flex justify-center p-4 bg-gray-900">
                <div className="bg-gray-800/80 backdrop-blur-sm rounded-full flex items-center gap-2 p-3 flex-wrap">
                    <button
                        onClick={handleSelfMuteToggle}
                        className={`p-3 rounded-full transition ${isSelfMuted ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-700 hover:bg-gray-600'}`}
                        title={isSelfMuted ? 'Unmute' : 'Mute'}
                    >
                        {isSelfMuted ? (
                            <MdMicOff className="w-6 h-6" />
                        ) : (
                            <MdMic className="w-6 h-6" />
                        )}
                    </button>
                    <button
                        onClick={handleSelfCameraToggle}
                        className={`p-3 rounded-full transition ${isCameraOff ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-700 hover:bg-gray-600'}`}
                        title={isCameraOff ? 'Turn on Camera' : 'Turn off Camera'}
                    >
                        {isCameraOff ? (
                            <MdVideocamOff className="w-6 h-6" />
                        ) : (
                            <MdVideocam className="w-6 h-6" />
                        )}
                    </button>
                    <button
                        onClick={isSharingScreen ? handleStopScreenShare : handleStartScreenShare}
                        className={`p-3 rounded-full transition ${isSharingScreen ? "bg-red-600 hover:bg-red-500" : (screenSharer && !isSharingScreen) ? "bg-gray-500 cursor-not-allowed" : "bg-gray-700 hover:bg-gray-600"}`}
                        title={isSharingScreen ? "Stop Share" : (screenSharer && !isSharingScreen) ? "Someone else is sharing" : "Share Screen"}
                        disabled={screenSharer && !isSharingScreen}
                    >
                        {isSharingScreen ? <MdStopScreenShare className="w-6 h-6" /> : <MdScreenShare className="w-6 h-6" />}
                    </button>
                    <button
                        onClick={handleEndCall}
                        className="p-3 rounded-full bg-red-600 hover:bg-red-500 transition ml-4"
                        title="End Call"
                    >
                        <MdCallEnd className="w-6 h-6" />
                    </button>
                </div>
            </footer>

            {!chatOpen && (
                <button onClick={() => {
                    setChatOpen(true);
                    setUnreadCount(0);
                }} className="fixed bottom-6 right-6 z-40 bg-blue-700 px-4 py-3 rounded-full shadow-lg flex items-center gap-2 text-white font-bold hover:bg-blue-800 active:scale-95 transition sm:bottom-8 sm:right-8">
                    <MdChatBubble className="w-6 h-6" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 flex items-center justify-center w-5 h-5 bg-red-600 text-white text-xs font-bold rounded-full border-2 border-white animate-bounce">
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                    )}
                </button>
            )}

            <ChatPanel
                visible={chatOpen}
                toggle={() => setChatOpen(false)}
                messages={chatMessages}
                sendMessage={sendMessage}
                name={name}
                role={role}
                email={email}
            />
        </div>
    );
}