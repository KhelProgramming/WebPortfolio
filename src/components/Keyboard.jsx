import { useGLTF } from "@react-three/drei";

const MODEL_URL = `${import.meta.env.BASE_URL}models/Keyboard1.glb`;

useGLTF.preload(MODEL_URL);

function Keyboard() {
	const { nodes } = useGLTF(MODEL_URL);
	return (
		<>
			<primitive object={nodes.Scene} />
			<primitive object={nodes.Keyboard} />
		</>
	);
}

export default Keyboard;
