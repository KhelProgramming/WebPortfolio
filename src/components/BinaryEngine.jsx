import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Instances, Instance, Text } from "@react-three/drei";

function BinaryEngine({ count = 50, theme }) {
	const instanceRefs = useRef([]);

	const engineColor = useMemo(() => {
		return new THREE.Color(theme.lighting.stripLightColor).multiplyScalar(10);
	}, [theme.lighting.stripLightColor]);

	const particles = useMemo(() => {
		return Array.from({ length: count }).map(() => ({
			x: (Math.random() - 0.5) * 7.5,
			y: Math.random() * -12,
			z: (Math.random() - 0.5) * 7.5,
			speed: 0.008 + Math.random() * 0.02,
			char: Math.random() > 0.5 ? "1" : "0",
		}));
	}, [count]);

	useFrame(() => {
		particles.forEach((p, i) => {
			p.y += p.speed;
			if (p.y > 0.6) p.y = -12;

			const instance = instanceRefs.current[i];
			if (instance) {
				instance.position.set(p.x, p.y, p.z);

				if (!instance.color.equals(engineColor)) {
					instance.color.copy(engineColor);
				}
				const opacity = THREE.MathUtils.lerp(1, 0, (p.y + 12) / 12.6);
				instance.fillOpacity = opacity;
			}
		});
	});

	return (
		<group>
			{particles.map((p, i) => (
				<Text
					key={i}
					ref={(el) => (instanceRefs.current[i] = el)}
					position={[p.x, p.y, p.z]}
					fontSize={0.35}
					color={engineColor}
					toneMapped={false}
					transparent
				>
					{p.char}
				</Text>
			))}
		</group>
	);
}

export default BinaryEngine;
