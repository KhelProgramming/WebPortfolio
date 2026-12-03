import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

function outline(points) {
	return points.map(([x, y]) => new THREE.Vector2(x, y));
}

const zero = new THREE.Shape(outline([
	[-0.1, -0.11], [-0.06, -0.15], [0.06, -0.15], [0.1, -0.11],
	[0.1, 0.11], [0.06, 0.15], [-0.06, 0.15], [-0.1, 0.11],
]));
zero.holes.push(new THREE.Path(outline([[-0.05, -0.1], [-0.05, 0.1], [0.05, 0.1], [0.05, -0.1]])));
const one = new THREE.Shape(outline([
	[-0.09, -0.15], [0.09, -0.15], [0.09, -0.1], [0.025, -0.1], [0.025, 0.15],
	[-0.015, 0.15], [-0.085, 0.1], [-0.085, 0.05], [-0.025, 0.085], [-0.025, -0.1], [-0.09, -0.1],
]));

function sample(index) {
	const value = Math.sin(index * 127.1 + 93.7) * 43758.5453;
	return value - Math.floor(value);
}

function BinaryEngine({ count = 50, theme, active }) {
	const zeros = useRef(null);
	const ones = useRef(null);
	const elapsed = useRef(0);
	const transform = useMemo(() => new THREE.Object3D(), []);
	const particles = useMemo(() => Array.from({ length: count }, (_, index) => ({
		x: (sample(index * 4) - 0.5) * 7.5,
		y: -12 * sample(index * 4 + 1),
		z: (sample(index * 4 + 2) - 0.5) * 7.5,
		speed: 0.48 + sample(index * 4 + 3) * 1.2,
	})), [count]);
	const color = theme.id === "night" ? "#44bbff" : "#76533b";

	useFrame(({ camera }, delta) => {
		if (!active || !zeros.current || !ones.current) return;

		elapsed.current += Math.min(delta, 0.1);
		transform.quaternion.copy(camera.quaternion);
		for (let index = 0; index < particles.length; index++) {
			const particle = particles[index];
			const y = -12 + (particle.y + 12 + elapsed.current * particle.speed) % 12.6;

			transform.position.set(particle.x, y, particle.z);
			transform.scale.setScalar(THREE.MathUtils.smoothstep(0.6 - y, 0, 3));
			transform.updateMatrix();
			const mesh = index % 2 === 0 ? zeros.current : ones.current;
			mesh.setMatrixAt(Math.floor(index / 2), transform.matrix);
		}
		zeros.current.instanceMatrix.needsUpdate = true;
		ones.current.instanceMatrix.needsUpdate = true;
	});

	return (
		<group visible={active}>
			<instancedMesh ref={zeros} args={[undefined, undefined, Math.ceil(count / 2)]} frustumCulled={false}>
				<shapeGeometry args={[zero]} />
				<meshBasicMaterial color={color} toneMapped={false} />
			</instancedMesh>
			<instancedMesh ref={ones} args={[undefined, undefined, Math.floor(count / 2)]} frustumCulled={false}>
				<shapeGeometry args={[one]} />
				<meshBasicMaterial color={color} toneMapped={false} />
			</instancedMesh>
		</group>
	);
}

export default BinaryEngine;
