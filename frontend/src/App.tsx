import { useState } from "react";

function App() {
  const [status, setStatus] = useState("unknown");

  async function checkServer() {
    const response = await fetch(`${import.meta.env.VITE_API_URL}/health`);
    const data = await response.json();
    setStatus(data.status);
  }

  return (
    <div>
      <h1>Belot score</h1>
      <button onClick={checkServer}>Check server</button>
      <p>Server: {status}</p>
    </div>
  );
}

export default App;