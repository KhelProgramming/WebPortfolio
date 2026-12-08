import { Component, useRef } from "react";
import { Cloud, Clouds } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Color, MathUtils } from "three";
import { themeConfig } from "./Theme";

const SEGMENTS_PER_CLOUD = 4;
const DAY_CLOUD = new Color(themeConfig.day.atmosphere.cloudColor);
const NIGHT_CLOUD = new Color(themeConfig.night.atmosphere.cloudColor);

const clouds = Array.from({ length: 45 }, (_, index) => {
	const angle = index * Math.PI * (3 - Math.sqrt(5));
	const distance = 30 + ((index * 13) % 45) / 45 * 40;
	return {
		position: [Math.cos(angle) * distance, -5 + (index % 5) * 0.4, Math.sin(angle) * distance],
		scale: 2 + (index % 7) * 0.45,
		seed: index + 1,
	};
});

class CloudTextureBoundary extends Component {
	state = { failed: false };

	static getDerivedStateFromError() {
		return { failed: true };
	}

	render() {
		return this.state.failed ? null : this.props.children;
	}
}

function ExteriorClouds({ nightMix, material }) {
	const cloudGroupRef = useRef(null);
	const instances = useRef(null);
	const previousMix = useRef(-1);

	useFrame((_, delta) => {
		cloudGroupRef.current.rotation.y += Math.min(delta, 0.1) * 0.012;
		const mix = nightMix.current;
		if (previousMix.current === mix) return;
		const cloudMaterial = instances.current.children.find((child) => child.isInstancedMesh).material;
		cloudMaterial.color.lerpColors(DAY_CLOUD, NIGHT_CLOUD, mix);
		cloudMaterial.opacity = MathUtils.lerp(themeConfig.day.atmosphere.cloudOpacity, themeConfig.night.atmosphere.cloudOpacity, mix);
		previousMix.current = mix;
	});

	return (
		<group ref={cloudGroupRef}>
			<Clouds ref={instances} material={material}>
				{clouds.map((c, i) => (
					<Cloud
						key={i}
						seed={c.seed}
						position={c.position}
						scale={c.scale}
						segments={SEGMENTS_PER_CLOUD}
						volume={2}
						fade={20}
						depthWrite={true}
					/>
				))}
			</Clouds>
		</group>
	);
}

export default function CloudSystem({ nightMix, material }) {
	return (
		<CloudTextureBoundary>
			<ExteriorClouds nightMix={nightMix} material={material} />
		</CloudTextureBoundary>
	);
}
