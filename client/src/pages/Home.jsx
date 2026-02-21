import { useNavigate } from "react-router-dom";

function Home() {
  const navigate = useNavigate();

  const createRoom = async () => {
    const res = await fetch("http://localhost:5000/api/create-room", {
      method: "POST",
    });

    const data = await res.json();
    navigate(`/room/${data.roomId}`);
  };

  return (
    <div style={{ padding: 50 }}>
      <h1>Meet Clone</h1>
      <button onClick={createRoom}>Create Meeting</button>
    </div>
  );
}

export default Home;