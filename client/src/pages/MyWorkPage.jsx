import { useState } from 'react';
import toast from 'react-hot-toast';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { Dialog } from '../components/Dialog.jsx';
import { InterruptionPrompt } from '../components/InterruptionPrompt.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { WorkCard } from '../components/WorkCard.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { DiagnosisForm } from '../forms/DiagnosisForm.jsx';
import { DoneForm } from '../forms/DoneForm.jsx';
import { useLoad } from '../hooks/useLoad.js';
import { workOf } from '../jobs.js';

export function MyWorkPage() {
  const work = useLoad('/me/work', 10);
  return <Loaded from={work}>{(data) => <MyWork work={data} reload={work.reload} />}</Loaded>;
}

function MyWork({ work: { current, paused, next, prompt }, reload }) {
  const [finishing, setFinishing] = useState(false);
  const [busy, setBusy] = useState(false);

  // For the buttons that need no form: Start, Resume and the answers to a prompt.
  async function send(path, body, message) {
    setBusy(true);
    try {
      await api.post(path, body);
      if (message) toast.success(message);
    } catch (error) {
      toast.error(error.message);
    }
    // Also after an error: the work may have changed since the page was loaded.
    await reload();
    setBusy(false);
  }

  async function finish(details) {
    await api.post(
      `/jobs/${current._id}/${current.type === 'DIAGNOSIS' ? 'diagnosis' : 'done'}`,
      details,
    );
    toast.success(`${current.jobNumber} finished`);
    setFinishing(false);
    await reload();
  }

  function answerPrompt(answer) {
    const message = answer === 'LATER' ? 'You are asked again in 5 minutes' : undefined;
    return send(`/prompts/${prompt._id}/answer`, { answer }, message);
  }

  if (prompt) return <InterruptionPrompt prompt={prompt} busy={busy} onAnswer={answerPrompt} />;

  return (
    <div className="space-y-10">
      {current && (
        <WorkCard
          title={current.status === 'ASSIGNED' ? 'Your next job' : 'You are working on'}
          job={current}
        >
          {current.status === 'ASSIGNED' ? (
            <Button
              look="main"
              size="large"
              busy={busy}
              onClick={() => send(`/jobs/${current._id}/start`)}
            >
              Start
            </Button>
          ) : (
            <Button look="main" size="large" onClick={() => setFinishing(true)}>
              {current.type === 'DIAGNOSIS' ? 'Write what you found' : 'Done'}
            </Button>
          )}
        </WorkCard>
      )}
      {paused && (
        <WorkCard title="Paused" job={paused}>
          {current ? (
            <p className="text-muted">You go back to this one after the job above.</p>
          ) : (
            <Button
              look="main"
              size="large"
              busy={busy}
              onClick={() => send(`/jobs/${paused._id}/resume`)}
            >
              Resume
            </Button>
          )}
        </WorkCard>
      )}
      {!current && !paused && (
        <section>
          <h1 className="text-[1.625rem] font-semibold">No work right now</h1>
          <p className="mt-1 text-muted">The next job appears here by itself.</p>
        </section>
      )}
      {next && (
        <section className="border-t border-line pt-4">
          <h2 className="mb-2 text-muted">Probably next</h2>
          <p className="flex flex-wrap items-center gap-3">
            <NumberPlate number={next.vehicle.registrationNo} /> {workOf(next)}
          </p>
        </section>
      )}
      {finishing && current && (
        <Dialog
          title={current.type === 'DIAGNOSIS' ? 'What did you find?' : 'What did you use?'}
          onClose={() => setFinishing(false)}
        >
          {current.type === 'DIAGNOSIS' ? (
            <DiagnosisForm onSave={finish} onCancel={() => setFinishing(false)} />
          ) : (
            <DoneForm job={current} onSave={finish} onCancel={() => setFinishing(false)} />
          )}
        </Dialog>
      )}
    </div>
  );
}
