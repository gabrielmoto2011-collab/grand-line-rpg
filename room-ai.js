const RoomAI = (() => {
  let worker;
  let generating = false;

  // Runs in a worker so the room, audio and chat stay responsive during inference.
  function workerMain() {
    const model = 'onnx-community/Qwen2.5-0.5B-Instruct-ONNX-MHA';
    const revision = 'b1e71b59c0c33ee49eb562303578961795624293';
    const runtime = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
    let generator;
    let lastPercent = -1;
    self.onmessage = async ({ data: question }) => {
      try {
        if (!generator) {
          const { env, pipeline } = await import(runtime);
          env.allowLocalModels = false;
          env.useBrowserCache = typeof caches !== 'undefined';
          env.backends.onnx.wasm.numThreads = 1;
          generator = await pipeline('text-generation', model, {
            device: 'wasm',
            dtype: 'q8',
            revision,
            progress_callback: progress => {
              if (progress.status !== 'progress' || !progress.file?.endsWith('.onnx')) return;
              const percent = Math.floor(progress.progress / 5) * 5;
              if (!Number.isFinite(percent) || lastPercent === percent) return;
              lastPercent = percent;
              self.postMessage({ progress: 'Preparando o modelo no navegador… ' + percent + '%' });
            }
          });
        }
        self.postMessage({ progress: 'Gerando a resposta…' });
        const conversation = [
          {
            role: 'system',
            content: 'Você é um ajudante de aventuras de RPG de piratas. Responda em português brasileiro, em poucas frases claras. Ajude com ideias de cenas, ilhas, personagens originais, interpretação e regras gerais de RPG. Trate perguntas fora de RPG como fora do seu papel. Mantenha a resposta adequada para adolescentes, sem instruções perigosas ou conteúdo explícito. Se não souber, diga isso. As decisões e regras da campanha são do mestre.'
          },
          { role: 'user', content: question }
        ];
        const [result] = await generator(conversation, { max_new_tokens: 110, do_sample: false, repetition_penalty: 1.12 });
        const reply = result?.generated_text?.at(-1);
        const answer = reply?.role === 'assistant' ? reply.content.trim() : '';
        if (!answer) throw new Error('Empty local generation');
        self.postMessage({ answer });
      } catch {
        self.postMessage({ failed: true });
      }
    };
  }

  function ask(question, progress) {
    if (generating) return Promise.reject(new Error('Há uma resposta em andamento.'));
    return new Promise((resolve, reject) => {
      if (!worker) {
        const source = new Blob(['(' + workerMain.toString() + ')();'], { type: 'text/javascript' });
        const url = URL.createObjectURL(source);
        try { worker = new Worker(url, { type: 'module' }); }
        finally { URL.revokeObjectURL(url); }
      }
      generating = true;
      const timeout = setTimeout(() => finish(null), 240000);
      function finish(answer) {
        clearTimeout(timeout);
        worker.onmessage = null;
        worker.onerror = null;
        generating = false;
        if (answer) {
          resolve(answer);
        } else {
          worker.terminate();
          worker = null;
          reject(new Error('O modelo não respondeu neste navegador.'));
        }
      }
      worker.onmessage = ({ data }) => {
        if (data.progress) progress(data.progress);
        else finish(data.answer);
      };
      worker.onerror = () => finish(null);
      try { worker.postMessage(question); }
      catch { finish(null); }
    });
  }

  return { ask };
})();
