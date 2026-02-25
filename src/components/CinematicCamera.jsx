import { MotionPathControls } from "@react-three/drei";
import { useRef } from "react";
import { useThree } from "@react-three/fiber";

export default function CinematicCamera() {
	// We create a target for the camera to look at (The center of your desk)
	const focusPoint = useRef();
	const { viewport } = useThree();

	return (
		<group>
			{/* The invisible target the camera will track */}
			<mesh
				ref={focusPoint}
				position={[0, 1.5, 0]}
				visible={false}
			>
				<boxGeometry args={[0.1, 0.1, 0.1]} />
			</mesh>

			<MotionPathControls
				focus={focusPoint} // Camera always looks at the desk
				damping={0.2} // Smooths out the movement physics
				focusDamping={0.15} // Smooths out the rotation/lookAt
				loop={true} // Set to false if this is just an "Intro"
				offset={0} // Start at the beginning of the path
			>
				{/* A "U" shaped curve wrapping around the front of the room.
                   Coordinates: [X, Y, Z] 
                   Room center is roughly 0,0,0
                */}
				<cubicBezierCurve3
					v0={[10, 4, 5]} // START: High up on the Right (Binary Engine side)
					v1={[5, 2, 12]} // CONTROL 1: Swooping down towards front-right
					v2={[-5, 2, 12]} // CONTROL 2: Swooping across to front-left
					v3={[-10, 4, 5]} // END: High up on the Left
				/>
				{/* Add a second curve to loop it back seamlessly if loop={true}
                   (This curve goes from Left back to Right)
                */}
				<cubicBezierCurve3
					v0={[-10, 4, 5]}
					v1={[-5, 6, 8]}
					v2={[5, 6, 8]}
					v3={[10, 4, 5]}
				/>
			</MotionPathControls>
		</group>
	);
}

