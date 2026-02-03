// src/components/Lightings.jsx
import { Sky, Environment } from "@react-three/drei";

function Lightings({ theme }) {
	const sunPositioning = theme.id === "day" ? [5, 1, 5] : [5, -10, 5];
	return (
		<>
			<directionalLight
				castShadow
				position={[5, 5, 5]}
				intensity={theme.lighting.sunIntensity}
				color={theme.lighting.sunColor}
				shadow-mapSize={[1024, 1024]}
			/>

			<ambientLight
				intensity={theme.lighting.ambientIntensity}
				color={"#b9d5ff"}
			/>

			<Sky
				sunPosition={sunPositioning}
				turbidity={0.5}
				rayleigh={0.5}
				mieCoefficient={0.005}
			/>
			<Environment
				preset="park"
				blur={0.8}
				resolution={1024}
				background={false}
				environmentIntensity={theme.id === "day" ? 1 : 0.5}
			/>
		</>
	);
}

export default Lightings;
