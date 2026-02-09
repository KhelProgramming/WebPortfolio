import { useGLTF } from "@react-three/drei";

function Keyboard() {
	const { nodes } = useGLTF("../../public/models/Keyboard1.glb");
	return (
		<>
			<primitive object={nodes.Scene} />
			<primitive object={nodes.Keyboard} />
		</>
	);
}

export default Keyboard;
