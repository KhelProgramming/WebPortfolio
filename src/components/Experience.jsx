import { useGLTF, OrbitControls, Center } from "@react-three/drei";

export default function Experience() {
	const { nodes } = useGLTF("../../public/models/RoomPortfolio.glb");

	return (
		<>
			<OrbitControls makeDefault />
			<ambientLight intensity={0.5} />
			<directionalLight
				position={[5, 5, 5]}
				intensity={1}
			/>
			<Center>
				<primitive object={nodes.Scene} />
			</Center>
		</>
	);
}
