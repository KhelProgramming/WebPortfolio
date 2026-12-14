import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { AnimationMixer, Box3, Color, MathUtils, Vector2, Vector3 } from "three";
import { themeConfig } from "./Theme";
import NotebookVisitorMark from "./NotebookVisitorMark";

const { day, night } = themeConfig;
const DAY_SIGN = new Color(day.colors.neonGlow);
const NIGHT_SIGN = new Color(night.colors.neonGlow);
const DAY_TRIM = new Color(day.lighting.stripLightColor).multiplyScalar(day.lighting.stripLightIntensity);
const NIGHT_TRIM = new Color(night.lighting.stripLightColor).multiplyScalar(night.lighting.stripLightIntensity);

const SURFACE_FINISHES = new Map([
	["Neutral graphite paint", { roughness: 0.93, normalStrength: 1.45, reflections: 0.76 }],
	["Smoked walnut PVC", { roughness: 0.72, normalStrength: 1.25, reflections: 0.92 }],
	["Taupe woven floor mat", { roughness: 0.96, normalStrength: 1.3, reflections: 0.68 }],
]);

const AMBER = new Color("#ffc16a");
const CHAIR_ROLL_DISTANCE = 1.28;
const CHAIR_SWIVEL = MathUtils.degToRad(9);
const UP = new Vector3(0, 1, 0);
const BACKLIGHT_COLORS = ["#ffc16a", "#57c3d7", "#a88aee", "#fa9268"].map((value) => new Color(value));

const BACKLIGHT_WAVE = [
	{ time: 0, colors: [AMBER, AMBER, AMBER, AMBER] },
	...[1, 2, 3, 0].map((offset, index) => ({
		time: 2.75 + 1.5 * index,
		colors: BACKLIGHT_COLORS.map((_, zone) => BACKLIGHT_COLORS[(zone + offset) % BACKLIGHT_COLORS.length]),
	})),
	{ time: 9, colors: [AMBER, AMBER, AMBER, AMBER] },
];

function createTrimSweep(trim) {
	trim.geometry.computeBoundingBox();
	const { min, max } = trim.geometry.boundingBox;
	// Negative X and positive Z meet at the corner nearest the wide camera.
	const corner = new Vector2(min.x, max.z);
	const inverseSpan = new Vector2(
		1 / Math.max(max.x - min.x, 0.001),
		1 / Math.max(max.z - min.z, 0.001),
	);
	const progress = { value: 0 };

	trim.material.onBeforeCompile = (shader) => {
		shader.uniforms.trimNightMix = progress;
		shader.uniforms.trimCorner = { value: corner };
		shader.uniforms.trimInverseSpan = { value: inverseSpan };
		shader.uniforms.trimDayEmission = { value: DAY_TRIM };
		shader.uniforms.trimNightEmission = { value: NIGHT_TRIM };

		shader.vertexShader = shader.vertexShader
			.replace("#include <common>", `
				#include <common>
				uniform vec2 trimCorner;
				uniform vec2 trimInverseSpan;
				varying vec2 vTrimOffset;
			`)
			.replace("#include <begin_vertex>", `
				#include <begin_vertex>
				vTrimOffset = (position.xz - trimCorner) * trimInverseSpan;
			`);

		shader.fragmentShader = shader.fragmentShader
			.replace("#include <common>", `
				#include <common>
				uniform float trimNightMix;
				uniform vec3 trimDayEmission;
				uniform vec3 trimNightEmission;
				varying vec2 vTrimOffset;
			`)
			.replace("#include <emissivemap_fragment>", `
				float fromCorner = length(vTrimOffset) * 0.70710678;
				float front = mix(-0.18, 1.18, trimNightMix);
				float swept = 1.0 - smoothstep(front - 0.18, front + 0.18, fromCorner);
				float lightMix = mix(trimNightMix, swept, 0.74);
				totalEmissiveRadiance = mix(trimDayEmission, trimNightEmission, lightMix);
				#include <emissivemap_fragment>
			`);
	};

	return progress;
}

