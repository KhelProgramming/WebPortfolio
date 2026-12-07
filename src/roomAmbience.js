const SAMPLE_RATE = 16000;

function addTone(context, output, pitch, level, start = 0, end = context.length / context.sampleRate, type = "sine") {
	const oscillator = context.createOscillator();
	const gain = context.createGain();

	oscillator.type = type;
	oscillator.frequency.value = pitch;
	gain.gain.value = level;

	oscillator.connect(gain).connect(output);
	oscillator.start(start);
	oscillator.stop(end);

	return gain.gain;
}

function addChirp(context, time, length, pitch, endPitch, level) {
	const oscillator = context.createOscillator();
	const envelope = context.createGain();

	oscillator.frequency.setValueAtTime(pitch, time);
	oscillator.frequency.exponentialRampToValueAtTime(endPitch, time + length);
	envelope.gain.setValueAtTime(0, time);
	envelope.gain.linearRampToValueAtTime(level, time + length * 0.21);
	envelope.gain.exponentialRampToValueAtTime(0.0001, time + length);

	oscillator.connect(envelope).connect(context.destination);
	oscillator.start(time);
	oscillator.stop(time + length);
}

function renderOutdoors(OfflineContext, isNight) {
	const duration = isNight ? 20 : 18;
	const context = new OfflineContext(1, SAMPLE_RATE * duration, SAMPLE_RATE);
	const buffer = context.createBuffer(1, context.length, SAMPLE_RATE);
	const samples = buffer.getChannelData(0);

	for (let i = 0; i < samples.length; i++) {
		samples[i] = Math.random() * 2 - 1;
	}

	const noise = context.createBufferSource();
	const foliageFilter = context.createBiquadFilter();
	const breeze = context.createGain();

	noise.buffer = buffer;
	foliageFilter.type = "bandpass";
	foliageFilter.frequency.value = isNight ? 380 : 700;
	foliageFilter.Q.value = 0.55;

	const level = isNight ? 0.047 : 0.085;
	breeze.gain.setValueAtTime(0, 0);
	breeze.gain.linearRampToValueAtTime(level, 0.12);
	breeze.gain.linearRampToValueAtTime(level * 1.5, duration * 0.35);
	breeze.gain.linearRampToValueAtTime(level * 0.72, duration * 0.72);
	breeze.gain.linearRampToValueAtTime(0, duration);

	noise.connect(foliageFilter).connect(breeze).connect(context.destination);
	noise.start();

	if (isNight) {
		for (let index = 0; index < 18; index++) {
			const time = 0.44 + index * 1.05 + 0.19 * Math.sin(index * 2.3);
			const pitch = 3450 + 175 * Math.sin(index * 1.4);
			const level = 0.028 + 0.012 * Math.sin(index * 1.12);

			for (let pulse = 0; pulse < 3; pulse++) {
				addChirp(context, time + pulse * 0.066, 0.039, pitch, pitch * 0.97, level);
			}
		}
	} else {
		const birdCalls = [
			[0.86, 2450, 0.055],
			[4.5, 3020, 0.035],
			[8.8, 2110, 0.062],
			[13.2, 2760, 0.043],
			[16.1, 3100, 0.029],
		];

		for (const [time, pitch, level] of birdCalls) {
			addChirp(context, time, 0.14, pitch, pitch * 1.31, level);
			addChirp(context, time + 0.17, 0.19, pitch * 1.3, pitch * 0.91, level * 0.69);
		}
	}

	return context.startRendering();
}

function addFan(context, level) {
	addTone(context, context.destination, 72, level);
	addTone(context, context.destination, 144, level * 0.3);
}

function renderDaylight(OfflineContext) {
	const context = new OfflineContext(1, SAMPLE_RATE * 12, SAMPLE_RATE);
	addFan(context, 0.024);

	return context.startRendering();
}

function renderAfterHours(OfflineContext) {
	const duration = 24;
	const context = new OfflineContext(1, SAMPLE_RATE * duration, SAMPLE_RATE);
	addFan(context, 0.013);

	const pad = context.createGain();
	pad.gain.setValueCurveAtTime([0.54, 0.75, 0.62, 0.78, 0.54], 0, duration);
	pad.connect(context.destination);

	addTone(context, pad, 147, 0.034, 0, duration, "triangle");
	addTone(context, pad, 220, 0.019);
	addTone(context, pad, 349, 0.013);

	const notes = [
		[2.5, 293.66, 0.09],
		[4.6, 440, 0.068],
		[7.2, 349.23, 0.078],
		[15, 392, 0.065],
		[18.3, 293.66, 0.078],
	];

	for (const [time, pitch, level] of notes) {
		const end = time + 3.4;
		const note = addTone(context, context.destination, pitch, 0, time, end);
		note.setValueAtTime(0, time);
		note.linearRampToValueAtTime(level, time + 0.026);
		note.exponentialRampToValueAtTime(0.0001, end);

		const overtone = addTone(context, context.destination, pitch * 2, 0, time, time + 0.7);
		overtone.setValueAtTime(0, time);
		overtone.linearRampToValueAtTime(level * 0.22, time + 0.014);
		overtone.exponentialRampToValueAtTime(0.0001, time + 0.7);
	}

	return context.startRendering();
}

export async function createRoomAmbience(context, output) {
	const OfflineContext = window.OfflineAudioContext ?? window.webkitOfflineAudioContext;
	if (!OfflineContext) return null;

	const buffers = await Promise.all([
		renderOutdoors(OfflineContext, false),
		renderOutdoors(OfflineContext, true),
		renderDaylight(OfflineContext),
		renderAfterHours(OfflineContext),
	]);
	if (context.state === "closed") return null;

	const startTime = context.currentTime;

	return buffers.map((buffer) => {
		const source = context.createBufferSource();
		const gain = context.createGain();

		source.buffer = buffer;
		source.loop = true;
		gain.gain.value = 0;

		source.connect(gain).connect(output);
		source.start(startTime);

		return gain.gain;
	});
}
