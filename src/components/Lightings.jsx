import { Suspense, useLayoutEffect, useMemo, useRef } from "react";
import { Stars } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import CloudSystem from "./CloudSystem";
import { themeConfig } from "./Theme";

export const DAYLIGHT_SKY_GLSL = `
	vec3 daylightSky(vec3 direction, vec3 zenith, vec3 horizon, vec3 sunDirection) {
		float aboveHorizon = smoothstep(-0.02, 0.28, direction.y);
		float groundHaze = smoothstep(0.02, 0.6, -direction.y);
		vec3 sky = mix(horizon, zenith, aboveHorizon);
		sky = mix(sky, zenith * 0.73, groundHaze * 0.71);
		float sunGlow = pow(max(dot(direction, sunDirection), 0.0), 9.0);
		return sky + horizon * sunGlow * 0.2;
	}
`;

const STAR_COUNT = 2600;
const { day, night } = themeConfig;
const DAY_SKY = new THREE.Color(day.lighting.skyColor);
const NIGHT_SKY = new THREE.Color(night.lighting.skyColor);
const DAY_HORIZON = new THREE.Color(day.atmosphere.horizonColor);
const DAY_FOG = new THREE.Color(day.atmosphere.fogColor);
const NIGHT_FOG = new THREE.Color(night.atmosphere.fogColor);
const DAY_SUN = new THREE.Color(day.lighting.sunColor);
const NIGHT_SUN = new THREE.Color(night.lighting.sunColor);
const DAY_SCREEN_FILL = new THREE.Color("#ffe1ba");
const NIGHT_SCREEN_FILL = new THREE.Color("#bac9f2");
const DAY_TRIM = new THREE.Color(day.lighting.stripLightColor);
const NIGHT_TRIM = new THREE.Color(night.lighting.stripLightColor);
const WINDOW_SHADOW_PARTS = [
	// Center y, center z, height, depth in the window plane.
	[3.4, -6.85, 22, 12],
	[3.4, 10.95, 22, 12],
	[-2.35, 2.05, 12, 5.8],
	[13.8, 2.05, 12, 5.8],
	[5.725, 1.78, 4.15, 0.095],
];

function WindowShadows({ groupRef }) {
	return (
		<group ref={groupRef}>
			{WINDOW_SHADOW_PARTS.map(([y, z, height, depth]) => (
				<mesh key={`${y}:${z}`} position={[-3.65, y, z]} castShadow>
					<boxGeometry args={[0.025, height, depth]} />
					<meshBasicMaterial colorWrite={false} depthWrite={false} />
				</mesh>
			))}
		</group>
	);
}

function Sky({ materialRef }) {
	const uniforms = useMemo(() => ({
		dayZenith: { value: DAY_SKY },
		horizon: { value: DAY_HORIZON },
		nightSky: { value: NIGHT_SKY },
		nightMix: { value: 0 },
		sunDirection: { value: new THREE.Vector3(...day.lighting.sunPosition).normalize() },
	}), []);

	return (
		<mesh renderOrder={-1}>
			<sphereGeometry args={[170, 24, 12]} />
			<shaderMaterial
				ref={materialRef}
				side={THREE.BackSide}
				depthWrite={false}
				uniforms={uniforms}
				vertexShader={`
					varying vec3 vWorldPosition;
					void main() {
						vec4 world = modelMatrix * vec4(position, 1.0);
						vWorldPosition = world.xyz;
						gl_Position = projectionMatrix * viewMatrix * world;
					}
				`}
				fragmentShader={`
					uniform vec3 dayZenith;
					uniform vec3 horizon;
					uniform vec3 nightSky;
					uniform float nightMix;
					uniform vec3 sunDirection;
					varying vec3 vWorldPosition;
					${DAYLIGHT_SKY_GLSL}
					void main() {
						vec3 direction = normalize(vWorldPosition - cameraPosition);
						vec3 sky = daylightSky(direction, dayZenith, horizon, sunDirection);
						gl_FragColor = vec4(mix(sky, nightSky, nightMix), 1.0);
						#include <colorspace_fragment>
					}
				`}
			/>
		</mesh>
	);
}

