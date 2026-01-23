function Experience() {
	return (
		<>
			<ambientLight intensity={0.5} />
			<directionalLight
				position={[1, 2, 3]}
				intensity={1.5}
			/>
			<mesh>
				<meshStandardMaterial color="cyan" />
				<boxGeometry />
			</mesh>
		</>
	);
}

export default Experience;
