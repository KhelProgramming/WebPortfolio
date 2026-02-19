import { useRef, useMemo } from "react";
import { Cloud, Clouds } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function CloudSystem({ theme, material }) {
	const cloudGroupRef = useRef();

	const clouds = useMemo(() => {
		return Array.from({ length: 45 }).map((_, i) => {
			const minRadius = 30;
			const spread = 40;
			const angle = Math.random() * Math.PI * 2;
			const distance = minRadius + Math.random() * spread;
			const x = Math.cos(angle) * distance;
			const z = Math.sin(angle) * distance;

			return {
				position: [x, -5 + Math.random() * 2, z],
				scale: 2 + Math.random() * 3,
				seed: Math.random() * 100,
				yOffset: i * 0.01,
			};
		});
	}, []);

	useFrame(() => {
		if (cloudGroupRef.current) {
			cloudGroupRef.current.rotation.y += 0.0002;
		}
	});

	return (
		<group ref={cloudGroupRef}>
			<Clouds material={material}>
				{clouds.map((c, i) => (
					<Cloud
						key={i}
						seed={c.seed}
						position={[c.position[0], c.position[1] + c.yOffset, c.position[2]]}
						scale={c.scale}
						color={theme.atmosphere.cloudColor}
						opacity={theme.atmosphere.cloudOpacity}
						segments={theme.atmosphere.cloudSegment}
						volume={2}
						fade={20}
						depthWrite={true}
					/>
				))}
			</Clouds>
		</group>
	);
}

export default CloudSystem;
