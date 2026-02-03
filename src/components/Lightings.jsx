// src/components/Lightings.jsx
import { Sky, Environment } from "@react-three/drei";
import * as THREE from "three";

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

			{/* --- NIGHT MODE LOGIC --- */}
			{theme.id === "night" && (
				<>
					{/* A. MONITOR LIGHT GROUP (Moved Sky OUT of here) */}
					{/* Position: X=0 (Center), Y=2 (Up), Z=0.5 (Forward) */}
					<group
						position={[0.1, 0.005, -1]}
						rotation={[
							THREE.MathUtils.degToRad(-42.055), // X
							THREE.MathUtils.degToRad(20.484), // Y
							THREE.MathUtils.degToRad(7.162), // Z
						]}
					>
						<rectAreaLight
							width={2.5}
							height={0.1}
							intensity={50}
							color={"#ffddaa"}
						/>

						<spotLight
							castShadow
							intensity={100}
							angle={0.5}
							penumbra={1}
							color={"#ffddaa"}
							target-position={[0, 0, 0]}
						/>
					</group>

					{/* B. NIGHT SKY (Fixed: Moved outside the group) */}
					{/* You probably don't want a Sky at night if you have a dark background color, 
                        but if you do, keep it here. If not, delete this block. */}
					<Sky
						sunPosition={sunPositioning}
						turbidity={0.5}
						rayleigh={0.5}
					/>
				</>
			)}

			{/* --- DAY MODE SKY --- */}
			{theme.id === "day" && (
				<Sky
					sunPosition={sunPositioning}
					turbidity={0.5}
					rayleigh={0.5}
				/>
			)}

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
