import { useRef, useMemo, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Text } from "@react-three/drei";

export default function BinaryEngine({ count = 500, theme }) {
	const refs = useRef([]);

	useEffect(() => {
		refs.current = refs.current.slice(0, count);
	}, [count]);

	// 1. Unified Color Logic
	const engineColor = useMemo(() => {
		// Use your theme's exact strip light color
		const base = new THREE.Color(theme.lighting.stripLightColor);
		// Multiply by 10 to force the "Glow" while keeping the hue
		return base.multiplyScalar(10);
	}, [theme]);

	const particles = useMemo(() => {
		const temp = [];
		for (let i = 0; i < count; i++) {
			temp.push({
				x: (Math.random() - 0.5) * 7.5,
				y: Math.random() * -12,
				z: (Math.random() - 0.5) * 7.5,
				speed: 0.008 + Math.random() * 0.02,
				char: Math.random() > 0.5 ? "1" : "0",
			});
		}
		return temp;
	}, [count]);

	useFrame(() => {
		particles.forEach((p, i) => {
			p.y += p.speed;
			if (p.y > 0.6) p.y = -12; // Keep it below the floor

			if (refs.current[i]) {
				refs.current[i].position.set(p.x, p.y, p.z);
				const opacity = THREE.MathUtils.lerp(1, 0, (p.y + 12) / 12.6);
				refs.current[i].fillOpacity = opacity;
			}
		});
	});

	return (
		<group>
			{particles.map((p, i) => (
				<Text
					key={`${count}-${i}`}
					ref={(el) => (refs.current[i] = el)}
					fontSize={0.35}
					color={engineColor} // Synced with base
					toneMapped={false} // Crucial for the glow
					transparent
				>
					{p.char}
				</Text>
			))}
		</group>
	);
}
