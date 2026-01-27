import { Sky, Environment } from "@react-three/drei";

function Lightings() {
	return (
		<>
			{/* 1. THE SUN: A strong, warm directional light */}
			<directionalLight
				castShadow
				position={[5, 5, 5]} // X and Z control direction, Y controls height (lower = longer shadows)
				intensity={2.5} // Brightness
				color={"#ffaa33"} // Golden warm color
				shadow-mapSize={[1024, 1024]} // Sharper shadows
			/>

			{/* 2. THE SKY FILL: A subtle blue ambient light for the shadows */}
			<ambientLight
				intensity={0.3}
				color={"#b9d5ff"} // Light blue to mimic the sky
			/>

			{/* 3. ATMOSPHERE: Adds a realistic sky background */}
			<Sky
				sunPosition={[5, 1, 5]} // Match this loosely with your directional light
				turbidity={0.5} // How "hazy" the air is
				rayleigh={0.5} // How "blue" the sky is
				mieCoefficient={0.005} // Scattering of light
			/>

			{/* 4. REALISTIC REFLECTIONS (Optional but recommended) */}
			<Environment
				preset="park"
				blur={0.8}
				resolution={1024}
			/>
		</>
	);
}

export default Lightings;

