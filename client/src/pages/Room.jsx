import { useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { socket } from "../socket";

function Room() {
  const { roomId } = useParams();
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const peerConnection = useRef(null);
  const localStream = useRef(null);

  useEffect(() => {
    const start = async () => {
      // 1️⃣ Get camera + mic
      localStream.current = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      localVideoRef.current.srcObject = localStream.current;

      // 2️⃣ Create peer connection
      peerConnection.current = new RTCPeerConnection({
        iceServers: [
          {
            urls: "stun:stun.l.google.com:19302",
          },
        ],
      });

      // 3️⃣ Add tracks
      localStream.current.getTracks().forEach((track) => {
        peerConnection.current.addTrack(track, localStream.current);
      });

      // 4️⃣ When remote track arrives
      peerConnection.current.ontrack = (event) => {
        remoteVideoRef.current.srcObject = event.streams[0];
      };

      // 5️⃣ Send ICE candidates
      peerConnection.current.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit("ice-candidate", {
            roomId,
            candidate: event.candidate,
          });
        }
      };

      // Join socket room
      socket.emit("join-room", roomId);
    };

    start();

    // 🔹 When another user joins
    socket.on("user-joined", async () => {
      const offer = await peerConnection.current.createOffer();
      await peerConnection.current.setLocalDescription(offer);

      socket.emit("offer", { roomId, offer });
    });

    // 🔹 Receive offer
    socket.on("offer", async (offer) => {
      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      const answer = await peerConnection.current.createAnswer();
      await peerConnection.current.setLocalDescription(answer);

      socket.emit("answer", { roomId, answer });
    });

    // 🔹 Receive answer
    socket.on("answer", async (answer) => {
      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(answer)
      );
    });

    // 🔹 Receive ICE
    socket.on("ice-candidate", async (candidate) => {
      try {
        await peerConnection.current.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      } catch (error) {
        console.error("Error adding ICE candidate", error);
      }
    });

  }, [roomId]);

  return (
    <div>
      <h2>Room: {roomId}</h2>

      <h3>Local Video</h3>
      <video ref={localVideoRef} autoPlay playsInline muted width="300" />

      <h3>Remote Video</h3>
      <video ref={remoteVideoRef} autoPlay playsInline width="300" />
    </div>
  );
}

export default Room;