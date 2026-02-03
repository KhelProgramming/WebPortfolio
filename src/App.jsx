// We import the 'Canvas' - this is our "window" into the 3D world.
import { Canvas } from "@react-three/fiber";
// We import our own component (we will create this file next!)
import Experience from "./components/Experience";
import { useState } from "react";
import { DarkModeSwitch } from "react-toggle-dark-mode";
// We import SASS for styling
import "./App.scss";

function App() {
	const [isDarkMode, setDarkMode] = useState(false);

	return (
		// The Canvas component sets up the Scene, Camera, and Renderer for us.
		// In Vanilla JS, you'd have to write 50 lines of code just for this!
		<div className="app-container">
			<nav className="button-container">
				<DarkModeSwitch
					checked={isDarkMode}
					onChange={setDarkMode}
					size={40}
				/>
			</nav>
			<main className="main-container">
				<Canvas
					camera={{
						fov: 45, // Field of View: How "wide" the camera lens is
						near: 0.001, // Don't render things closer than 0.1 units
						far: 200, // Don't render things further than 200 units
						position: [-10, 5.5, 7], // [X, Y, Z] coordinates for the camera
					}}
				>
					{/* We put our Experience component inside the Canvas */}
					<Experience isDarkMode={isDarkMode} />
				</Canvas>
			</main>
		</div>
	);
}

export default App;
