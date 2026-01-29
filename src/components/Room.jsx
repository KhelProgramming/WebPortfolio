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
				child.material = new THREE.MeshStandardMaterial({
					map: Texture,
					roughness: 0.4,
				});

				const childName = child.name.toLowerCase();
				if (
					childName.includes("brown_floor001") ||
					childName.includes("wooden_wall")
				) {
					child.material.roughness = 0.1;
					child.material.envMapIntensity = 1;
					child.material.color.set("#ffa54f");
				}

				if (childName.includes("khel")) {
					child.material.roughness = 0.3;
					child.material.metalness = 0.8;
				}

				if (childName.includes("office_chair")) {
					child.material.roughness = 0.3;
					child.material.metalness = 0.8;
				}
			}
		});
	}, [nodes, Texture]);

	return <primitive object={nodes.Scene} />;
}

export default Room;
