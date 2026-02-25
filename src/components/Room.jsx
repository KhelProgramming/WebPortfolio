import { useGLTF } from "@react-three/drei";
import { useEffect, useMemo } from "react";
import * as THREE from "three";

function Room({ theme }) {
	const { nodes } = useGLTF("../../public/models/Portfolio15.glb");

	// Memoize materials so they aren't recreated on every frame
	const materials = useMemo(
		() => ({
			khelNeon: new THREE.MeshStandardMaterial({
				color: theme.colors.neonGlow,
				emissive: theme.colors.neonGlow,
				emissiveIntensity: theme.colors.neonIntensity,
				toneMapped: false,
			}),
			blueStrip: new THREE.MeshStandardMaterial({
				color: [0, 2, 10],
				emissive: theme.lighting.stripLightColor,
				emissiveIntensity: theme.colors.neonIntensity,
				toneMapped: false,
				polygonOffset: true,
				polygonOffsetFactor: -1, // Negative pushes it towards the camera
				polygonOffsetUnits: -1,
			}),
			houseFloor: new THREE.MeshStandardMaterial({
				color: "#2F2215",
				roughness: 0.8,
				metalness: 0.1,
			}),
		}),
		[theme],
	);

	useEffect(() => {
		nodes.Scene.traverse((child) => {
			if (child.isMesh) {
				const childName = child.name.toLowerCase();

				if (childName.includes("khel") && !childName.includes("wall_desk")) {
					child.material = materials.khelNeon;
				} else if (childName.includes("strip_lights")) {
					child.material = materials.blueStrip;
					child.material.polygonOffset = true;
					child.material.polygonOffsetFactor = -1; // Negative values pull it toward the camera
					child.material.polygonOffsetUnits = -1;
				} else if (childName.includes("house_floor")) {
					child.material = materials.houseFloor;
				} else if (childName.includes("monitor_screen")) {
					child.material.emissiveIntensity = 0.4;
					child.material.polygonOffset = true;
					child.material.polygonOffsetFactor = -1; // Negative values pull it toward the camera
					child.material.polygonOffsetUnits = -1;
				}
			}
		});
	}, [nodes, materials]);

	return <primitive object={nodes.Scene} />;
}

export default Room;
