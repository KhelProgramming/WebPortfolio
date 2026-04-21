import { MotionPathControls } from '@react-three/drei';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

export default function CinematicCamera (){
	const focusPoint = useRef();
	const motionRef = useRef();

	const CAMERA_PATH = useMemo (() => [
		new THREE.CubicBezierCurve3(
			new THREE.Vector3(10, 4, 5),
			new THREE.Vector3(5, 2, 12),
			new THREE.Vector3(-5, 2, 12),
			new THREE.Vector3(-10, 4, 5)
		),
		new THREE.CubicBezierCurve3(
			new THREE.Vector3(-10, 4, 5),
			new THREE.Vector3(-5, 2, 12),
			new THREE.Vector3(5, 2, 12),
			new THREE.Vector3(10, 4, 5)
		)
	], []);

	useFrame((state, delta) => {
		if (motionRef.current) {
			const ANIMATION_SPEED = 0.05;
			
			motionRef.current.motion.current += delta * ANIMATION_SPEED;

			motionRef.current.motion.current %= 1;
		}
	});

	return (
		<group>
			<mesh
				ref={focusPoint}
				position={[0, 1.5, 0]}
				visible={false}
			>
				<boxGeometry args={[0.1, 0.1, 0.1]} />
			</mesh>

			<MotionPathControls
				ref={motionRef}
				focus={focusPoint}
				curves={CAMERA_PATH}
				damping={0}
				focusDamping={0}
				loop={true}
			/>
		</group>
	);
}
