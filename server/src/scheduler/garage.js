// Reads the garage from the database in the shape scheduler.js works with.
import { ACTIVE_STATUSES, Job } from '../models/Job.js';
import { OPEN_PROMPTS, Prompt, REFUSED_PROMPTS } from '../models/Prompt.js';
import { ROLES, User } from '../models/User.js';
import { getSettings } from '../services/settings.js';
import { toWorkingMinutes } from './clock.js';

// Everything the pages show about a job in the queue. No prices: mechanics see this too.
const JOB_FIELDS = `jobNumber type status services customer vehicle mechanic reportedProblem
  diagnosisNotes estimateMinutes requiredSkills parts.part parts.quantity parts.reservedQty
  arrivedAt deadline quotedReadyFrom quotedReadyTo startedAt lastResumedAt pausedAt
  workedMinutes pausedMinutes history.status history.at`;
const JOB_NAMES = [
  { path: 'customer', select: 'name phone' },
  { path: 'vehicle', select: 'registrationNo type make model' },
  { path: 'services', select: 'name' },
  { path: 'parts.part', select: 'name unit' },
];

export function findJobs(filter) {
  return Job.find(filter).select(JOB_FIELDS).populate(JOB_NAMES).lean();
}

// A job as the pages get it. The history is only needed to draw the day.
export function withoutHistory(record) {
  if (!record) return null;
  const { history, ...job } = record;
  return job;
}

// Returns { now, settings, mechanics, queue }, with `now` in working minutes. Every job and
// mechanic also carries its database record; scheduler.js never looks at that.
export async function loadGarage(date) {
  const settings = (await getSettings()).toObject();
  const [records, users, prompts] = await Promise.all([
    findJobs({ status: { $in: ['READY', ...ACTIVE_STATUSES] } }),
    User.find({ role: ROLES.MECHANIC, active: true }).sort({ name: 1, _id: 1 }).lean(),
    Prompt.find({ status: { $in: OPEN_PROMPTS } }).lean(),
  ]);

  const jobs = records.map((record) => toSchedulerJob(record, settings));
  const mechanics = await Promise.all(
    users.map((user) => toSchedulerMechanic(user, jobs, prompts, settings)),
  );
  const queue = jobs.filter((job) => job.status === 'READY');
  return { now: toWorkingMinutes(date, settings), settings, mechanics, queue };
}

// Ids become text, because two ObjectIds of the same record are not equal with ===.
export function toSchedulerJob(record, settings) {
  const toMinutes = (date) => (date ? toWorkingMinutes(date, settings) : null);
  return {
    id: String(record._id),
    jobNumber: record.jobNumber,
    status: record.status,
    estimate: record.estimateMinutes,
    skills: record.requiredSkills,
    arrivedAt: toMinutes(record.arrivedAt),
    deadline: toMinutes(record.deadline),
    resumedAt: toMinutes(record.lastResumedAt),
    workedMinutes: record.workedMinutes,
    pausedMinutes: record.pausedMinutes,
    record,
  };
}

async function toSchedulerMechanic(user, jobs, prompts, settings) {
  const own = jobs.filter((job) => String(job.record.mechanic) === String(user._id));
  const prompt = prompts.find((each) => each.mechanic.equals(user._id)) ?? null;
  return {
    id: String(user._id),
    skills: user.skills,
    onDuty: user.onDuty,
    currentJob: own.find((job) => ['ASSIGNED', 'IN_PROGRESS'].includes(job.status)) ?? null,
    pausedJob: own.find((job) => job.status === 'PAUSED') ?? null,
    promptJobId: prompt && String(prompt.quickJob),
    cooldownUntil: await findCooldownEnd(user._id, settings),
    record: user,
    prompt,
  };
}

async function findCooldownEnd(mechanicId, settings) {
  const refused = await Prompt.findOne({
    mechanic: mechanicId,
    status: { $in: REFUSED_PROMPTS },
  }).sort({ answeredAt: -1 });
  if (!refused) return null;
  return toWorkingMinutes(refused.answeredAt, settings) + settings.declineCooldown;
}
