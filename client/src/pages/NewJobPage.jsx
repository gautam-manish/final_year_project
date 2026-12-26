import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { ChoiceButtons } from '../components/ChoiceButtons.jsx';
import { ErrorText, goToFirstError } from '../components/ErrorText.jsx';
import { CheckBox, Field } from '../components/Field.jsx';
import { JobPreview } from '../components/JobPreview.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { checkNewJob } from '../forms/newJob.js';
import { ServicePicker } from '../forms/ServicePicker.jsx';
import { VehiclePicker } from '../forms/VehiclePicker.jsx';
import { vehicleName } from '../jobs.js';

const EMPTY_JOB = {
  customer: null,
  vehicle: null,
  kind: 'SERVICES',
  services: [],
  reportedProblem: '',
  hasDeadline: false,
  deadline: '',
};
const KINDS = [
  ['SERVICES', 'Services from the catalogue'],
  ['DIAGNOSIS', 'Needs diagnosis'],
];

export function NewJobPage() {
  const [job, setJob] = useState(EMPTY_JOB);
  const [errors, setErrors] = useState({});
  const steps = useRef(null);
  const navigate = useNavigate();
  const checked = checkNewJob(job);

  function change(changes) {
    setJob((old) => ({ ...old, ...changes }));
    setErrors({});
  }

  function showErrors(newErrors) {
    flushSync(() => setErrors(newErrors));
    goToFirstError(steps.current);
  }

  async function register() {
    if (checked.errors) return showErrors(checked.errors);
    try {
      const saved = await api.post('/jobs', checked.body);
      toast.success(`${saved.jobNumber} registered`);
      navigate(`/jobs/${saved._id}`);
    } catch (error) {
      showErrors({ ...error.fields, form: error.message });
    }
  }

  return (
    <>
      <PageHeader title="New job" back={{ to: '/', label: 'Queue' }} />
      <div className="grid items-start gap-x-10 gap-y-8 lg:grid-cols-[1fr_19rem]">
        <div ref={steps}>
          <Step title="Vehicle" error={errors.vehicle}>
            {job.vehicle ? (
              <ChosenVehicle
                job={job}
                onChange={() => change({ customer: null, vehicle: null, services: [] })}
              />
            ) : (
              <VehiclePicker onPick={(picked) => change({ ...picked, services: [] })} />
            )}
          </Step>
          {job.vehicle && (
            <>
              <Step title="Work">
                <ChoiceButtons
                  label="What does the vehicle need?"
                  choices={KINDS}
                  value={job.kind}
                  onChange={(kind) => change({ kind })}
                />
                {job.kind === 'SERVICES' && (
                  <ServicePicker
                    vehicleType={job.vehicle.type}
                    chosen={job.services}
                    error={errors.services}
                    onChange={(services) => change({ services })}
                  />
                )}
                <Field
                  className="mt-5"
                  as="textarea"
                  label="What the customer says"
                  hint={job.kind === 'SERVICES' ? 'Can stay empty' : undefined}
                  value={job.reportedProblem}
                  error={errors.reportedProblem}
                  onChange={(event) => change({ reportedProblem: event.target.value })}
                />
              </Step>
              <Step title="Deadline">
                <CheckBox
                  label="The customer must have it back by a certain time"
                  hint="Such a job may go before others, so tick this only if it is really so."
                  checked={job.hasDeadline}
                  onChange={(event) => change({ hasDeadline: event.target.checked, deadline: '' })}
                />
                {job.hasDeadline && (
                  <Field
                    className="mt-4"
                    label="Must be ready by"
                    type="datetime-local"
                    value={job.deadline}
                    error={errors.deadline}
                    onChange={(event) => change({ deadline: event.target.value })}
                  />
                )}
              </Step>
            </>
          )}
        </div>
        <JobPreview body={checked.body} error={errors.form} onRegister={register} />
      </div>
    </>
  );
}

function Step({ title, error, children }) {
  return (
    <section className="border-t border-line py-6 last:border-b">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
      {error && <ErrorText role="alert">{error}</ErrorText>}
    </section>
  );
}

function ChosenVehicle({ job: { customer, vehicle }, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <NumberPlate number={vehicle.registrationNo} size="large" />
      <p>
        <span className="font-medium">{vehicleName(vehicle)}</span>
        <span className="block text-muted">
          {customer.name}, {customer.phone}
        </span>
      </p>
      <Button className="ml-auto" onClick={onChange}>
        Choose another
      </Button>
    </div>
  );
}
