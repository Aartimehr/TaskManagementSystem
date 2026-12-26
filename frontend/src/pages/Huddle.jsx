import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api';

// STUN lets browsers find each other. Some office and mobile networks also need a TURN server.
const iceServers = import.meta.env.VITE_ICE_SERVERS
  ? JSON.parse(import.meta.env.VITE_ICE_SERVERS)
  : [{ urls: 'stun:stun.l.google.com:19302' }];

// Waits for network addresses to be gathered, so one message carries everything.
const gathered = (pc) => new Promise((resolve) => {
  if (pc.iceGatheringState === 'complete') return resolve();
  const timer = setTimeout(resolve, 3000);
  pc.addEventListener('icegatheringstatechange', () => {
    if (pc.iceGatheringState === 'complete') {
      clearTimeout(timer);
      resolve();
    }
  });
});

const Audio = ({ stream }) => {
  const ref = useRef(null);
  useEffect(() => { ref.current.srcObject = stream; }, [stream]);
  return <audio ref={ref} autoPlay />;
};

const Huddle = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [title, setTitle] = useState('Voice huddle');
  const [people, setPeople] = useState([]);
  const [streams, setStreams] = useState({});
  const [states, setStates] = useState({});
  const [muted, setMuted] = useState(false);
  const [error, setError] = useState(() => (navigator.mediaDevices ? '' : 'Voice needs a secure (https) address or localhost.'));
  const mic = useRef(null);
  const mutedRef = useRef(false);

  useEffect(() => {
    let stopped = false;
    let timer;
    const peerId = crypto.randomUUID();
    const connections = new Map();

    const drop = (other) => {
      connections.get(other)?.close();
      connections.delete(other);
    };

    const connect = (other) => {
      drop(other);
      const pc = new RTCPeerConnection({ iceServers });
      connections.set(other, pc);
      mic.current.getTracks().forEach((track) => pc.addTrack(track, mic.current));
      pc.ontrack = (e) => setStreams((s) => ({ ...s, [other]: e.streams[0] }));
      pc.onconnectionstatechange = () => {
        setStates((s) => ({ ...s, [other]: pc.connectionState }));
        if (pc.connectionState === 'failed') drop(other); // retried on the next check
      };
      return pc;
    };

    const send = async (to, pc) => {
      await gathered(pc);
      const { type, sdp } = pc.localDescription;
      await api.post(`/meetings/${id}/huddle/signal`, { from: peerId, to, data: { type, sdp } });
    };

    const tick = async () => {
      try {
        const { data } = await api.post(`/meetings/${id}/huddle/poll`, { peerId, muted: mutedRef.current });
        if (stopped) return;
        setError('');
        setTitle(data.title);
        setPeople(data.peers);

        const present = new Set(data.peers.map((p) => p.peerId));
        [...connections.keys()].filter((other) => !present.has(other)).forEach(drop);

        for (const { from, data: description } of data.signals) {
          if (description.type === 'offer') {
            const pc = connect(from);
            await pc.setRemoteDescription(description);
            await pc.setLocalDescription(await pc.createAnswer());
            await send(from, pc);
          } else {
            const pc = connections.get(from);
            if (pc?.signalingState === 'have-local-offer') await pc.setRemoteDescription(description);
          }
        }

        // Of each pair, the lower id makes the call, so both never call at once.
        for (const { peerId: other } of data.peers) {
          if (peerId < other && !connections.has(other)) {
            const pc = connect(other);
            await pc.setLocalDescription(await pc.createOffer());
            await send(other, pc);
          }
        }
      } catch (err) {
        if (!stopped) setError(errorMessage(err, 'Connection problem'));
      }
      if (!stopped) timer = setTimeout(tick, 1500);
    };

    navigator.mediaDevices?.getUserMedia({ audio: true, video: false })
      .then((stream) => {
        if (stopped) return stream.getTracks().forEach((t) => t.stop());
        mic.current = stream;
        stream.getAudioTracks().forEach((t) => { t.enabled = !mutedRef.current; });
        return tick();
      })
      .catch(() => setError('Allow microphone access to join the huddle.'));

    return () => {
      stopped = true;
      clearTimeout(timer);
      connections.forEach((pc) => pc.close());
      mic.current?.getTracks().forEach((t) => t.stop());
      mic.current = null;
      api.post(`/meetings/${id}/huddle/leave`, { peerId }).catch(() => {});
    };
  }, [id]);

  const toggleMute = () => {
    mutedRef.current = !muted;
    mic.current?.getAudioTracks().forEach((t) => { t.enabled = muted; });
    setMuted(!muted);
  };

  return (
    <div className="panel narrow center">
      <h1>🎧 {title}</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <ul className="people">
        <li><strong>You</strong><span className="tag">{muted ? 'Muted' : 'Mic on'}</span></li>
        {people.map((p) => (
          <li key={p.peerId}>
            <strong>{p.name}</strong>
            <span className="tag">{states[p.peerId] === 'connected' ? (p.muted ? 'Muted' : 'Connected') : 'Connecting…'}</span>
            {streams[p.peerId] && <Audio stream={streams[p.peerId]} />}
          </li>
        ))}
      </ul>
      {people.length === 0 && <p className="muted">Waiting for others to join…</p>}
      <button className="btn ghost" aria-pressed={muted} onClick={toggleMute}>{muted ? 'Unmute' : 'Mute'}</button>
      <button className="btn danger" onClick={() => navigate('/meetings')}>Leave huddle</button>
    </div>
  );
};

export default Huddle;
