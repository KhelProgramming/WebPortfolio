import { CameraControls } from "@react-three/drei";
import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export default function CameraManager() {
	const controlsRef = useRef();

	useFrame((state) => {
		if (!controlsRef.current) return;

		const t = state.clock.getElapsedTime();

		// ✅ 1. SLOWER FREQUENCY
		// Changing 0.3 to 0.03 makes the oscillation 10x slower.
		const rotationProgress = (Math.sin(t * 0.3) + 1) / 2;

		// ✅ 2. 45-DEGREE AMPLITUDE
		// Math.PI / 4 is 45 degrees.
		const targetAzimuth = THREE.MathUtils.lerp(
			0,
			-Math.PI / 4,
			rotationProgress,
		);

		// ✅ 3. DIRECT UPDATE
		controlsRef.current.azimuthAngle = targetAzimuth;
	});

	return (
		<CameraControls
			ref={controlsRef}
			makeDefault
			minDistance={8}
			maxDistance={12}
			enablePan={false}
			enableZoom={false}
			// Lock the vertical height for a clean look
			minPolarAngle={Math.PI / 2.2}
			maxPolarAngle={Math.PI / 2.2}
		/>
	);
}
