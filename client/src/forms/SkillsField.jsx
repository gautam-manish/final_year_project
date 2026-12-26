import { ErrorText } from '../components/ErrorText.jsx';
import { CheckBox } from '../components/Field.jsx';

// ['general', 'engine'] becomes "General, engine".
export function skillWords(skills) {
  const words = skills.join(', ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

// Tick boxes for the skills a job needs. `skills` are the ones the garage's mechanics have.
export function SkillsField({ label, skills, value, error, onChange }) {
  // A skill nobody has any more stays visible as long as it is chosen.
  const choices = [...new Set([...skills, ...value])];

  function toggle(skill) {
    onChange(value.includes(skill) ? value.filter((one) => one !== skill) : [...value, skill]);
  }

  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {choices.map((skill) => (
          <CheckBox
            key={skill}
            label={skillWords([skill])}
            checked={value.includes(skill)}
            onChange={() => toggle(skill)}
          />
        ))}
      </div>
      {error && <ErrorText>{error}</ErrorText>}
    </fieldset>
  );
}
