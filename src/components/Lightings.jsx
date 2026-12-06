import { Suspense, useLayoutEffect, useRef } from "react";
import { Stars } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import CloudSystem from "./CloudSystem";

const STAR_COUNT = 2600;

function Lightings({ theme }) {
	const { lighting, atmosphere } = theme;
	const isNight = theme.id === "night";
	const stars = useRef(null);
	const getState = useThree((state) => state.get);

	useLayoutEffect(() => {
		// Both themes reuse a neutral reflection map generated before the first visible frame.
		const { gl, scene } = getState();
		const environment = new RoomEnvironment();
		const generator = new THREE.PMREMGenerator(gl);
		const reflections = generator.fromScene(environment, 0.04, 0.1, 100, { size: 128 });
		const previousEnvironment = scene.environment;
		environment.dispose();
		generator.dispose();
		scene.environment = reflections.texture;

		return () => {
			scene.environment = previousEnvironment;
			reflections.dispose();
		};
	}, [getState]);

	useLayoutEffect(() => {
		const { scene, invalidate } = getState();
		scene.environmentIntensity = lighting.envMapIntensity;
		stars.current.geometry.setDrawRange(0, isNight ? STAR_COUNT : 0);
		invalidate();
	}, [isNight, lighting.envMapIntensity, getState]);

	return (
		<>
			<color attach="background" args={[lighting.skyColor]} />
			<fog attach="fog" args={[atmosphere.fogColor, atmosphere.fogNear, atmosphere.fogFar]} />

			<Suspense fallback={null}>
				<CloudSystem theme={theme} material={THREE.MeshStandardMaterial} />
			</Suspense>
			<Stars ref={stars} radius={100} depth={60} count={STAR_COUNT} factor={4} saturation={0} fade speed={0.35} />

			<directionalLight position={[-5, 9, 6]} intensity={lighting.sunIntensity} color={lighting.sunColor} />
			<hemisphereLight intensity={lighting.ambientIntensity} color="#f4f7ff" groundColor="#757b85" />
			<pointLight
				position={[0.25, 4.7, -1.58]}
				intensity={lighting.deskLightIntensity}
				color="#ffc78c"
				distance={6}
				decay={2}
			/>
			<pointLight position={[2.03, 4.98, 1.18]} intensity={isNight ? 0.95 : 0} color="#ffc28c" distance={1.7} />
			<pointLight position={[0, -5, 0]} intensity={isNight ? 11 : 0} color={lighting.stripLightColor} distance={26} />
		</>
	);
}

export default Lightings;
