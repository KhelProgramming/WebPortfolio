import { MotionPathControls } from "@react-three/drei";
import { useState, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function IntroCinematics() {
	const FOCUS_POINT = [0, 3, 0];

	const ANIMATION_SPEED = 0.15;

	const CAMERA_PATH = useMemo(
		() => [
			new THREE.CubicBezierCurve3(
				new THREE.Vector3(10, 15, 10),
				new THREE.Vector3(5, 10, 15),
				new THREE.Vector3(0, 5, 15),
				new THREE.Vector3(-15, 7, 15),
			),
		],
		[],
	);

	const [pathOffset, setPathOffset] = useState(0);

	useFrame((state, delta) => {
		if (pathOffset < 1) {
			setPathOffset((prev) => Math.min(prev + delta * ANIMATION_SPEED, 1));
		}
	});

	return (
		<MotionPathControls
			focus={FOCUS_POINT}
			offset={pathOffset}
			damping={0.2}
			debug={false}
			curves={CAMERA_PATH}
			loop={false}
		/>
	);
}

export default IntroCinematics;

