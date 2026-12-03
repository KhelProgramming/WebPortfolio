import { useRef } from "react";
import { Cloud, Clouds } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";

const clouds = Array.from({ length: 45 }, (_, index) => {
	const angle = index * Math.PI * (3 - Math.sqrt(5));
	const distance = 30 + ((index * 13) % 45) / 45 * 40;
	return {
		position: [Math.cos(angle) * distance, -5 + (index % 5) * 0.4, Math.sin(angle) * distance],
		scale: 2 + (index % 7) * 0.45,
		seed: index + 1,
	};
});

function CloudSystem({ theme, material }) {
	const cloudGroupRef = useRef(null);

	useFrame((_, delta) => {
		cloudGroupRef.current.rotation.y += Math.min(delta, 0.1) * 0.012;
	});

	return (
		<group ref={cloudGroupRef}>
			<Clouds material={material}>
				{clouds.map((c, i) => (
					<Cloud
						key={i}
						seed={c.seed}
						position={c.position}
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
