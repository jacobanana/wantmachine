import React, { useState, useEffect, useRef } from "react";
import { Plus, ExternalLink, Power, Activity, Cpu, X } from "lucide-react";

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [picking, setPicking] = useState(false);
  const [pickedId, setPickedId] = useState(null);
  const [shakeEnabled, setShakeEnabled] = useState(false);
  const [shakePermissionNeeded, setShakePermissionNeeded] = useState(false);
  const [toast, setToast] = useState(null);
  const [vuLevel, setVuLevel] = useState(0);

  const lastShakeRef = useRef(0);
  const lastAccelRef = useRef({ x: 0, y: 0, z: 0, set: false });
  const itemsRef = useRef(items);
  const pickingRef = useRef(picking);

  useEffect(() => { itemsRef.current = items; }, [items]);
  useEffect(() => { pickingRef.current = picking; }, [picking]);

  useEffect(() => {
    (async () => {
      try {
        const result = await window.storage.get("wishlist:items");
        if (result?.value) setItems(JSON.parse(result.value));
      } catch (e) { /* none */ }
      setLoaded(true);
    })();
  }, []);

  useEffect(() => {
    if (!loaded) return;
    (async () => {
      try { await window.storage.set("wishlist:items", JSON.stringify(items)); }
      catch (e) { console.error(e); }
    })();
  }, [items, loaded]);

  useEffect(() => {
    const id = setInterval(() => {
      setVuLevel(picking ? 0.7 + Math.random() * 0.3 : 0.1 + Math.random() * 0.25);
    }, picking ? 80 : 400);
    return () => clearInterval(id);
  }, [picking]);

  useEffect(() => {
    if (typeof DeviceMotionEvent !== "undefined" &&
        typeof DeviceMotionEvent.requestPermission === "function") {
      setShakePermissionNeeded(true);
    } else if (typeof DeviceMotionEvent !== "undefined") {
      setShakeEnabled(true);
    }
  }, []);

  useEffect(() => {
    if (!shakeEnabled) return;
    const handler = (e) => {
      const acc = e.accelerationIncludingGravity || e.acceleration;
      if (!acc) return;
      const { x = 0, y = 0, z = 0 } = acc;
      const last = lastAccelRef.current;
      if (!last.set) { lastAccelRef.current = { x, y, z, set: true }; return; }
      const delta = Math.abs(x - last.x) + Math.abs(y - last.y) + Math.abs(z - last.z);
      lastAccelRef.current = { x, y, z, set: true };
      const now = Date.now();
      if (delta > 30 && now - lastShakeRef.current > 1500) {
        lastShakeRef.current = now;
        if (!pickingRef.current && itemsRef.current.length > 0) pickRandom();
      }
    };
    window.addEventListener("devicemotion", handler);
    return () => window.removeEventListener("devicemotion", handler);
  }, [shakeEnabled]);

  const enableShake = async () => {
    try {
      const res = await DeviceMotionEvent.requestPermission();
      if (res === "granted") {
        setShakeEnabled(true);
        setShakePermissionNeeded(false);
        showToast("MOTION.SENSOR :: ARMED");
      } else {
        showToast("ERR :: PERMISSION DENIED");
      }
    } catch (e) {
      showToast("ERR :: SENSOR UNAVAILABLE");
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2400);
  };

  const normalizeUrl = (raw) => {
    const t = raw.trim();
    if (!t) return "";
    return /^https?:\/\//i.test(t) ? t : "https://" + t;
  };

  const addItem = () => {
    if (!name.trim() || !url.trim()) return;
    const newItem = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name: name.trim(),
      url: normalizeUrl(url),
      added: Date.now(),
    };
    setItems([newItem, ...items]);
    setName("");
    setUrl("");
  };

  const removeItem = (id) => setItems(items.filter(i => i.id !== id));

  const pickRandom = () => {
    const list = itemsRef.current;
    if (list.length === 0) return;
    setPicking(true);
    let cycles = 0;
    const total = 18 + Math.floor(Math.random() * 6);
    const interval = setInterval(() => {
      const idx = Math.floor(Math.random() * list.length);
      setPickedId(list[idx].id);
      cycles++;
      if (cycles >= total) {
        clearInterval(interval);
        const finalIdx = Math.floor(Math.random() * list.length);
        const chosen = list[finalIdx];
        setPickedId(chosen.id);
        setTimeout(() => {
          window.open(chosen.url, "_blank", "noopener,noreferrer");
          setItems(prev => prev.filter(i => i.id !== chosen.id));
          setPicking(false);
          setPickedId(null);
          showToast(`OUTPUT :: ${chosen.name.toUpperCase()}`);
        }, 800);
      }
    }, 75);
  };

  const handleKey = (e) => { if (e.key === "Enter") addItem(); };

  const vuBars = Array.from({ length: 12 }, (_, i) => {
    const threshold = (i + 1) / 12;
    const active = vuLevel >= threshold;
    let color = "#22d3a0";
    if (i >= 8) color = "#facc15";
    if (i >= 10) color = "#ef4444";
    return { active, color };
  });

  return (
    <div className="min-h-screen w-full" style={{
      background: "#0a0a0b",
      backgroundImage: `
        radial-gradient(circle at 20% 0%, rgba(34, 211, 160, 0.06) 0%, transparent 50%),
        radial-gradient(circle at 80% 100%, rgba(250, 204, 21, 0.04) 0%, transparent 50%),
        linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)
      `,
      backgroundSize: "100% 100%, 100% 100%, 24px 24px, 24px 24px",
      fontFamily: "'JetBrains Mono', monospace",
      color: "#e5e5e5",
    }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;700;800&family=Space+Grotesk:wght@500;700&display=swap" />

      <style>{`
        @keyframes scanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes blink-led {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0.3; }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 0 0 rgba(34, 211, 160, 0.6), 0 0 20px rgba(34, 211, 160, 0.4); }
          50% { box-shadow: 0 0 0 8px rgba(34, 211, 160, 0), 0 0 30px rgba(34, 211, 160, 0.6); }
        }
        @keyframes glitch {
          0%, 100% { transform: translate(0); }
          20% { transform: translate(-1px, 1px); }
          40% { transform: translate(1px, -1px); }
          60% { transform: translate(-1px, -1px); }
          80% { transform: translate(1px, 1px); }
        }
        @keyframes slide-in {
          from { opacity: 0; transform: translateX(-8px); }
          to { opacity: 1; transform: translateX(0); }
        }
        @keyframes flicker {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.85; }
        }
        .scanline-overlay::before {
          content: "";
          position: fixed;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(180deg, transparent 0%, rgba(34, 211, 160, 0.04) 50%, transparent 100%);
          height: 100px;
          animation: scanline 8s linear infinite;
          z-index: 1;
        }
        .led { animation: blink-led 1.4s steps(1) infinite; }
        .item-enter { animation: slide-in 0.3s ease-out backwards; }
        .picking-glow { animation: pulse-glow 0.8s infinite; }
        .picked-flicker { animation: flicker 0.15s infinite, glitch 0.2s infinite; }
        input::placeholder { color: #4a4a52; }
        .neon-text {
          color: #22d3a0;
          text-shadow: 0 0 8px rgba(34, 211, 160, 0.5), 0 0 16px rgba(34, 211, 160, 0.3);
        }
        .amber-text {
          color: #facc15;
          text-shadow: 0 0 6px rgba(250, 204, 21, 0.4);
        }
        .panel {
          background: linear-gradient(180deg, #131316 0%, #0e0e10 100%);
          border: 1px solid #1f1f24;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.04), 0 4px 12px rgba(0,0,0,0.4);
        }
        .screw {
          width: 8px; height: 8px;
          background: radial-gradient(circle at 30% 30%, #2a2a30, #0a0a0b);
          border-radius: 50%;
          border: 1px solid #050506;
          position: relative;
        }
        .screw::after {
          content: "";
          position: absolute;
          inset: 0;
          margin: auto;
          width: 4px; height: 1px;
          background: #050506;
          top: 50%;
          transform: translateY(-50%) rotate(45deg);
        }
      `}</style>

      <div className="scanline-overlay max-w-xl mx-auto px-5 pt-8 pb-32 relative" style={{ zIndex: 2 }}>

        {/* Module header bar */}
        <div className="panel rounded-md px-4 py-2.5 mb-4 flex items-center justify-between" style={{ position: "relative" }}>
          <div className="flex gap-2 absolute top-0 left-0 p-1.5">
            <div className="screw"></div>
          </div>
          <div className="flex gap-2 absolute top-0 right-0 p-1.5">
            <div className="screw"></div>
          </div>

          <div className="flex items-center gap-3 ml-3">
            <div className="led w-2 h-2 rounded-full" style={{
              background: "#22d3a0",
              boxShadow: "0 0 8px #22d3a0",
            }}></div>
            <span className="text-[10px] tracking-[0.2em] font-bold" style={{ color: "#6b6b75" }}>
              MOD-001
            </span>
          </div>

          <div className="flex items-end gap-[2px] mr-3">
            {vuBars.map((bar, i) => (
              <div key={i} style={{
                width: 3,
                height: 4 + i * 0.8,
                background: bar.active ? bar.color : "#1f1f24",
                boxShadow: bar.active ? `0 0 4px ${bar.color}` : "none",
                transition: "background 0.05s",
              }} />
            ))}
          </div>
        </div>

        {/* Hero title */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] tracking-[0.3em]" style={{ color: "#4a4a52" }}>[01]</span>
            <div className="flex-1 h-px" style={{ background: "linear-gradient(90deg, #1f1f24, transparent)" }}></div>
            <span className="text-[10px] tracking-[0.3em] amber-text">
              {String(items.length).padStart(3, "0")} ITEMS
            </span>
          </div>
          <h1 style={{
            fontFamily: "'Space Grotesk', sans-serif",
            fontWeight: 700,
            fontSize: "2.75rem",
            lineHeight: 0.95,
            letterSpacing: "-0.04em",
            color: "#fafafa",
          }}>
            wantmachine<span className="neon-text">_</span>
          </h1>
          <p className="mt-2 text-[11px] tracking-wider" style={{ color: "#6b6b75" }}>
            // RANDOM_SAMPLER · {shakeEnabled ? "SHAKE_TO_FIRE" : "TAP_TO_FIRE"} · v0.2.6
          </p>
        </div>

        {/* Input panel */}
        <div className="panel rounded-md p-4 mb-5 relative">
          <div className="absolute -top-2 left-3 px-2 text-[9px] tracking-[0.25em] font-bold" style={{
            background: "#0a0a0b",
            color: "#22d3a0",
          }}>
            ◆ INPUT
          </div>

          <div className="mb-2.5">
            <div className="text-[9px] tracking-[0.2em] mb-1" style={{ color: "#6b6b75" }}>
              CH.01 / NAME
            </div>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={handleKey}
              placeholder="moog matriarch..."
              className="w-full px-3 py-2 outline-none text-sm"
              style={{
                background: "#050506",
                border: "1px solid #1f1f24",
                color: "#22d3a0",
                fontFamily: "'JetBrains Mono', monospace",
                borderRadius: 2,
              }}
            />
          </div>

          <div className="mb-3">
            <div className="text-[9px] tracking-[0.2em] mb-1" style={{ color: "#6b6b75" }}>
              CH.02 / URL
            </div>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={handleKey}
              placeholder="https://..."
              className="w-full px-3 py-2 outline-none text-sm"
              style={{
                background: "#050506",
                border: "1px solid #1f1f24",
                color: "#22d3a0",
                fontFamily: "'JetBrains Mono', monospace",
                borderRadius: 2,
              }}
            />
          </div>

          <button
            onClick={addItem}
            disabled={!name.trim() || !url.trim()}
            className="w-full py-2.5 text-xs font-bold tracking-[0.2em] flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-30"
            style={{
              background: "#22d3a0",
              color: "#0a0a0b",
              borderRadius: 2,
              boxShadow: "0 0 12px rgba(34, 211, 160, 0.3)",
            }}
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={3} /> COMMIT
          </button>
        </div>

        {shakePermissionNeeded && (
          <button
            onClick={enableShake}
            className="w-full mb-4 py-2.5 text-[11px] tracking-[0.2em] font-bold flex items-center justify-center gap-2 transition-all active:scale-[0.98]"
            style={{
              background: "transparent",
              color: "#facc15",
              border: "1px dashed #facc15",
              borderRadius: 2,
            }}
          >
            <Power className="w-3.5 h-3.5" /> ARM_MOTION_SENSOR
          </button>
        )}

        {/* List header */}
        <div className="flex items-center gap-2 mb-2 mt-6">
          <span className="text-[10px] tracking-[0.3em]" style={{ color: "#4a4a52" }}>[02]</span>
          <span className="text-[10px] tracking-[0.3em]" style={{ color: "#6b6b75" }}>SEQUENCE</span>
          <div className="flex-1 h-px" style={{ background: "linear-gradient(90deg, #1f1f24, transparent)" }}></div>
        </div>

        {!loaded ? (
          <div className="text-center text-[10px] tracking-[0.3em] py-8" style={{ color: "#4a4a52" }}>
            <span className="led inline-block">▮</span> LOADING...
          </div>
        ) : items.length === 0 ? (
          <div className="panel rounded-md py-10 px-4 text-center">
            <Cpu className="w-6 h-6 mx-auto mb-3" style={{ color: "#2a2a30" }} />
            <p className="text-[11px] tracking-[0.25em]" style={{ color: "#4a4a52" }}>
              EMPTY_BUFFER
            </p>
            <p className="text-[10px] tracking-wider mt-1.5" style={{ color: "#3a3a42" }}>
              load samples to begin
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            {items.map((item, i) => {
              const isPicked = pickedId === item.id;
              return (
                <div
                  key={item.id}
                  className={`item-enter rounded-sm px-3 py-2.5 flex items-center gap-3 transition-all ${isPicked ? "picked-flicker" : ""}`}
                  style={{
                    background: isPicked ? "rgba(34, 211, 160, 0.12)" : "#101013",
                    border: `1px solid ${isPicked ? "#22d3a0" : "#1a1a1f"}`,
                    boxShadow: isPicked ? "0 0 16px rgba(34, 211, 160, 0.4), inset 0 0 12px rgba(34, 211, 160, 0.1)" : "none",
                    animationDelay: `${i * 30}ms`,
                  }}
                >
                  <div className="text-[10px] tracking-wider font-bold" style={{
                    color: isPicked ? "#22d3a0" : "#4a4a52",
                    minWidth: 22,
                  }}>
                    {String(i + 1).padStart(2, "0")}
                  </div>

                  <div className="w-1.5 h-1.5 rounded-full" style={{
                    background: isPicked ? "#22d3a0" : "#2a2a30",
                    boxShadow: isPicked ? "0 0 6px #22d3a0" : "none",
                  }}></div>

                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium truncate" style={{
                      color: isPicked ? "#22d3a0" : "#e5e5e5",
                      fontFamily: "'JetBrains Mono', monospace",
                    }}>
                      {item.name}
                    </div>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[10px] tracking-wider truncate block hover:underline"
                      style={{ color: isPicked ? "#facc15" : "#4a4a52" }}
                    >
                      → {item.url.replace(/^https?:\/\//, "")}
                    </a>
                  </div>

                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 transition-all active:scale-90"
                    style={{ color: "#6b6b75" }}
                    aria-label="Open"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    onClick={() => removeItem(item.id)}
                    className="p-1.5 transition-all active:scale-90"
                    style={{ color: "#6b6b75" }}
                    aria-label="Remove"
                    disabled={picking}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating trigger */}
      {items.length > 0 && (
        <div className="fixed bottom-0 left-0 right-0 pointer-events-none pb-5 px-5" style={{ zIndex: 10 }}>
          <div className="max-w-xl mx-auto flex justify-center">
            <button
              onClick={pickRandom}
              disabled={picking}
              className={`pointer-events-auto px-7 py-3.5 text-xs font-bold tracking-[0.25em] flex items-center gap-3 transition-all active:scale-[0.97] ${picking ? "picking-glow" : ""}`}
              style={{
                background: picking ? "#22d3a0" : "#0e0e10",
                color: picking ? "#0a0a0b" : "#22d3a0",
                border: `1px solid #22d3a0`,
                borderRadius: 2,
                boxShadow: picking ? "0 0 24px rgba(34, 211, 160, 0.5)" : "0 0 16px rgba(34, 211, 160, 0.2), 0 8px 24px rgba(0,0,0,0.6)",
                fontFamily: "'JetBrains Mono', monospace",
              }}
            >
              <Activity className="w-3.5 h-3.5" strokeWidth={2.5} />
              {picking ? "SAMPLING..." : (shakeEnabled ? "SHAKE / TRIGGER" : "TRIGGER")}
              <div className="flex gap-0.5">
                <div className="w-1 h-1 rounded-full led" style={{ background: picking ? "#0a0a0b" : "#22d3a0", animationDelay: "0s" }}></div>
                <div className="w-1 h-1 rounded-full led" style={{ background: picking ? "#0a0a0b" : "#22d3a0", animationDelay: "0.4s" }}></div>
                <div className="w-1 h-1 rounded-full led" style={{ background: picking ? "#0a0a0b" : "#22d3a0", animationDelay: "0.8s" }}></div>
              </div>
            </button>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 px-3.5 py-2 text-[10px] tracking-[0.25em] font-bold item-enter" style={{
          background: "#0e0e10",
          color: "#22d3a0",
          border: "1px solid #22d3a0",
          borderRadius: 2,
          boxShadow: "0 0 16px rgba(34, 211, 160, 0.3)",
          zIndex: 100,
          fontFamily: "'JetBrains Mono', monospace",
        }}>
          ▶ {toast}
        </div>
      )}
    </div>
  );
}
