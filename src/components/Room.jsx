import { useGLTF, useTexture } from "@react-three/drei";
import { useEffect } from "react";
import * as THREE from "three";

function Room({ theme }) {
	const { nodes } = useGLTF("../../public/models/Portfolio7.glb");
	const Texture = useTexture({
		baked: "../../public/images/TUNAY.png",
	});

	Texture.baked.flipY = false;
	Texture.baked.colorspace = THREE.SRGBColorSpace;

	useEffect(() => {
		nodes.Scene.traverse((child) => {
			if (child.isMesh) {
				//console.log("Found mesh name:", child.name);
				const childName = child.name.toLowerCase();

				if (childName.includes("khel") && !childName.includes("wall_desk")) {
					child.material = new THREE.MeshStandardMaterial({
						color: theme.colors.neonGlow,
						emissive: theme.colors.neonGlow,
						emissiveIntensity: theme.colors.neonIntensity,
						roughness: 0.2,
						toneMapped: false,
					});
					return;
				}

				if (childName.includes("desk_book")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#654321",
						roughness: 0.3,
					});
					return;
				}

				if (childName.includes("photo")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#231709",
						roughness: 1,
					});
					return;
				}

				if (childName.includes("book_1")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#8B0000",
						roughness: 1,
					});
					return;
				}

				if (childName.includes("book_4")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#1A237E",
						roughness: 1,
					});
					return;
				}

				if (childName.includes("book_3") || childName.includes("book_2")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#FFFFFF",
						roughness: 1,
					});
					return;
				}

				if (childName.includes("book_5")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#F9A825",
						roughness: 1,
					});
					return;
				}

				if (childName.includes("book_7")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#D84315",
						roughness: 1,
					});
					return;
				}

				if (childName.includes("book_8")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#006064",
						roughness: 1,
					});
					return;
				}

				if (childName.includes("light_switch")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#FFFFFF",
						roughness: 0.3,
					});
					return;
				}

				if (childName.includes("red_cup")) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#8B0000",
						roughness: 0.3,
					});
					return;
				}

				if (
					childName.includes("hanging_desk") ||
					childName.includes("hanging_photo")
				) {
					child.material = new THREE.MeshStandardMaterial({
						color: "#111111",
						roughness: 0.2,
					});
					return;
				}

				child.material = new THREE.MeshStandardMaterial({
					map: Texture.baked,
					roughness: 0.4,
				});

				if (
					childName.includes("brown_floor001") ||
					childName.includes("wooden_wall") ||
					childName.includes("wall_desk_khel")
				) {
					child.material.roughness = 0.1;
					child.material.envMapIntensity = 1;
					child.material.color.set("#ffa54f");
				}

				if (childName.includes("office_chair")) {
					child.material.roughness = 0.3;
					child.material.metalness = 0.8;
					child.material.color.set("#1a1a1a");
				}

				if (childName.includes("green_wall")) {
					child.material.color.set("#8A9A5B");
				}

				if (childName.includes("bean_bag")) {
					child.material.color.set("#1a1a1a");
					child.material.roughness = 1.0;
				}
			}
		});
	}, [nodes, Texture]);

	return <primitive object={nodes.Scene} />;
}

export default Room;
