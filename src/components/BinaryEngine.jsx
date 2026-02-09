import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Text } from "@react-three/drei";

export default function BinaryEngine({ count = 5 }) {
	const groupRef = useRef();

	// 1. Initial positions and random speeds
	const particles = useMemo(() => {
		const temp = [];
		for (let i = 0; i < count; i++) {
			temp.push({
				x: (Math.random() - 0.5) * 8, // Stay under the slab
				y: Math.random() * -10, // Start below the floor
				z: (Math.random() - 0.5) * 8,
				speed: 0.005 + Math.random() * 0.015, // Slow but sure
				char: Math.random() > 0.5 ? "1" : "0",
				opacity: Math.random(),
			});
		}
		return temp;
	}, [count]);

	const refs = useRef([]);

	useFrame((state) => {
		particles.forEach((p, i) => {
			// 2. Independent Upward Drift
			p.y += p.speed;

			// 3. Loop back and Reset
			if (p.y > 1) {
				p.y = -10;
			}

			// 4. Update the actual 3D objects
			if (refs.current[i]) {
				refs.current[i].position.set(p.x, p.y, p.z);
				// Fade out as they go higher
				refs.current[i].fillOpacity = THREE.MathUtils.lerp(
					0.8,
					0,
					(p.y + 10) / 11,
				);
			}
		});
	});

	return (
		<group ref={groupRef}>
			{particles.map((p, i) => (
				<Text
					key={i}
					ref={(el) => (refs.current[i] = el)}
					fontSize={0.4} // Make them visible!
					color="#00A3FF"
					transparent
				>
					{p.char}
				</Text>
			))}
		</group>
	);
}

