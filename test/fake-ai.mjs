// Stands in for Cloudflare's models in the tests. What the test "says" decides what the model answers:
// text that is JSON comes back as the answer, and a few words ask for a failure.
import { WorkerEntrypoint } from 'cloudflare:workers';
export class Fake extends WorkerEntrypoint {
  async run(model, input) {
    if (model.includes('whisper')) return { text: ` ${input.audio.length} ${input.language || '-'} ${input.initial_prompt || '-'} ` };
    const text = input.messages.at(-1).content.split('"""')[1].trim();
    if (text === 'quota') throw new Error('3036: You have used up your daily free allocation of 10,000 neurons.');
    if (text === 'busy') throw new Error('3040: Capacity temporarily exceeded, please try again.');
    if (text.startsWith('plain') && input.response_format) throw new Error('5006: Error: bad input');
    if (text === 'prompt') return { choices: [{ message: { content: JSON.stringify({ actions: [{ do: 'note', title: 'x', text: input.messages.at(-1).content }] }) } }] };
    return { choices: [{ message: { content: text.replace(/^plain /, '') } }] };
  }
}
export default { fetch: () => new Response('fake') };
