import { Suspense } from "react";
import { Environment, Stars } from "@react-three/drei";
import * as THREE from "three";
import CloudSystem from "./CloudSystem";

function Lightings({ theme }) {
	const { lighting, atmosphere } = theme;
	const isNight = theme.id === "night";

	return (
		<>
			<color attach="background" args={[lighting.skyColor]} />
			<fog attach="fog" args={[atmosphere.fogColor, atmosphere.fogNear, atmosphere.fogFar]} />

			<Suspense fallback={null}>
				<Environment preset={atmosphere.preset} environmentIntensity={lighting.envMapIntensity} />
			</Suspense>
			<Suspense fallback={null}>
				<CloudSystem theme={theme} material={THREE.MeshStandardMaterial} />
			</Suspense>
			{isNight && (
				<Stars radius={100} depth={60} count={2600} factor={4} saturation={0} fade speed={0.35} />
			)}

			<directionalLight position={[-5, 9, 6]} intensity={lighting.sunIntensity} color={lighting.sunColor} />
			<hemisphereLight intensity={lighting.ambientIntensity} color="#f4f7ff" groundColor="#766857" />
			<pointLight
				position={[1.8, 5, -1.2]}
				intensity={lighting.deskLightIntensity}
				color="#ffc78c"
				distance={6}
				decay={2}
			/>
			{isNight && (
				<pointLight position={[0, -5, 0]} intensity={11} color={lighting.stripLightColor} distance={26} />
			)}
		</>
	);
}

export default Lightings;
