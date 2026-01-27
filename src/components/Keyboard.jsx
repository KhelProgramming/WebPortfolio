import { useGLTF } from "@react-three/drei";

function Keyboard() {
	const { nodes } = useGLTF("../../public/models/Keyboard.glb");
	return <primitive object={nodes.Keyboard} />;
}

export default Keyboard;

