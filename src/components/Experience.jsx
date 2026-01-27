import { OrbitControls, Center } from "@react-three/drei";
import Room from "./Room";
import Lightings from "./Lightings";
import Keyboard from "./Keyboard";

function Experience() {
	return (
		<>
			<OrbitControls
				makeDefault
				minDistance={1}
				maxDistance={15}
				enablePan={true}
			/>
			<Lightings />
			<Center>
				<Room />
				<Keyboard />
			</Center>
		</>
	);
}

export default Experience;
