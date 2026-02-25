import { MotionPathControls } from "@react-three/drei";
import { useState, useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export default function IntroCinematics({ onEnd }) {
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

	useEffect(() => {
		if (pathOffset === 1 && onEnd) {
			onEnd();
		}
	}, [pathOffset, onEnd]);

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

export function InteractiveCinematics({ isZoomed }) {
	const motionRef = useRef(null);

	// 🎯 1. Create a reference for our invisible target
	const targetRef = useRef(null);

	const ZOOM_PATH = useMemo(
		() => [
			new THREE.CubicBezierCurve3(
				new THREE.Vector3(-15, 7, 15),
				new THREE.Vector3(-10, 8, 10),
				new THREE.Vector3(-5, 4, 5),
				// [END] Where the camera BODY stops.
				// Pushed Z to 2 so it steps slightly back from the screen.
				new THREE.Vector3(0.75, 4, 0),
			),
		],
		[],
	);

	useFrame((state, delta) => {
		if (motionRef.current) {
			const targetOffset = isZoomed ? 1 : 0;
			const currentProgress = motionRef.current.motion.current;

			// Move the camera smoothly
			motionRef.current.motion.current = THREE.MathUtils.damp(
				currentProgress,
				targetOffset,
				4,
				delta,
			);

			// 🎯 2. Move the target smoothly!
			if (targetRef.current) {
				// When progress is 0, it looks here (Wide View)
				const startFocus = { x: 0, y: 3, z: 0 };

				// When progress is 1, it looks here (Zoomed View - The Monitor!)
				// You will need to tweak these numbers to perfectly match your monitor
				const endFocus = { x: 0.75, y: 4, z: 0 };

				// Lerp slides the invisible box between the two points based on zoom progress
				targetRef.current.position.x = THREE.MathUtils.lerp(
					startFocus.x,
					endFocus.x,
					currentProgress,
				);
				targetRef.current.position.y = THREE.MathUtils.lerp(
					startFocus.y,
					endFocus.y,
					currentProgress,
				);
				targetRef.current.position.z = THREE.MathUtils.lerp(
					startFocus.z,
					endFocus.z,
					currentProgress,
				);
			}
		}
	});

	return (
		<>
			{/* 🎯 3. Our invisible target mesh */}
			<mesh
				ref={targetRef}
				visible={false}
			>
				<boxGeometry args={[0.2, 0.2, 0.2]} />
			</mesh>

			<MotionPathControls
				ref={motionRef}
				focus={targetRef} // 🎯 4. Tell the camera to stare at the moving box
				curves={ZOOM_PATH}
				damping={0}
				focusDamping={0} // Turn this to 0 so the camera locks perfectly onto the target
				loop={false}
				debug={false}
			/>
		</>
	);
}
