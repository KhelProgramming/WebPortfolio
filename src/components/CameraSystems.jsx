import { MotionPathControls } from "@react-three/drei";
import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

// We now just have one Master Camera to rule them all!
export function MasterCameraSystem({ isZoomed, onIntroFinish }) {
	const motionRef = useRef(null);
	const targetRef = useRef(null);

	// Track if we are currently flying the intro
	const [introPlaying, setIntroPlaying] = useState(true);

	const UNIFIED_PATH = useMemo(
		() => [
			// 🎢 CURVE 1: The Intro (Runs from 0.0 to 0.5)
			new THREE.CubicBezierCurve3(
				new THREE.Vector3(10, 15, 10), // Sky Spawn
				new THREE.Vector3(5, 10, 15),
				new THREE.Vector3(0, 5, 15),
				new THREE.Vector3(-19, 7, 15), // Wide View (The Midpoint)
			),
			// 🎢 CURVE 2: The Zoom (Runs from 0.5 to 1.0)
			new THREE.CubicBezierCurve3(
				new THREE.Vector3(-19, 7, 15), // MUST exactly match the point above!
				new THREE.Vector3(-10, 8, 10),
				new THREE.Vector3(-5, 4, 5),
				new THREE.Vector3(0.25, 4.5, 0.5), // The Camera Stand (Monitor View)
			),
		],
		[],
	);

	useFrame((state, delta) => {
		if (!motionRef.current || !targetRef.current) return;

		const currentMotion = motionRef.current.motion.current;
		if (introPlaying) {
			if (currentMotion < 0.5) {
				motionRef.current.motion.current = Math.min(
					currentMotion + delta * 0.15,
					0.5,
				);
			} else {
				setIntroPlaying(false);
				if (onIntroFinish) onIntroFinish();
			}
		} else {
			const targetOffset = isZoomed ? 1.0 : 0.5;
			const transitionSpeed = isZoomed ? 4 : 1.0;
			motionRef.current.motion.current = THREE.MathUtils.damp(
				currentMotion,
				targetOffset,
				transitionSpeed,
				delta,
			);
		}

		// --- 2. HANDLE THE FOCUS ---
		if (currentMotion <= 0.5) {
			// During the intro, just stare peacefully at the desk center
			targetRef.current.position.set(0, 3, 0);
		} else {
			// During the zoom, slide the focus to the monitor!
			// We turn 0.5 -> 1.0 into a clean 0% to 100% percentage for the lerp
			const zoomProgress = (currentMotion - 0.5) * 2;

			const startFocus = { x: 0, y: 3, z: 0 }; // Desk Center
			const endFocus = { x: 0.25, y: 4.15, z: -0.5 }; // Staring right at the screen

			targetRef.current.position.x = THREE.MathUtils.lerp(
				startFocus.x,
				endFocus.x,
				zoomProgress,
			);
			targetRef.current.position.y = THREE.MathUtils.lerp(
				startFocus.y,
				endFocus.y,
				zoomProgress,
			);
			targetRef.current.position.z = THREE.MathUtils.lerp(
				startFocus.z,
				endFocus.z,
				zoomProgress,
			);
		}
	});

	return (
		<>
			{/* Initialize the target exactly at the desk center to prevent frame-1 glitches */}
			<mesh
				ref={targetRef}
				position={[0, 3, 0]}
				visible={false}
			>
				<boxGeometry args={[0.2, 0.2, 0.2]} />
				<meshBasicMaterial color="red" />
			</mesh>

			<MotionPathControls
				ref={motionRef}
				focus={targetRef}
				curves={UNIFIED_PATH}
				damping={0}
				focusDamping={0}
				loop={false}
				debug={false} // Keep this on so you can see the beautifully stitched double-track!
			/>
		</>
	);
}