function Room({ nightMix, room, view, chairProgressRef }) {
	const scene = useMemo(() => room.scene.clone(), [room.scene]);
	const invalidate = useThree((state) => state.invalidate);
	const mixer = useMemo(() => new AnimationMixer(scene), [scene]);
	const motion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
	const hardware = useRef(null);
	const previousMix = useRef(-1);
	const isDesk = view === "desk";

	useLayoutEffect(() => {
		const sign = scene.getObjectByName("KHEL");
		const trim = scene.getObjectByName("Strip_Lights");
		const shadows = scene.getObjectByName("Daylight_Shadows");
		const chair = scene.getObjectByName("Desk_Chair");
		const pivot = chair.parent.worldToLocal(new Box3().setFromObject(chair).getCenter(new Vector3()));
		const chairStart = chair.position.clone();
		const chairYaw = chair.rotation.y;
		const copies = new Map();
		const originals = new Map();

		scene.traverse((mesh) => {
			if (!mesh.isMesh) return;
			const material = mesh.material;

			if (mesh !== shadows) {
				mesh.receiveShadow = true;
				mesh.castShadow = !material.transparent;
			}

			const finish = SURFACE_FINISHES.get(material.name);
			if (mesh !== sign && mesh !== trim && mesh !== shadows && !finish && !material.name.startsWith("Laptop_Backlight_")) return;

			if (!copies.has(material.name)) {
				const copy = material.clone();

				if (finish) {
					copy.roughness = finish.roughness;
					copy.normalScale.multiplyScalar(finish.normalStrength);
					copy.envMapIntensity = finish.reflections;
				}

				copies.set(material.name, copy);
			}

			originals.set(mesh, material);
			mesh.material = copies.get(material.name);
		});

		hardware.current = {
			sign: sign.material,
			trimSweep: createTrimSweep(trim),
			shadows,
			chair: {
				mesh: chair,
				pivot,
				offset: chairStart.clone().sub(pivot),
				yaw: chairYaw,
				progress: -1,
			},
			backlights: [1, 2, 3, 4].map((zone) => copies.get(`Laptop_Backlight_${zone}`)),
		};
		previousMix.current = -1;

		return () => {
			chair.position.copy(chairStart);
			chair.rotation.y = chairYaw;
			originals.forEach((material, mesh) => { mesh.material = material; });
			copies.forEach((material) => material.dispose());
			hardware.current = null;
		};
	}, [scene]);

	useEffect(() => {
		const clip = room.animations[0];
		const action = mixer.clipAction(clip);
		action.play();

		return () => {
			action.stop();
			mixer.uncacheClip(clip);
		};
	}, [room.animations, mixer]);

	useEffect(() => {
		function updateMotion() {
			if (motion.matches) {
				mixer.setTime(0);
				hardware.current.backlights.forEach(({ emissive }) => emissive.copy(AMBER));
			}
			invalidate();
		}

		motion.addEventListener("change", updateMotion);
		return () => motion.removeEventListener("change", updateMotion);
	}, [invalidate, mixer, motion]);

	useFrame((_, delta) => {
		const { chair, sign, trimSweep, shadows } = hardware.current;
		const mix = nightMix.current;

		if (previousMix.current !== mix) {
			sign.color.lerpColors(DAY_SIGN, NIGHT_SIGN, mix);
			sign.emissive.copy(sign.color);
			sign.emissiveIntensity = MathUtils.lerp(day.colors.neonIntensity, night.colors.neonIntensity, mix);
			trimSweep.value = mix;
			shadows.material.opacity = 1 - mix;
			shadows.visible = mix < 1;
			previousMix.current = mix;
		}

		const roll = chairProgressRef.current;
		if (chair.progress !== roll) {
			const swivel = CHAIR_SWIVEL * roll;
			chair.mesh.position.copy(chair.offset).applyAxisAngle(UP, swivel).add(chair.pivot);
			chair.mesh.position.z += CHAIR_ROLL_DISTANCE * roll;
			chair.mesh.rotation.y = chair.yaw + swivel;
			chair.progress = roll;
		}

		if (!isDesk || motion.matches) return;

		mixer.update(Math.min(delta, 0.1));
		const time = mixer.time % BACKLIGHT_WAVE.at(-1).time;
		const nextIndex = BACKLIGHT_WAVE.findIndex((key) => key.time > time);
		const start = BACKLIGHT_WAVE[nextIndex - 1];
		const end = BACKLIGHT_WAVE[nextIndex];
		const progress = (time - start.time) / (end.time - start.time);
		const eased = progress * progress * (3 - 2 * progress);

		hardware.current.backlights.forEach(({ emissive }, zone) => {
			emissive.lerpColors(start.colors[zone], end.colors[zone], eased);
		});

		invalidate();
	}, -0.25);

		return (
		<>
			<primitive object={scene} />
			<NotebookVisitorMark />
		</>
	);
}

export default Room;