function Lightings({ nightMix, chairProgressRef, roomGroup }) {
	const skyMaterial = useRef(null);
	const stars = useRef(null);
	const lightRig = useRef(null);
	const sun = useRef(null);
	const sunTarget = useRef(null);
	const windowShadows = useRef(null);
	const hemisphere = useRef(null);
	const moon = useRef(null);
	const windowLight = useRef(null);
	const screenFill = useRef(null);
	const deskLamp = useRef(null);
	const signLight = useRef(null);
	const platformLight = useRef(null);
	const previousMix = useRef(-1);
	const previousChair = useRef(-1);
	const getState = useThree((state) => state.get);

	useLayoutEffect(() => {
		// Both themes reuse a neutral reflection map generated before the first visible frame.
		const { gl, scene } = getState();
		const environment = new RoomEnvironment();
		const generator = new THREE.PMREMGenerator(gl);
		const reflections = generator.fromScene(environment, 0.04, 0.1, 100, { size: 128 });
		const previousEnvironment = scene.environment;
		environment.dispose();
		generator.dispose();
		scene.environment = reflections.texture;

		return () => {
			scene.environment = previousEnvironment;
			reflections.dispose();
		};
	}, [getState]);

	useLayoutEffect(() => {
		sun.current.target = sunTarget.current;
		sun.current.shadow.camera.updateProjectionMatrix();
		sun.current.shadow.needsUpdate = true;
		previousMix.current = -1;
	}, []);

	useFrame(({ scene }) => {
		if (!roomGroup.current) return;
		const mix = nightMix.current;
		const daytime = mix < 1;
		if (previousMix.current !== mix) {
			const a = day.lighting;
			const b = night.lighting;
			const { lerp, smoothstep } = THREE.MathUtils;
			skyMaterial.current.uniforms.nightMix.value = mix;
			scene.background.lerpColors(DAY_SKY, NIGHT_SKY, mix);
			scene.fog.color.lerpColors(DAY_FOG, NIGHT_FOG, mix);
			scene.environmentIntensity = lerp(a.envMapIntensity, b.envMapIntensity, mix);
			const starStrength = smoothstep(mix, 0.35, 1);
			stars.current.visible = starStrength > 0;
			if (stars.current.visible) {
				const colors = stars.current.geometry.getAttribute("color");
				colors.array.fill(0.9 * starStrength);
				colors.needsUpdate = true;
			}
			windowShadows.current.visible = daytime;
			if (daytime && previousMix.current === 1) sun.current.shadow.needsUpdate = true;
			sun.current.intensity = lerp(a.sunIntensity, b.sunIntensity, mix);
			sun.current.color.lerpColors(DAY_SUN, NIGHT_SUN, mix);
			sun.current.shadow.intensity = 0.82 * (1 - mix);
			hemisphere.current.intensity = lerp(a.ambientIntensity, b.ambientIntensity, mix);
			moon.current.intensity = 0.44 * mix;
			windowLight.current.intensity = 17 * (1 - mix);
			screenFill.current.intensity = lerp(4.8, 3.15, mix);
			screenFill.current.color.lerpColors(DAY_SCREEN_FILL, NIGHT_SCREEN_FILL, mix);
			deskLamp.current.intensity = lerp(a.deskLightIntensity, b.deskLightIntensity, mix);
			signLight.current.intensity = 0.63 * mix;
			platformLight.current.intensity = 6 * mix;
			platformLight.current.color.lerpColors(DAY_TRIM, NIGHT_TRIM, mix);
			previousMix.current = mix;
		}

		const rig = lightRig.current;
		const height = roomGroup.current.position.y;
		if (rig.position.y !== height) {
			rig.position.y = height;
			if (daytime) {
				// The light and room float together, so the existing shadow map only needs a new transform.
				rig.updateWorldMatrix(true, true);
				sun.current.shadow.updateMatrices(sun.current);
			}
		}
		if (daytime && previousChair.current !== chairProgressRef.current) {
			sun.current.shadow.needsUpdate = true;
			previousChair.current = chairProgressRef.current;
		}
	});

	return (
		<>
			<color attach="background" args={[day.lighting.skyColor]} />
			<fog attach="fog" args={[day.atmosphere.fogColor, day.atmosphere.fogNear, day.atmosphere.fogFar]} />
			<Sky materialRef={skyMaterial} />

			<Suspense fallback={null}>
				<CloudSystem nightMix={nightMix} material={THREE.MeshStandardMaterial} />
			</Suspense>
			<Stars ref={stars} radius={100} depth={60} count={STAR_COUNT} factor={4} saturation={0} fade speed={0.35} />

			<hemisphereLight ref={hemisphere} color="#e4edff" groundColor="#757b85" />
			<group ref={lightRig}>
				<object3D ref={sunTarget} />
				<WindowShadows groupRef={windowShadows} />
				<directionalLight
					ref={sun}
					position={day.lighting.sunPosition}
					castShadow
					shadow-autoUpdate={false}
					shadow-mapSize={[1024, 1024]}
					shadow-camera-left={-8}
					shadow-camera-right={8}
					shadow-camera-top={8}
					shadow-camera-bottom={-8}
					shadow-camera-far={28}
					shadow-normalBias={0.022}
					shadow-bias={-0.00012}
					shadow-radius={2.5}
				/>
				<directionalLight ref={moon} position={[4.6, 4.2, 0.6]} color="#abbfff" />
				<pointLight ref={windowLight} position={[-1.74, 5.08, 0.14]} color="#ffd19e" distance={6} />
				<pointLight
					ref={screenFill}
					position={[1.52, 4.13, 0.18]}
					distance={3.1}
				/>
				<pointLight ref={deskLamp} position={[0.25, 4.7, -1.58]} color="#ffc78c" distance={6} />
				<pointLight ref={signLight} position={[2.03, 4.98, 1.18]} color="#ffc28c" distance={1.7} />
				<pointLight ref={platformLight} position={[0, -5, 0]} distance={26} />
			</group>
		</>
	);
}

export default Lightings;
