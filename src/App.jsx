import { Canvas } from "@react-three/fiber";
import { Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import CloudIntro from "./components/CloudIntro";
import Experience from "./components/Experience";
import useRoomSound from "./useRoomSound";
import "./App.scss";

const CAMERA = { fov: 45, near: 0.05, far: 500, position: [-10, 7, 10] };
const PIXEL_RATIO = [1, 1.5];
const DESKTOP_WAIT_MS = 8000;
const MINIOS_URL = import.meta.env.VITE_MINIOS_URL || (
  import.meta.env.DEV ? "http://localhost:5173/" : `${import.meta.env.BASE_URL}desktop/`
);

function App() {
  const [isDarkMode, setDarkMode] = useState(false);
  const [view, setView] = useState("intro");
  const [entryState, setEntryState] = useState("waiting");
  const [isIntroTextVisible, setIntroTextVisible] = useState(false);
  const [isSceneReady, setSceneReady] = useState(false);
  const [isDesktopReady, setDesktopReady] = useState(false);
  const [isDesktopMediaReady, setDesktopMediaReady] = useState(false);
  const [isMonitorPowered, setMonitorPowered] = useState(true);
  const [desktopSession, setDesktopSession] = useState(0);
  const [desktopWaitExpired, setDesktopWaitExpired] = useState(false);
  const [monitorElement] = useState(() => document.createElement("div"));
  const monitorLayer = useRef(null);
  const desktopFrame = useRef(null);
  const monitorControl = useRef(null);
  const deskReady = useRef(false);
  const returnToDeskOnMouseLeave = useRef(false);
  const lastHoverPoint = useRef(null);
  const main = useRef(null);
  const introElapsed = useRef(0);
  const isDesktopBootReady = isDesktopReady && isDesktopMediaReady;
  const isLoading = !isSceneReady || (desktopSession === 0 && !isDesktopBootReady && !desktopWaitExpired);
  const hasEntered = !isLoading && entryState === "ready";
  const cameraView = !hasEntered ? "loading" : view === "landing" ? "room" : view;
  const roomSound = useRoomSound(isDarkMode, cameraView);
  const isRoom = cameraView === "room";
  const isRevealingRoom = cameraView === "intro" && isIntroTextVisible;
  const showIntro = cameraView === "loading" || cameraView === "intro";
  const isDesk = cameraView === "desk";
  const isMonitor = cameraView === "monitor";

  useEffect(() => {
    const desktopOrigin = new URL(MINIOS_URL, window.location.href).origin;
    const onMessage = (event) => {
      if (event.source !== desktopFrame.current?.contentWindow || event.origin !== desktopOrigin) return;
      if (event.data === "minios:ready") {
        setDesktopReady(true);
      }
	  if (event.data === "minios:media-ready") {
        setDesktopMediaReady(true);
      }
      if (event.data === "minios:powered-off") {
        returnToDeskOnMouseLeave.current = false;
        lastHoverPoint.current = null;
        setMonitorPowered(false);
        setView((current) => current === "monitor" ? "desk" : current);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  useEffect(() => {
    if (!isMonitorPowered && isDesk) monitorControl.current?.focus({ preventScroll: true });
  }, [isMonitorPowered, isDesk]);

  useEffect(() => {
    if (!isSceneReady || (desktopSession === 0 ? isDesktopBootReady : isDesktopReady)) return;
    const timeout = window.setTimeout(() => setDesktopWaitExpired(true), DESKTOP_WAIT_MS);
    return () => window.clearTimeout(timeout);
  }, [desktopSession, isDesktopBootReady, isDesktopReady, isSceneReady]);

  const showControls = !showIntro;
  const revealIntroText = useCallback(() => setIntroTextVisible(true), []);
  const finishIntro = useCallback(() => setView("landing"), []);

  useEffect(() => {
    if (showControls) main.current?.focus({ preventScroll: true });
  }, [showControls]);

  function enterRoom() {
    if (entryState !== "waiting") return;
    void roomSound.start();
    setEntryState("ready");
  }

  function handleRoomClick(event) {
    if (event.button !== 0 || (!isRoom && !isDesk)) return;
    event.stopPropagation();
    if (isRoom) enterDesk();
    else back();
  }

  function enterDesk() {
    deskReady.current = false;
    lastHoverPoint.current = null;
    roomSound.play("chair");
    setView("desk");
  }

  function back() {
    setView((current) => {
      if (current === "monitor") return "desk";
      if (current === "desk") return "room";
      return current;
    });
  }

  function enterMonitor(returnOnMouseLeave) {
    returnToDeskOnMouseLeave.current = returnOnMouseLeave;
    deskReady.current = false;
    roomSound.play("monitor");
    setView("monitor");
  }

  function handleScreenClick(event) {
    const isMouseClick = event.nativeEvent.pointerType === "mouse" && event.detail > 0;

    if (isRoom) {
      enterDesk();
    } else if (!isMonitorPowered) {
      setDesktopWaitExpired(false);
      setDesktopReady(false);
      setDesktopSession((current) => current + 1);
      setMonitorPowered(true);
      enterMonitor(isMouseClick);
    } else if (isMouseClick) {
      setView("room");
    } else {
      enterMonitor(false);
    }
  }

  function handleScreenMove(event) {
    if (!isMonitorPowered || event.pointerType !== "mouse") return;
    const previous = lastHoverPoint.current;
    lastHoverPoint.current = { x: event.clientX, y: event.clientY };
    if (!deskReady.current || (previous?.x === event.clientX && previous?.y === event.clientY)) return;
    enterMonitor(true);
  }

  const handleScreenLeave = useCallback((event) => {
    if (!isMonitor || !returnToDeskOnMouseLeave.current || event.pointerType !== "mouse" || document.fullscreenElement) return;
    returnToDeskOnMouseLeave.current = false;
    lastHoverPoint.current = { x: event.clientX, y: event.clientY };
    setView("desk");
  }, [isMonitor]);

  useLayoutEffect(() => {
    if (!isMonitor || !returnToDeskOnMouseLeave.current) return;

    function handlePointerOutside(event) {
      const { left, right, top, bottom } = monitorElement.getBoundingClientRect();
      const { clientX, clientY } = event;
      if (clientX < left || clientX > right || clientY < top || clientY > bottom) {
        handleScreenLeave(event);
      }
    }

    // Removing the monitor hit area during zoom can swallow pointerleave.
    window.addEventListener("pointermove", handlePointerOutside, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerOutside);
  }, [handleScreenLeave, isMonitor, monitorElement]);

  function handleDesktopLoad({ currentTarget }) {
    // A same-origin desktop can also be validated directly after navigation.
    if (currentTarget.contentDocument?.querySelector('main[aria-label="MiniOs desktop"]')) {
      setDesktopReady(true);
    }
  }

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !event.defaultPrevented) back();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      className="app-container"
      data-theme={isDarkMode ? "night" : "day"}
      data-view={cameraView}
      data-room-landing={isRevealingRoom || view === "landing"}
    >
      <nav
        className="journal-controls"
        aria-label="Room settings"
        hidden={!showControls && !isRevealingRoom}
        inert={!showControls}
      >
        {(isDesk || isMonitor) && (
          <button type="button" className="journal-control journal-control--back" onClick={back}>
            {isMonitor ? "Back to desk" : "Back to room"}
          </button>
        )}
        <div className="journal-settings">
          <button
            type="button"
            className="journal-control"
            role="switch"
            aria-label="Night mode"
            aria-checked={isDarkMode}
            onClick={() => {
              roomSound.play("page");
              setDarkMode((current) => !current);
            }}
          >
            {isDarkMode ? "Daylight" : "After hours"}
          </button>
          {roomSound.isSupported && (
            <button
              type="button"
              className="journal-control"
              aria-label="Room audio"
              aria-pressed={roomSound.isEnabled}
              onClick={roomSound.toggle}
            >
              {roomSound.isEnabled ? "Room audio on" : "Room audio off"}
            </button>
          )}
        </div>
      </nav>
      {(isRoom || isRevealingRoom) && (
        <header className="journal-title">
          <p className="journal-title__name">Michael Rey Belga</p>
          <h1>Between deadlines</h1>
          <p className="journal-title__details">Computer Science student<br />Software &amp; computer vision</p>
        </header>
      )}
      {(isRoom || isDesk || isRevealingRoom) && (
        <aside className="journal-note" aria-live="polite">
          <div className="journal-note__entry" key={`${isDesk ? "desk" : "room"}-${isDarkMode}`}>
            <p className="journal-note__line">
              {isDesk ? "My cat sleeps through all of it." : isDarkMode
                ? "After hours, I can follow an idea a little further."
                : "There’s a deadline on the board and a little daylight left."}
            </p>
            <p className="journal-note__guide" id="room-guide">
              <span className="journal-hint--pointer">
                {isDesk ? isMonitorPowered ? "Hover over the monitor to look closer." : "Click the screen to power it on." : "Click the room to take a seat."}
              </span>
              <span className="journal-hint--touch">
                {isDesk ? isMonitorPowered ? "Tap the monitor to look closer." : "Tap the screen to power it on." : "Tap the room to take a seat."}
              </span>
            </p>
          </div>
        </aside>
      )}
      <main
        className="main-container"
        ref={main}
        tabIndex={-1}
        inert={!showControls}
        aria-busy={isLoading}
        aria-describedby={isRoom || isDesk ? "room-guide" : undefined}
      >
        <Canvas camera={CAMERA} dpr={PIXEL_RATIO} frameloop="demand" shadows="percentage">
          {showIntro && (
            <CloudIntro
              flying={hasEntered}
              elapsedRef={introElapsed}
              onReveal={revealIntroText}
              onFinish={finishIntro}
            />
          )}
          <Suspense fallback={null}>
            <Experience
              isDarkMode={isDarkMode}
              view={cameraView}
              monitorElement={monitorElement}
              monitorLayer={monitorLayer}
              deskReady={deskReady}
              onSceneReady={() => setSceneReady(true)}
              introElapsed={introElapsed}
              onRoomClick={handleRoomClick}
            />
          </Suspense>
        </Canvas>
        <div className="monitor-layer" ref={monitorLayer} />
        {createPortal(
          <div className="monitor-screen" data-powered={isMonitorPowered} onPointerLeave={handleScreenLeave}>
            <iframe
              key={desktopSession}
              ref={desktopFrame}
              src={MINIOS_URL}
              title="MiniOs desktop"
              onLoad={handleDesktopLoad}
              allowFullScreen
              tabIndex={isMonitorPowered && isDesktopReady && isMonitor ? 0 : -1}
              inert={!isMonitorPowered || !isDesktopReady || !isMonitor}
              data-ready={isMonitorPowered && isDesktopReady}
              data-interactive={isMonitorPowered && isMonitor}
            />
            {(isRoom || isDesk) && (
              <button
                type="button"
                ref={monitorControl}
                className="monitor-hit-area"
                aria-label={isRoom ? "Zoom to desk" : isMonitorPowered ? "Focus monitor" : "Power on monitor"}
                onPointerMove={isDesk ? handleScreenMove : undefined}
                onClick={handleScreenClick}
              />
            )}
            {isMonitor && desktopWaitExpired && !isDesktopReady && (
              <div className="monitor-fallback" role="status">
                <p>MiniOs is taking longer than expected.</p>
                <a className="journal-control" href={MINIOS_URL} target="_blank" rel="noreferrer">Open MiniOs</a>
              </div>
            )}
          </div>,
          monitorElement,
        )}
      </main>
      <div className="scene-loader" data-entered={hasEntered} inert={hasEntered} aria-hidden={hasEntered}>
        <div className="scene-loader__cover">
          <div className="scene-loader__copy">
            <p className="scene-loader__author">Michael Rey Belga</p>
            <h1>Between<br />deadlines</h1>
            <p className="scene-loader__note">A room for schoolwork and the hours I make for myself.</p>
            <button type="button" className="scene-loader__enter" onClick={enterRoom} disabled={entryState !== "waiting"}>
              <span>{entryState === "waiting" ? "Enter the room" : "Opening the room"}</span>
              <span aria-hidden="true">→</span>
            </button>
            <p className="scene-loader__status" role="status">
               {!isSceneReady ? "Loading the room…" : isLoading ? "Preparing MiniOS images…" : roomSound.isSupported && roomSound.isEnabled ? "Sound plays as you enter" : "Ready to enter"}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
