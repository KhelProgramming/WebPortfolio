// We import the 'Canvas' - this is our "window" into the 3D world.
import { Canvas } from "@react-three/fiber";
import Experience from "./components/Experience";
import { useState } from "react";
//import { DarkModeSwitch } from "react-toggle-dark-mode";
import Switch from "react-switch";
import "./App.scss";

function App() {
	const [isDarkMode, setDarkMode] = useState(false);

	const toggleTheme = (checked) => {
		setDarkMode(checked);
	};

	return (
		<div className="app-container">
			<nav className="button-container">
				<Switch
					onChange={toggleTheme}
					checked={isDarkMode}
					offColor="#87CEEB" // Sky Blue for Day
					onColor="#2c3e50" // Dark Blue for Night
					checkedIcon={
						<div
							style={{
								display: "flex",
								justifyContent: "center",
								alignItems: "center",
								height: "100%",
								fontSize: 15,
							}}
						>
							🌙
						</div>
					}
					uncheckedIcon={
						<div
							style={{
								display: "flex",
								justifyContent: "center",
								alignItems: "center",
								height: "100%",
								fontSize: 15,
							}}
						>
							☀️
						</div>
					}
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
