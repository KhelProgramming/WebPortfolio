import { OrbitControls, Center } from "@react-three/drei";
import Room from "./Room";
import Lightings from "./Lightings";
import Keyboard from "./Keyboard";
import { themeConfig } from "./Theme";

function Experience({ isDarkMode }) {
	const theme = isDarkMode ? themeConfig.night : themeConfig.day;
	return (
		<>
			<OrbitControls
				makeDefault
				minDistance={1}
				maxDistance={15}
				enablePan={true}
			/>
			<Lightings theme={theme} />
			<Center>
				<Room theme={theme} />
				<Keyboard />
			</Center>
		</>
	);
}

export default Experience;
