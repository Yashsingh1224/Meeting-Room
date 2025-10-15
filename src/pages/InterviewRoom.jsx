import React, { useEffect, useRef, useState } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import dayjs from "dayjs";
import { MdMic, MdMicOff, MdVideocam, MdVideocamOff, MdCallEnd, MdScreenShare, MdStopScreenShare, MdChatBubble } from "react-icons/md";

// Helper hook to get URL query parameters
function useQuery() {
    const { search } = useLocation();
    return React.useMemo(() => new URLSearchParams(search), [search]);
}

const iceServers = {
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

// Host context menu for muting/disabling camera of other participants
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

// Component for a single video tile (for self or a peer)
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

// Component to display the main screen share video
const ScreenShareDisplay = ({ screenStream, sharerName, onStopSharing, isLocalSharing }) => {
    const videoRef = useRef(null);
    useEffect(() => {
        if (videoRef.current && screenStream) {
            videoRef.current.srcObject = screenStream;
            videoRef.current.play().catch(e => {
                console.log("Auto-play prevented:", e);
            });
        }
    }, [screenStream]);
    return (
        <div className="w-full h-full max-w-7xl mx-auto bg-black rounded-xl shadow-2xl overflow-hidden border-2 border-green-500">
            <div className="relative w-full h-full bg-black">
                <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black"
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

// Component for the slide-out chat panel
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

// Main Interview Room Component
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
    const [currentPage, setCurrentPage] = useState(1);
    const PARTICIPANTS_PER_PAGE = 4;
    let controlTimeout = useRef();

    const handleMouseMove = () => {
        setShowControls(true);
        clearTimeout(controlTimeout.current);
        controlTimeout.current = setTimeout(() => setShowControls(false), 3000);
    };

    useEffect(() => {
        if (screenSharer) {
            if (screenSharer.email === email && localScreenStreamRef.current) {
                setScreenStream(localScreenStreamRef.current);
            } else if (screenStreams.current[screenSharer.email]) {
                const remoteScreenStream = screenStreams.current[screenSharer.email];
                setScreenStream(remoteScreenStream);
            }
        } else {
            setScreenStream(null);
        }
    }, [screenSharer, email]);

    function renderCameraGrid() {
        const totalParticipants = Object.keys(peers).length + 1;
        const getGridClasses = () => {
            if (totalParticipants <= 2) return "grid grid-cols-1 sm:grid-cols-2 gap-4";
            if (totalParticipants <= 4) return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4";
            if (totalParticipants <= 6) return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4";
            return "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4";
        };
        return (
            <div className={getGridClasses()}>
                <VideoTile
                    streamRef={(node) => {
                        if (node && localStreamRef.current) {
                            node.srcObject = localStreamRef.current;
                        }
                    }}
                    name={`You (${role})`}
                    isMuted={true}
                    isCameraOff={isCameraOff}
                    showHostControls={false}
                    isScreenSharing={isSharingScreen}
                />
                {Object.entries(peers).map(([peerId, { name: peerName, role: peerRole, stream, isCameraOff }]) => (
                    <VideoTile
                        key={peerId}
                        streamRef={el => { if (el && stream) { el.srcObject = stream; } }}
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

    const peerList = Object.entries(peers);
    const totalPages = Math.ceil(peerList.length / PARTICIPANTS_PER_PAGE);
    const paginatedPeers = peerList.slice(
        (currentPage - 1) * PARTICIPANTS_PER_PAGE,
        currentPage * PARTICIPANTS_PER_PAGE
    );
    const nextPage = () => setCurrentPage(p => Math.min(p + 1, totalPages));
    const prevPage = () => setCurrentPage(p => Math.max(p - 1, 1));
    useEffect(() => {
        const newTotalPages = Math.ceil(Object.keys(peers).length / PARTICIPANTS_PER_PAGE);
        if (currentPage > newTotalPages && newTotalPages > 0) {
            setCurrentPage(newTotalPages);
        } else if (newTotalPages === 0) {
            setCurrentPage(1);
        }
    }, [peers, currentPage]);

    useEffect(() => {
        navigator.mediaDevices.getUserMedia({ video: true, audio: true })
            .then((stream) => {
                localStreamRef.current = stream;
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

    // --- All other existing functions and useEffect hooks remain the same ---
    const sendMessage = (message) => {
        if (websocketRef.current?.readyState === WebSocket.OPEN) {
            websocketRef.current.send(JSON.stringify(message));
        }
    };
    const createPeerConnection = (peerId, peerName, peerRole, polite) => {
        if (peerConnections.current[peerId]) {
            return;
        }
        const pc = new RTCPeerConnection(iceServers);
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach((track) => {
                pc.addTrack(track, localStreamRef.current);
            });
        }
        if (isSharingScreen && localScreenStreamRef.current) {
            const senders = [];
            localScreenStreamRef.current.getTracks().forEach((track) => {
                const sender = pc.addTrack(track, localScreenStreamRef.current);
                senders.push(sender);
            });
            if (!screenSendersRef.current[peerId]) {
                screenSendersRef.current[peerId] = [];
            }
            screenSendersRef.current[peerId].push(...senders);
        }
        pc.onicecandidate = (event) => {
            if (event.candidate) {
                sendMessage({
                    type: "ice-candidate",
                    targetId: peerId,
                    candidate: event.candidate,
                    senderId: email
                });
            }
        };
        pc.ontrack = (event) => {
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
                return;
            }
            if (isFirstStream) {
                remoteStreams.current[peerId][streamId] = stream;
                setPeers((prev) => ({
                    ...prev,
                    [peerId]: { ...(prev[peerId] || {}), stream: stream, isCameraOff: false }
                }));
            } else {
                screenStreams.current[peerId] = stream;
                setScreenStream(stream);
            }
        };
        pc.onconnectionstatechange = () => {
            if (["failed", "disconnected", "closed"].includes(pc.connectionState)) {
                closePeerConnection(peerId);
            }
        };
        pc.onnegotiationneeded = async () => {
            if (isNegotiating.current[peerId] || pc.signalingState !== "stable") {
                return;
            }
            isNegotiating.current[peerId] = true;
            try {
                if (!polite) {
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
                setTimeout(() => { isNegotiating.current[peerId] = false; }, 1000);
            }
        };
        peerConnections.current[peerId] = pc;
    };
    const closePeerConnection = (peerId) => {
        if (peerConnections.current[peerId]) {
            peerConnections.current[peerId].close();
            delete peerConnections.current[peerId];
        }
        if (remoteStreams.current[peerId]) delete remoteStreams.current[peerId];
        if (screenStreams.current[peerId]) {
            delete screenStreams.current[peerId];
            if (screenSharer?.email === peerId) {
                setScreenSharer(null);
                setScreenStream(null);
            }
        }
        setPeers((prev) => { const c = { ...prev }; delete c[peerId]; return c; });
    };
    const handleOffer = async (message) => {
        const { senderId, sdp, name: peerName, role: peerRole } = message;
        if (!peerConnections.current[senderId]) {
            createPeerConnection(senderId, peerName, peerRole, true);
        }
        try {
            const pc = peerConnections.current[senderId];
            await pc.setRemoteDescription(new window.RTCSessionDescription(sdp));
            const answer = await pc.createAnswer();
            await pc.setLocalDescription(answer);
            sendMessage({ type: "answer", targetId: senderId, sdp: pc.localDescription, senderId: email });
        } catch (err) {
            console.error("Error handling offer:", err);
        }
    };
    const handleAnswer = async (message) => {
        const { senderId, sdp } = message;
        const pc = peerConnections.current[senderId];
        if (!pc) return;
        try {
            await pc.setRemoteDescription(new RTCSessionDescription(sdp));
            isNegotiating.current[senderId] = false;
        } catch (err) {
            console.error("Error handling answer:", err);
        }
    };
    const handleIceCandidate = async (message) => {
        const { senderId, candidate } = message;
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
        setPeers((prev) => ({
            ...prev,
            [peerId]: {
                name: peerName || prev[peerId]?.name || "Unknown",
                role: peerRole || prev[peerId]?.role || "unknown",
                stream: prev[peerId]?.stream || null,
                isCameraOff: false
            }
        }));
    };
    const handlePeerJoined = (message) => {
        const { clientId, name: peerName, role: peerRole } = message;
        if (clientId === email) return;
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
        websocketRef.current.onopen = () => setStatus('Connected to server, waiting for peers...');
        websocketRef.current.onmessage = async (event) => {
            const message = JSON.parse(event.data);
            const { type, targetId } = message;
            switch (type) {
                case "room-info":
                    (message.peers || []).forEach(({ clientId, role, name: peerName }) => {
                        if (clientId !== email) {
                            setOrUpdatePeer(clientId, peerName, role);
                            if (!peerConnections.current[clientId]) {
                                const polite = email > clientId;
                                createPeerConnection(clientId, peerName, role, polite);
                            }
                        }
                    });
                    break;
                case "peer-joined": handlePeerJoined(message); break;
                case "offer": if (targetId === email) await handleOffer(message); break;
                case "answer": if (targetId === email) await handleAnswer(message); break;
                case "ice-candidate": if (targetId === email) await handleIceCandidate(message); break;
                case "peer-left": closePeerConnection(message.clientId); break;
                case "error":
                    console.error("WebSocket error:", message.message);
                    if (message.message === "Someone is already sharing their screen") {
                        alert("Someone is already sharing their screen.");
                    } else {
                        setStatus(`Error: ${message.message}`);
                    }
                    break;
                case "command":
                    if (message.action === "mute_self") {
                        localStreamRef.current?.getAudioTracks().forEach(t => t.enabled = false);
                        setIsSelfMuted(true);
                    }
                    if (message.action === "turn_off_camera_self") {
                        localStreamRef.current?.getVideoTracks().forEach(t => t.enabled = false);
                        setIsCameraOff(true);
                    }
                    break;
                case "chat-message": handleChatMessage(message); break;
                case "chat-history": handleChatHistory(message.history); break;
                case "screen-share-started":
                    setScreenSharer({ email: message.by, name: message.name, role: message.role });
                    break;
                case "screen-share-stopped":
                    if (screenStreams.current[message.by]) delete screenStreams.current[message.by];
                    if (screenSharer?.email === message.by) {
                        setScreenSharer(null);
                        setScreenStream(null);
                    }
                    if (isSharingScreen && message.by === email) {
                        localScreenStreamRef.current?.getTracks().forEach(track => track.stop());
                        localScreenStreamRef.current = null;
                        setIsSharingScreen(false);
                        Object.entries(peerConnections.current).forEach(([peerId, pc]) => {
                            if (screenSendersRef.current[peerId]) {
                                screenSendersRef.current[peerId].forEach(sender => {
                                    if (pc.getSenders().includes(sender)) pc.removeTrack(sender);
                                });
                            }
                        });
                        screenSendersRef.current = {};
                    }
                    break;
                default: break;
            }
        };
        websocketRef.current.onclose = () => setStatus('Connection closed.');
        websocketRef.current.onerror = (error) => { setStatus('Connection error.'); console.error("WebSocket error:", error); };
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
            const mediaStream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: "always" }, audio: false });
            localScreenStreamRef.current = mediaStream;
            setIsSharingScreen(true);
            setScreenStream(mediaStream);
            // **FIX**: Set yourself as the screen sharer in the local state
            setScreenSharer({ email: email, name: name, role: role });
            sendMessage({ type: "start-screen-share" });
            const newSenders = {};
            for (const [peerId, pc] of Object.entries(peerConnections.current)) {
                newSenders[peerId] = [];
                for (const track of mediaStream.getTracks()) {
                    const sender = pc.addTrack(track, mediaStream);
                    newSenders[peerId].push(sender);
                }
                try {
                    const offer = await pc.createOffer();
                    await pc.setLocalDescription(offer);
                    sendMessage({ type: "offer", targetId: peerId, sdp: pc.localDescription, senderId: email });
                } catch (err) {
                    console.error(`Failed to negotiate screen share with ${peerId}:`, err);
                }
            }
            screenSendersRef.current = newSenders;
            mediaStream.getVideoTracks()[0].onended = () => handleStopScreenShare();
        } catch (err) {
            if (err.name !== "NotAllowedError") alert("Failed to start screen sharing.");
            setIsSharingScreen(false);
        }
    };
    const handleStopScreenShare = () => {
        localScreenStreamRef.current?.getTracks().forEach(track => track.stop());
        localScreenStreamRef.current = null;
        setIsSharingScreen(false);
        setScreenSharer(null);
        setScreenStream(null);
        sendMessage({ type: "stop-screen-share" });
        Object.entries(peerConnections.current).forEach(([peerId, pc]) => {
            if (screenSendersRef.current[peerId]) {
                screenSendersRef.current[peerId].forEach(sender => {
                    if (pc.getSenders().includes(sender)) pc.removeTrack(sender);
                });
            }
        });
        screenSendersRef.current = {};
    };
    useEffect(() => {
        setStatus(Object.keys(peers).length > 0 ? "Connected" : "Connected to server, waiting for peers...");
    }, [peers]);

    return (
        <div className="h-screen w-screen bg-gray-900 text-white flex flex-col antialiased" onMouseMove={handleMouseMove}>
            <header className="absolute top-0 left-0 right-0 p-4 z-20 flex flex-wrap justify-between items-center gap-4">
                <span className="text-xl font-bold font-mono">Aagati</span>
                <span className="text-sm">Status: <span className="font-semibold">{status}</span></span>
                {screenSharer && (
                    <span className="text-sm text-green-400 flex items-center gap-2">
                        <MdScreenShare className="w-4 h-4" />
                        {screenSharer.name} is sharing screen
                    </span>
                )}
            </header>

            <main className="flex-1 flex flex-col pt-20 pb-24 overflow-hidden">
                {screenSharer ? (
                    <div className="flex flex-col lg:flex-row flex-1 min-h-0 gap-4 px-4">
                        <div className="flex-1 flex flex-col items-center justify-center min-h-0">
                            {screenStream ? (
                                <ScreenShareDisplay
                                    screenStream={screenStream}
                                    sharerName={screenSharer.name}
                                    onStopSharing={isSharingScreen ? handleStopScreenShare : null}
                                    isLocalSharing={isSharingScreen}
                                />
                            ) : (
                                <div className="w-full h-full max-w-6xl mx-auto bg-gray-800 border border-yellow-600 rounded-xl p-8 text-center flex flex-col justify-center items-center">
                                    <div className="flex items-center justify-center gap-3 mb-2">
                                        <MdScreenShare className="w-8 h-8 text-yellow-400" />
                                        <span className="text-xl font-semibold text-yellow-400">Screen Share in Progress</span>
                                    </div>
                                    <p className="text-yellow-200">{screenSharer.name} is sharing their screen</p>
                                    <p className="text-yellow-300 text-sm mt-2">Waiting for video stream to connect...</p>
                                </div>
                            )}
                        </div>

                        <div className="w-full lg:w-64 xl:w-72 flex-shrink-0 bg-gray-950/70 p-2 rounded-lg flex flex-col">
                            <h3 className="text-center font-bold mb-2 text-gray-300 text-sm">Participants ({Object.keys(peers).length + 1})</h3>
                            <div className="flex-1 space-y-2 overflow-y-auto pr-1">
                                <VideoTile
                                    streamRef={(node) => {
                                        if (node && localStreamRef.current) {
                                            node.srcObject = localStreamRef.current;
                                        }
                                    }}
                                    name={`You (${role})`}
                                    isMuted={true}
                                    isCameraOff={isCameraOff}
                                    isScreenSharing={isSharingScreen}
                                />
                                {paginatedPeers.map(([peerId, { name: peerName, role: peerRole, stream, isCameraOff }]) => (
                                    <VideoTile
                                        key={peerId}
                                        streamRef={el => { if (el && stream) { el.srcObject = stream; } }}
                                        name={peerName}
                                        isMuted={false}
                                        isCameraOff={isCameraOff}
                                        showHostControls={role === 'hr' && peerRole !== 'hr'}
                                        onHostMute={() => sendMessage({ type: 'control', action: 'mute_candidate', targetId: peerId })}
                                        onHostCameraOff={() => sendMessage({ type: 'control', action: 'turn_off_candidate_camera', targetId: peerId })}
                                        isScreenSharing={screenSharer && screenSharer.email === peerId}
                                    />
                                ))}
                            </div>
                            {totalPages > 1 && (
                                <div className="flex-shrink-0 flex justify-between items-center p-2 mt-2 border-t border-gray-700">
                                    <button onClick={prevPage} disabled={currentPage === 1} className="px-3 py-1 bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed">‹</button>
                                    <span className="text-sm font-mono">{currentPage} / {totalPages}</span>
                                    <button onClick={nextPage} disabled={currentPage === totalPages} className="px-3 py-1 bg-gray-700 rounded disabled:opacity-50 disabled:cursor-not-allowed">›</button>
                                </div>
                            )}
                        </div>

                    </div>
                ) : (
                    <div className="h-full overflow-y-auto px-4">
                        {renderCameraGrid()}
                    </div>
                )}
            </main>

            <footer className="fixed bottom-0 left-0 right-0 z-30 flex justify-center p-4 bg-transparent">
                <div className="bg-gray-800/80 backdrop-blur-sm rounded-full flex items-center gap-2 p-3 flex-wrap">
                    <button onClick={handleSelfMuteToggle} className={`p-3 rounded-full transition ${isSelfMuted ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-700 hover:bg-gray-600'}`} title={isSelfMuted ? 'Unmute' : 'Mute'}>
                        {isSelfMuted ? <MdMicOff className="w-6 h-6" /> : <MdMic className="w-6 h-6" />}
                    </button>
                    <button onClick={handleSelfCameraToggle} className={`p-3 rounded-full transition ${isCameraOff ? 'bg-red-600 hover:bg-red-500' : 'bg-gray-700 hover:bg-gray-600'}`} title={isCameraOff ? 'Turn on Camera' : 'Turn off Camera'}>
                        {isCameraOff ? <MdVideocamOff className="w-6 h-6" /> : <MdVideocam className="w-6 h-6" />}
                    </button>
                    <button
                        onClick={isSharingScreen ? handleStopScreenShare : handleStartScreenShare}
                        className={`p-3 rounded-full transition ${isSharingScreen ? "bg-red-600 hover:bg-red-500" : (screenSharer && !isSharingScreen) ? "bg-gray-500 cursor-not-allowed" : "bg-gray-700 hover:bg-gray-600"}`}
                        title={isSharingScreen ? "Stop Share" : (screenSharer && !isSharingScreen) ? "Someone else is sharing" : "Share Screen"}
                        disabled={screenSharer && !isSharingScreen}
                    >
                        {isSharingScreen ? <MdStopScreenShare className="w-6 h-6" /> : <MdScreenShare className="w-6 h-6" />}
                    </button>
                    <button onClick={handleEndCall} className="p-3 rounded-full bg-red-600 hover:bg-red-500 transition ml-4" title="End Call">
                        <MdCallEnd className="w-6 h-6" />
                    </button>
                </div>
            </footer>

            {!chatOpen && (
                <button onClick={() => setChatOpen(true)} className="fixed bottom-6 right-6 z-40 bg-blue-700 px-4 py-3 rounded-full shadow-lg flex items-center gap-2 text-white font-bold hover:bg-blue-800 active:scale-95 transition sm:bottom-8 sm:right-8">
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