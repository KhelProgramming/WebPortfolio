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

function renderDaylight(OfflineContext) {
	const duration = 12;
	const context = new OfflineContext(1, SAMPLE_RATE * duration, SAMPLE_RATE);
	const buffer = context.createBuffer(1, context.length, SAMPLE_RATE);
	const samples = buffer.getChannelData(0);
	for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

	const noise = context.createBufferSource();
	const windowFilter = context.createBiquadFilter();
	const street = context.createGain();
	noise.buffer = buffer;
	windowFilter.type = "lowpass";
	windowFilter.frequency.value = 220;
	windowFilter.Q.value = 0.25;
	street.gain.setValueCurveAtTime([0, 0.1, 0.26, 0.12, 0.18, 0.1, 0], 0, duration);
	noise.connect(windowFilter).connect(street).connect(context.destination);
	noise.start();
	addTone(context, context.destination, 72, 0.021);
	addTone(context, context.destination, 144, 0.007);
	return context.startRendering();
}

function renderAfterHours(OfflineContext) {
	const duration = 24;
	const context = new OfflineContext(1, SAMPLE_RATE * duration, SAMPLE_RATE);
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

	const buffers = await Promise.all([renderDaylight(OfflineContext), renderAfterHours(OfflineContext)]);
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
