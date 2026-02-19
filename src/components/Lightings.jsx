import { Environment, Stars } from "@react-three/drei";
import CloudSystem from "./CloudSystem";
import { useMemo } from "react";
import * as THREE from "three";

function Lightings({ theme }) {
	const isNight = theme.id === "night";

	return (
		<>
			<group visible={!isNight}>
				<Environment
					preset="park"
					blur={0.8}
				/>
			</group>
			<group visible={isNight}>
				<Environment
					preset="night"
					blur={0.8}
				/>
			</group>

			<color
				attach="background"
				args={[theme.lighting.skyColor]}
			/>
			<fog
				attach="fog"
				args={[theme.atmosphere.fogColor, 20, 150]}
			/>

			<CloudSystem
				theme={theme}
				material={THREE.MeshStandardMaterial}
			/>

			<group visible={isNight}>
				<Stars
					radius={100}
					depth={60}
					count={4000}
					factor={5}
					saturation={0}
					fade
					speed={0.5}
				/>
				<pointLight
					position={[0, -5, 0]}
					intensity={15}
					color={theme.lighting.stripLightColor}
					distance={30}
				/>
			</group>

			<directionalLight
				position={[-30, 35, -20]}
				intensity={isNight ? 0 : theme.lighting.sunIntensity}
				color={theme.lighting.sunColor}
				castShadow
			/>
			<hemisphereLight
				intensity={isNight ? 0.05 : theme.lighting.ambientIntensity}
				color="#ffffff"
				groundColor="#b9d5ff"
			/>
		</>
	);
}

export default Lightings;
