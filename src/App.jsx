// this is our 'window' into the 3D world.
import { Canvas } from "@react-three/fiber";
import Experience from "./components/Experience";
import "./App.scss";

function App() {
	return (
		<div id="canvas-container">
			<Canvas
				camera={{
					fov: 45,
					near: 0.1,
					far: 200,
					position: [3, 2, 6], // coordinates in 3D space (x, y, z)
				}}
			>
				<Experience />
			</Canvas>
		</div>
	);
}

export default App;
