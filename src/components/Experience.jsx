import { useGLTF, OrbitControls, Center, useTexture } from "@react-three/drei";
import { useEffect } from "react";
import * as THREE from "three"; 

function Experience() {
	const { nodes } = useGLTF("../../public/models/RoomPortfolio.glb");

	const dayTexture = useTexture("../../public/images/Room_Day_FIXED.png");
	dayTexture.flipY = false;
	dayTexture.colorspace = THREE.SRGBColorSpace;

	(useEffect(() => {
		nodes.Scene.traverse((child) => {
			if (child.isMesh) {
				child.material = new THREE.MeshBasicMaterial({ map: dayTexture });
			}
		});
	}),
		[nodes, dayTexture]);

	return (
		<>
			<OrbitControls
				makeDefault
				minDistance={1}
				maxDistance={15}
				enablePan={false}
			/>
			<Center>
				<primitive object={nodes.Scene} />
			</Center>
		</>
	);
}

export default Experience;

