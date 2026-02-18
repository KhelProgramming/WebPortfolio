import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Environment, Cloud, Clouds, Stars } from "@react-three/drei";
import * as THREE from "three";

function Lightings({ theme }) {
	const isNight = theme.id === "night";
	const cloudGroupRef = useRef();
 
	useFrame((state) => {
		if (cloudGroupRef.current) {
			// Constant orbital drift for atmospheric life
			cloudGroupRef.current.rotation.y += 0.0002;
		}
	});

	return (
		<>
			<group visible={false}>
				<Stars
					radius={1}
					count={1}
				/>
				<Environment preset="night" />
			</group>
			{/* 1. ATMOSPHERE & FOG */}
			<color
				attach="background"
				args={[isNight ? "#020205" : "#1a81f7"]}
			/>
			{/* Fog is the secret sauce for edge-blending */}
			<fog
				attach="fog"
				args={[isNight ? "#020205" : "#a5d8ff", 20, 150]}
			/>

			<Environment
				preset={isNight ? "night" : "park"}
				blur={0.8}
			/>

			{/* 2. CLOUD SYSTEM (Physical Occlusion Enabled) */}
			<group ref={cloudGroupRef}>
				<Clouds material={THREE.MeshStandardMaterial}>
					{Array.from({ length: isNight ? 25 : 45 }).map((_, i) => (
						<Cloud
							key={i}
							onBeforeRender={(gl, scene, camera, geometry) => {
								geometry.computeBoundingSphere();
							}}
							position={[
								(Math.random() - 0.5) * (isNight ? 70 : 45),
								-5 + Math.random() * 2,
								(Math.random() - 0.5) * (isNight ? 70 : 45),
							]}
							scale={isNight ? 1 + Math.random() * 4 : 2 + Math.random() * 3}
							segments={isNight ? 12 : 15}
							volume={isNight ? 2 : 3}
							color={isNight ? "#bcbcc0" : "#f2f6ff"}
							opacity={isNight ? 1.8 : 0.55} // High night opacity for blocking stars
							fade={20}
							depthWrite={true} // Physically writes to depth buffer
						/>
					))}
				</Clouds>
			</group>

			{/* 3. DAY MODE LIGHTING (Pixar/Cinematic style) */}
			{!isNight && (
				<>
					<directionalLight
						position={[-30, 35, -20]}
						intensity={0.4} // Balanced to prevent 'burn'
						color="#ffffff"
						castShadow
					/>
					<hemisphereLight
						intensity={0.2}
						color="#ffffff"
						groundColor="#b9d5ff"
					/>
				</>
			)}

			{/* 4. NIGHT MODE: DUAL-STAR SYSTEM */}
			{isNight && (
				<>
					{/* STAR LAYER 1: Core/Center stars (Radius 35) */}
					<Stars
						radius={75}
						depth={20}
						count={2000}
						factor={4}
						saturation={0}
						fade
					/>

					{/* STAR LAYER 2: Outer/Deep stars (Radius 100) */}
					<Stars
						radius={100}
						depth={50}
						count={5000}
						factor={6}
						saturation={0}
						fade
						speed={1}
					/>

					{/* ENGINE GLOW: Paints the clouds blue */}
					<pointLight
						position={[0, -5, 0]}
						intensity={15}
						color={theme.lighting.stripLightColor}
						distance={30}
					/>
				</>
			)}
		</>
	);
}

export default Lightings;
