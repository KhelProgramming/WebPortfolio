import { useGLTF, useTexture } from "@react-three/drei";
import { useEffect } from "react";
import * as THREE from "three";

function Room() {
	const { nodes } = useGLTF("../../public/models/Portfolio5.glb");
	const Texture = useTexture("../../public/images/TUNAY.png");

	Texture.flipY = false;
	Texture.colorspace = THREE.SRGBColorSpace;

	useEffect(() => {
		nodes.Scene.traverse((child) => {
			if (child.isMesh) {
				console.log("Found mesh name:", child.name);
				child.material = new THREE.MeshStandardMaterial({ map: Texture });
			}
		});
	}, [nodes, Texture]);

	return <primitive object={nodes.Scene} />;
}

export default Room;

