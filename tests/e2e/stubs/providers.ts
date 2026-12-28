// Stand-ins for the two provider APIs north-client calls from flows the fake
// AI provider cannot reach. No real key or account is involved:
//
//   POST /v1/messages              Anthropic Messages. Answers the progress
//                                  estimate and compare (vision) requests, reads
//                                  every meal photo as one salmon bowl, and in the
//                                  chat proposes that bowl for any message with
//                                  "plate" in it.
//   POST /v1/audio/transcriptions  OpenAI-shaped speech to text, the shape the
//                                  in-cluster whisper service speaks. Answers
//                                  dictation.
//
// Run:  bun tests/e2e/stubs/providers.ts          (port 8099, or STUB_PORT)
// API:  ANTHROPIC_API_KEY=stub ANTHROPIC_BASE_URL=http://127.0.0.1:8099
//       TRANSCRIBE_PROVIDER_OPENAI_BASEURL=http://127.0.0.1:8099/v1
//       TRANSCRIBE_PROVIDER_OPENAI_MODEL=stub
// Without ANTHROPIC_FIRST the chat chain stays on the fake provider; only the
// vision client goes to Anthropic (cmd/web/routes.go, appVision). The meal card
// in the chat needs ANTHROPIC_FIRST=true, and E2E_STUB_CHAT=1 for its test.

export const transcript = 'Two eggs and a slice of toast';
export const estimate = { notes: 'Clear photos.', confidence: 'medium', waist_cm: 81.5, hips_cm: 97, chest_cm: 99.5 };
export const comparison = {
	limits: '',
	confidence: 'medium',
	summary: 'The waist looks slightly narrower from the front. The side view is much the same.'
};

export const plate = {
	name: 'Salmon bowl',
	confidence: 'medium',
	notes: 'The amount of oil is a guess.',
	items: [
		{ name: 'Salmon', grams: 140, protein_g: 29, carb_g: 0, fat_g: 19, alcohol_g: 0 },
		{ name: 'Rice, cooked', grams: 180, protein_g: 5, carb_g: 51, fat_g: 0.5, alcohol_g: 0 },
		{ name: 'Oil, added', grams: 8, protein_g: 0, carb_g: 0, fat_g: 8, alcohol_g: 0 }
	]
};

/** A chat turn as Anthropic streams it: a sentence, and the plate when asked about one. */
function chat(asked: string): Response {
	const blocks: { start: object; delta: object }[] = [
		{ start: { type: 'text', text: '' }, delta: { type: 'text_delta', text: 'This is the stub model.' } }
	];
	const proposes = asked.toLowerCase().includes('plate');
	if (proposes) {
		blocks.push({
			start: { type: 'tool_use', id: 'toolu_stub', name: 'log_meal_estimate', input: {} },
			delta: { type: 'input_json_delta', partial_json: JSON.stringify(plate) }
		});
	}
	const usage = { input_tokens: 1, output_tokens: 1 };
	const events: Record<string, unknown>[] = [
		{
			type: 'message_start',
			message: { id: 'msg_stub', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', content: [], stop_reason: null, stop_sequence: null, usage }
		},
		...blocks.flatMap(({ start, delta }, index) => [
			{ type: 'content_block_start', index, content_block: start },
			{ type: 'content_block_delta', index, delta },
			{ type: 'content_block_stop', index }
		]),
		{ type: 'message_delta', delta: { stop_reason: proposes ? 'tool_use' : 'end_turn', stop_sequence: null }, usage: { output_tokens: 1 } },
		{ type: 'message_stop' }
	];
	return new Response(events.map((e) => `event: ${String(e.type)}\ndata: ${JSON.stringify(e)}\n\n`).join(''), {
		headers: { 'content-type': 'text/event-stream' }
	});
}

/** What the last message says; nothing when it carries tool results. */
function lastSaid(said: { content: string | { type: string; text?: string }[] }[]): string {
	const content = said.at(-1)?.content ?? '';
	return typeof content === 'string' ? content : content.map((b) => b.text ?? '').join(' ');
}

function message(text: string): Response {
	return Response.json({
		id: 'msg_stub',
		type: 'message',
		role: 'assistant',
		model: 'claude-haiku-5-5',
		content: [{ type: 'text', text }],
		stop_reason: 'end_turn',
		stop_sequence: null,
		usage: { input_tokens: 1, output_tokens: 1 }
	});
}

async function messages(request: Request): Promise<Response> {
	const body = await request.json();
	const properties = body?.output_config?.format?.schema?.properties ?? {};
	if ('waist_cm' in properties) return message(JSON.stringify(estimate));
	if ('summary' in properties) return message(JSON.stringify(comparison));
	if ('kind' in properties && 'items' in properties) return message(JSON.stringify({ kind: 'meal', ...plate }));
	if (body.stream) return chat(lastSaid(body.messages));
	return Response.json(
		{ type: 'error', error: { type: 'invalid_request_error', message: 'stub: unexpected request' } },
		{ status: 400 }
	);
}

async function transcriptions(request: Request): Promise<Response> {
	const form = await request.formData();
	if (!(form.get('file') instanceof Blob)) return Response.json({ error: 'no file' }, { status: 400 });
	return Response.json({ text: transcript });
}

if (import.meta.main) {
	const port = Number(process.env.STUB_PORT ?? 8099);
	Bun.serve({
		port,
		hostname: '127.0.0.1',
		fetch(request) {
			const { pathname } = new URL(request.url);
			if (request.method === 'POST' && pathname === '/v1/messages') return messages(request);
			if (request.method === 'POST' && pathname === '/v1/audio/transcriptions') return transcriptions(request);
			return new Response('not found', { status: 404 });
		}
	});
	console.log(`provider stubs on http://127.0.0.1:${port}`);
}
