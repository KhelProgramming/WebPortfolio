import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Experience from "./components/Experience";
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
	const [isSceneReady, setSceneReady] = useState(false);
	const [isDesktopReady, setDesktopReady] = useState(false);
	const [desktopWaitExpired, setDesktopWaitExpired] = useState(false);
	const [monitorElement] = useState(() => document.createElement("div"));
	const monitorLayer = useRef(null);
	const desktopFrame = useRef(null);
	const deskReady = useRef(false);
	const openedByHover = useRef(false);
	const lastHoverPoint = useRef(null);
	const isLoading = !isSceneReady || (!isDesktopReady && !desktopWaitExpired);
	const cameraView = isLoading ? "loading" : view;
	const isRoom = cameraView === "room";
	const isDesk = cameraView === "desk";
	const isMonitor = cameraView === "monitor";

	useEffect(() => {
		const desktopOrigin = new URL(MINIOS_URL, window.location.href).origin;
		const onMessage = (event) => {
			if (event.source === desktopFrame.current?.contentWindow && event.origin === desktopOrigin && event.data === "minios:ready") {
				setDesktopReady(true);
			}
		};
		window.addEventListener("message", onMessage);
		return () => window.removeEventListener("message", onMessage);
	}, []);

	useEffect(() => {
		if (!isSceneReady || isDesktopReady) return;
		const timeout = window.setTimeout(() => setDesktopWaitExpired(true), DESKTOP_WAIT_MS);
		return () => window.clearTimeout(timeout);
	}, [isSceneReady, isDesktopReady]);

	function toggleDeskView(event) {
		if (event.button !== 0 || event.target.closest("button")) return;

		setView((current) => {
			if (current === "room") return "desk";
			if (current === "desk") return "room";
			return current;
		});
	}

	function back() {
		setView((current) => {
			if (current === "monitor") return "desk";
			if (current === "desk") return "room";
			return current;
		});
	}

	function enterMonitor(isHover) {
		openedByHover.current = isHover;
		deskReady.current = false;
		setView("monitor");
	}

	function handleScreenClick(event) {
		if (isRoom) {
			deskReady.current = false;
			lastHoverPoint.current = null;
			setView("desk");
		} else if (event.nativeEvent.pointerType === "mouse" && event.detail > 0) {
			setView("room");
		} else {
			enterMonitor(false);
		}
	}

	function handleScreenMove(event) {
		if (event.pointerType !== "mouse") return;
		const previous = lastHoverPoint.current;
		lastHoverPoint.current = { x: event.clientX, y: event.clientY };
		if (!deskReady.current || (previous?.x === event.clientX && previous?.y === event.clientY)) return;
		enterMonitor(true);
	}

	function handleScreenLeave(event) {
		if (!isMonitor || !openedByHover.current || event.pointerType !== "mouse") return;
		openedByHover.current = false;
		lastHoverPoint.current = { x: event.clientX, y: event.clientY };
		setView("desk");
	}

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
		<div className="app-container">
			<nav className="scene-controls" aria-label="Scene controls" hidden={isLoading}>
				{(view === "desk" || view === "monitor") && (
					<button type="button" className="scene-button camera-back" onClick={back}>
						{view === "monitor" ? "Back to desk" : "Back to room"}
					</button>
				)}
				<button
					type="button"
					className="scene-button theme-switch"
					role="switch"
					aria-label="Night mode"
					aria-checked={isDarkMode}
					onClick={() => setDarkMode((current) => !current)}
				>
					<span className="theme-indicator" aria-hidden="true" />
					{isDarkMode ? "Night" : "Day"}
				</button>
			</nav>
			<main className="main-container" aria-busy={isLoading} onClick={toggleDeskView}>
				<Canvas camera={CAMERA} dpr={PIXEL_RATIO} frameloop="demand">
					<Suspense fallback={null}>
						<Experience
							isDarkMode={isDarkMode}
							view={cameraView}
							monitorElement={monitorElement}
							monitorLayer={monitorLayer}
							deskReady={deskReady}
							onSceneReady={() => setSceneReady(true)}
							onIntroFinish={() => setView("room")}
						/>
					</Suspense>
				</Canvas>
				<div className="monitor-layer" ref={monitorLayer} />
				{createPortal(
					<div className="monitor-screen" onPointerLeave={handleScreenLeave}>
						<iframe
							ref={desktopFrame}
							src={MINIOS_URL}
							title="MiniOs desktop"
							onLoad={handleDesktopLoad}
							tabIndex={isDesktopReady && isMonitor ? 0 : -1}
							inert={!isDesktopReady || !isMonitor}
							data-ready={isDesktopReady}
							data-interactive={isMonitor}
						/>
						{(isRoom || isDesk) && (
							<button
								type="button"
								className="monitor-hit-area"
								aria-label={isRoom ? "Zoom to desk" : "Focus monitor"}
								onPointerMove={isDesk ? handleScreenMove : undefined}
								onClick={handleScreenClick}
							/>
						)}
						{isMonitor && desktopWaitExpired && !isDesktopReady && (
							<div className="monitor-fallback" role="status">
								<p>MiniOs is taking longer than expected.</p>
								<a className="scene-button" href={MINIOS_URL} target="_blank" rel="noreferrer">Open MiniOs</a>
							</div>
						)}
					</div>,
					monitorElement,
				)}
			</main>
			<div className="scene-loader" data-ready={!isLoading} aria-hidden={!isLoading}>
				<div className="scene-loader__status" role="status">
					<span className="scene-loader__light" aria-hidden="true" />
					<span>Loading the room</span>
				</div>
			</div>
		</div>
	);
}

export default App;
