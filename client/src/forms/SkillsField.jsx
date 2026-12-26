import { CheckBox } from '../components/Field.jsx';

// The same words are used for what a job needs and what a mechanic can do.
export const SKILLS = { general: 'General', engine: 'Engine', electrical: 'Electrical' };

export function skillWords(skills) {
  return skills.map((skill) => SKILLS[skill] ?? skill).join(', ');
}

// Tick boxes for a list of skills. `onChange` receives the new list.
export function SkillsField({ label, value, error, onChange }) {
  function toggle(skill) {
    onChange(value.includes(skill) ? value.filter((one) => one !== skill) : [...value, skill]);
  }

  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {Object.entries(SKILLS).map(([skill, word]) => (
          <CheckBox key={skill} label={word} checked={value.includes(skill)} onChange={() => toggle(skill)} />
        ))}
      </div>
      {error && <p className="mt-1 text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
