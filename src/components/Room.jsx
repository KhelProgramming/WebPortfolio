import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { AnimationMixer, Color } from "three";

const AMBER = new Color("#ffc16a");
const BACKLIGHT_COLORS = ["#ffc16a", "#57c3d7", "#a88aee", "#fa9268"].map((value) => new Color(value));
const BACKLIGHT_WAVE = [
	{ time: 0, colors: [AMBER, AMBER, AMBER, AMBER] },
	...[1, 2, 3, 0].map((offset, index) => ({
		time: 2.75 + 1.5 * index,
		colors: BACKLIGHT_COLORS.map((_, zone) => BACKLIGHT_COLORS[(zone + offset) % BACKLIGHT_COLORS.length]),
	})),
	{ time: 9, colors: [AMBER, AMBER, AMBER, AMBER] },
];

function Room({ theme, room, view }) {
	const scene = useMemo(() => room.scene.clone(), [room.scene]);
	const invalidate = useThree((state) => state.invalidate);
	const mixer = useMemo(() => new AnimationMixer(scene), [scene]);
	const motion = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)"), []);
	const hardware = useRef(null);
	const isDesk = view === "desk";
	const isClose = isDesk || view === "monitor";

	useLayoutEffect(() => {
		const sign = scene.getObjectByName("KHEL");
		const trim = scene.getObjectByName("Strip_Lights");
		const copies = new Map();
		const originals = new Map();
		scene.traverse((mesh) => {
			if (!mesh.isMesh) return;
			const material = mesh.material;
			if (mesh !== sign && mesh !== trim && !material.name.startsWith("Laptop_Backlight_")) return;
			if (!copies.has(material.name)) copies.set(material.name, material.clone());
			originals.set(mesh, material);
			mesh.material = copies.get(material.name);
		});
		hardware.current = {
			sign: sign.material,
			trim: trim.material,
			shadows: scene.getObjectByName("Daylight_Shadows"),
			chair: scene.getObjectByName("Desk_Chair"),
			backlights: [1, 2, 3, 4].map((zone) => copies.get(`Laptop_Backlight_${zone}`)),
		};
		return () => {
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

	useLayoutEffect(() => {
		const { neonGlow, neonIntensity } = theme.colors;
		const { sign, trim, shadows } = hardware.current;
		sign.color.set(neonGlow);
		sign.emissive.set(neonGlow);
		sign.emissiveIntensity = neonIntensity;
		trim.emissive.set(theme.lighting.stripLightColor);
		trim.emissiveIntensity = neonIntensity;
		shadows.visible = theme.id === "day";
		invalidate();
	}, [invalidate, scene, theme]);

	useLayoutEffect(() => {
		hardware.current.chair.visible = !isClose;
		invalidate();
	}, [invalidate, isClose, scene]);

	useFrame((_, delta) => {
		if (!isDesk || motion.matches) return;
		mixer.update(Math.min(delta, 0.1));

		const time = mixer.time % BACKLIGHT_WAVE.at(-1).time;
		const nextIndex = BACKLIGHT_WAVE.findIndex((key) => key.time > time);
		const start = BACKLIGHT_WAVE[nextIndex - 1];
		const end = BACKLIGHT_WAVE[nextIndex];
		const progress = (time - start.time) / (end.time - start.time);
		const eased = progress * progress * (3 - 2 * progress);
		hardware.current.backlights.forEach(({ emissive }, zone) => emissive.lerpColors(start.colors[zone], end.colors[zone], eased));

		invalidate();
	});

	return <primitive object={scene} />;
}

export default Room;
