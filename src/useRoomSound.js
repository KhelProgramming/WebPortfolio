import { useCallback, useEffect, useRef, useState } from "react";
import { createRoomAmbience } from "./roomAmbience";

const SOUND_KEY = "webportfolio.roomAudio";
const MASTER_VOLUME = 0.42;

const CUES = {
	chair: { duration: 0.46, tone: 93, smoothing: 0.16, texture: 0.72, flutter: 16 },
	monitor: { duration: 0.095, tone: 275, smoothing: 0.32, texture: 0.27, flutter: 0 },
	page: { duration: 0.22, tone: 153, smoothing: 0.46, texture: 0.88, flutter: 23 },
};

function makeCue(context, { duration, tone, smoothing, texture, flutter }) {
	const frames = Math.ceil(context.sampleRate * duration);
	const buffer = context.createBuffer(1, frames, context.sampleRate);
	const samples = buffer.getChannelData(0);
	let noise = 0;

	for (let frame = 0; frame < frames; frame++) {
		const time = frame / context.sampleRate;
		const progress = time / duration;
		noise += (Math.random() * 2 - 1 - noise) * smoothing;

		const attack = Math.min(time / 0.009, 1);
		const decay = (1 - progress) ** 2.4;
		const pulse = 0.78 + 0.22 * Math.cos(2 * Math.PI * flutter * time);
		const resonance = Math.sin(2 * Math.PI * tone * time * (1 - 0.23 * progress));

		samples[frame] = 0.35 * attack * decay * (noise * texture * pulse + resonance * (1 - texture));
	}

	return buffer;
}

function readSoundPreference() {
	try {
		return window.localStorage.getItem(SOUND_KEY) !== "off";
	} catch {
		return true;
	}
}

function mixAmbience(audio, { isDarkMode, view }) {
	if (!audio.ambience) return;

	const [outsideDay, outsideNight, insideDay, insideNight] = audio.ambience;
	const outdoors = view === "room" ? 0.82 : view === "desk" ? 0.08 : 0;
	const indoors = view === "desk" ? 1 : view === "monitor" ? 0.12 : 0;
	const time = audio.context.currentTime;

	outsideDay.setTargetAtTime(isDarkMode ? 0 : outdoors, time, 0.52);
	outsideNight.setTargetAtTime(isDarkMode ? outdoors : 0, time, 0.52);
	insideDay.setTargetAtTime(isDarkMode ? 0 : indoors, time, 0.45);
	insideNight.setTargetAtTime(isDarkMode ? indoors : 0, time, 0.45);
}

export default function useRoomSound(isDarkMode, view) {
	const AudioContext = window.AudioContext ?? window.webkitAudioContext;
	const [isEnabled, setEnabled] = useState(readSoundPreference);
	const audioRef = useRef(null);
	const enabledRef = useRef(isEnabled);
	const sceneRef = useRef({ isDarkMode, view });

	useEffect(() => () => {
		const audio = audioRef.current;
		audioRef.current = null;
		if (audio) void audio.context.close().catch(() => {});
	}, []);

	useEffect(() => {
		sceneRef.current = { isDarkMode, view };
		const audio = audioRef.current;
		if (audio) mixAmbience(audio, sceneRef.current);
	}, [isDarkMode, view]);

	const startAudio = useCallback(async () => {
		if (!enabledRef.current || !AudioContext) return null;

		try {
			if (!audioRef.current) {
				const context = new AudioContext();
				const volume = context.createGain();
				volume.gain.value = MASTER_VOLUME;
				volume.connect(context.destination);

				audioRef.current = {
					context,
					volume,
					clips: new Map(),
					lastPlayed: new Map(),
					ambience: null,
					ambienceRequested: false,
				};
			}

			const audio = audioRef.current;
			if (audio.context.state !== "running") await audio.context.resume();
			if (audioRef.current !== audio || !enabledRef.current) return null;

			if (!audio.ambienceRequested) {
				audio.ambienceRequested = true;
				void createRoomAmbience(audio.context, audio.volume).then((ambience) => {
					if (audioRef.current !== audio) return;
					audio.ambience = ambience;
					mixAmbience(audio, sceneRef.current);
				}).catch(() => {
					audio.ambienceRequested = false;
				});
			}

			return audio;
		} catch {
			return null;
		}
	}, [AudioContext]);

	useEffect(() => {
		if (view !== "room" || !isEnabled || !AudioContext || audioRef.current?.context.state === "running") return;

		function unlock(event) {
			if (!event.isTrusted || event.repeat || audioRef.current?.context.state === "running") return;
			void startAudio();
		}

		window.addEventListener("click", unlock, true);
		window.addEventListener("keydown", unlock, true);

		return () => {
			window.removeEventListener("click", unlock, true);
			window.removeEventListener("keydown", unlock, true);
		};
	}, [AudioContext, isEnabled, startAudio, view]);

	function toggle() {
		const enabled = !enabledRef.current;
		enabledRef.current = enabled;
		setEnabled(enabled);

		try {
			window.localStorage.setItem(SOUND_KEY, enabled ? "on" : "off");
		} catch {
			// The setting remains active for this visit.
		}

		const audio = audioRef.current;
		if (audio) audio.volume.gain.setTargetAtTime(enabled ? MASTER_VOLUME : 0, audio.context.currentTime, 0.02);
		if (enabled) void play("page");
	}

	async function play(name) {
		const audio = await startAudio();
		if (!audio || audioRef.current !== audio || !enabledRef.current) return;

		try {
			const { context, volume, clips, lastPlayed } = audio;
			if (context.currentTime - (lastPlayed.get(name) ?? -Infinity) < 0.4) return;

			lastPlayed.set(name, context.currentTime);
			if (!clips.has(name)) clips.set(name, makeCue(context, CUES[name]));

			const source = context.createBufferSource();
			source.buffer = clips.get(name);
			source.connect(volume);
			source.addEventListener("ended", () => source.disconnect(), { once: true });
			source.start();
		} catch {
			// The next interaction can retry audio if playback was blocked.
		}
	}

	return { isEnabled, isSupported: Boolean(AudioContext), toggle, play };
}
