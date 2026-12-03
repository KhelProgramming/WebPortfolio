import { Canvas } from "@react-three/fiber";
import { useEffect, useState } from "react";
import Experience from "./components/Experience";
import "./App.scss";

const CAMERA = { fov: 45, near: 0.001, far: 500, position: [-10, 7, 10] };
const PIXEL_RATIO = [1, 1.5];

function App() {
	const [isDarkMode, setDarkMode] = useState(false);
	const [view, setView] = useState("intro");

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

	useEffect(() => {
		const onKeyDown = (event) => {
			if (event.key === "Escape" && !event.defaultPrevented) back();
		};
		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, []);

	return (
		<div className="app-container">
			<nav className="scene-controls" aria-label="Scene controls">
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
			<main className="main-container" onClick={toggleDeskView}>
				<Canvas camera={CAMERA} dpr={PIXEL_RATIO} frameloop="demand">
					<Experience
						isDarkMode={isDarkMode}
						view={view}
						onIntroFinish={() => setView("room")}
						onViewChange={setView}
					/>
				</Canvas>
			</main>
		</div>
	);
}

export default App;
