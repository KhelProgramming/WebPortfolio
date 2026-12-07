import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { themeConfig } from "./Theme";

const DAY_GLYPH = new THREE.Color(themeConfig.day.lighting.stripLightColor).multiplyScalar(10);
const NIGHT_GLYPH = new THREE.Color(themeConfig.night.lighting.stripLightColor).multiplyScalar(10);

function outline(points) {
	return points.map(([x, y]) => new THREE.Vector2(x, y));
}

const zero = new THREE.Shape();
zero.absellipse(0, 0, 0.083, 0.128, 0, 2 * Math.PI);

const counter = new THREE.Path();
counter.absellipse(0, 0, 0.052, 0.098, 0, 2 * Math.PI, true);
zero.holes.push(counter);

const one = new THREE.Shape(outline([
	[-0.005, -0.125], [0.026, -0.125], [0.026, 0.125], [0.001, 0.125],
	[-0.061, 0.079], [-0.045, 0.058], [-0.005, 0.087],
]));

function applyParticleFade(shader) {
	shader.vertexShader = shader.vertexShader
		.replace("#include <common>", "#include <common>\nattribute float particleOpacity;\nvarying float glyphOpacity;")
		.replace("#include <begin_vertex>", "#include <begin_vertex>\nglyphOpacity = particleOpacity;");

	shader.fragmentShader = shader.fragmentShader
		.replace("#include <common>", "#include <common>\nvarying float glyphOpacity;")
		.replace("#include <alphatest_fragment>", "diffuseColor.a *= glyphOpacity;\n#include <alphatest_fragment>");
}

function sample(index) {
	const value = Math.sin(index * 127.1 + 93.7) * 43758.5453;
	return value - Math.floor(value);
}

function BinaryEngine({ count = 50, nightMix, active }) {
	const zeros = useRef(null);
	const ones = useRef(null);
	const elapsed = useRef(0);
	const previousMix = useRef(-1);
	const transform = useMemo(() => new THREE.Object3D(), []);

	const [zeroOpacity, oneOpacity] = useMemo(() => [
		new THREE.InstancedBufferAttribute(new Float32Array(Math.ceil(count / 2)), 1).setUsage(THREE.DynamicDrawUsage),
		new THREE.InstancedBufferAttribute(new Float32Array(Math.floor(count / 2)), 1).setUsage(THREE.DynamicDrawUsage),
	], [count]);

	const particles = useMemo(() => Array.from({ length: count }, (_, index) => ({
		x: (sample(index * 4) - 0.5) * 7.5,
		y: -12 * sample(index * 4 + 1),
		z: (sample(index * 4 + 2) - 0.5) * 7.5,
		speed: 0.48 + sample(index * 4 + 3) * 1.2,
	})), [count]);

	useFrame((_, delta) => {
		if (!active || !zeros.current || !ones.current) return;

		const mix = nightMix.current;
		if (previousMix.current !== mix) {
			zeros.current.material.color.lerpColors(DAY_GLYPH, NIGHT_GLYPH, mix);
			ones.current.material.color.copy(zeros.current.material.color);
			previousMix.current = mix;
		}

		const zeroFade = zeros.current.geometry.getAttribute("particleOpacity");
		const oneFade = ones.current.geometry.getAttribute("particleOpacity");
		elapsed.current += Math.min(delta, 0.1);

		for (let index = 0; index < particles.length; index++) {
			const particle = particles[index];
			const y = -12 + (particle.y + 12 + elapsed.current * particle.speed) % 12.6;

			transform.position.set(particle.x, y, particle.z);
			transform.updateMatrix();

			const isZero = index % 2 === 0;
			const mesh = isZero ? zeros.current : ones.current;
			const opacity = isZero ? zeroFade : oneFade;
			const instance = Math.floor(index / 2);
			mesh.setMatrixAt(instance, transform.matrix);
			opacity.setX(instance, (0.6 - y) / 12.6);
		}

		zeros.current.instanceMatrix.needsUpdate = true;
		ones.current.instanceMatrix.needsUpdate = true;
		zeroFade.needsUpdate = true;
		oneFade.needsUpdate = true;
	});

	return (
		<group visible={active}>
			<instancedMesh ref={zeros} args={[undefined, undefined, Math.ceil(count / 2)]} frustumCulled={false}>
				<shapeGeometry args={[zero]}>
					<primitive object={zeroOpacity} attach="attributes-particleOpacity" />
				</shapeGeometry>
				<meshBasicMaterial
					color={DAY_GLYPH}
					toneMapped={false}
					transparent
					depthWrite={false}
					onBeforeCompile={applyParticleFade}
				/>
			</instancedMesh>

			<instancedMesh ref={ones} args={[undefined, undefined, Math.floor(count / 2)]} frustumCulled={false}>
				<shapeGeometry args={[one]}>
					<primitive object={oneOpacity} attach="attributes-particleOpacity" />
				</shapeGeometry>
				<meshBasicMaterial
					color={DAY_GLYPH}
					toneMapped={false}
					transparent
					depthWrite={false}
					onBeforeCompile={applyParticleFade}
				/>
			</instancedMesh>
		</group>
	);
}

export default BinaryEngine;
