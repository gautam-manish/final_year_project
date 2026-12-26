import toast from 'react-hot-toast';
import { api } from '../api/client.js';
import { Loaded } from '../components/Loaded.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { SettingsForm } from '../forms/SettingsForm.jsx';
import { useLoad } from '../hooks/useLoad.js';

export function SettingsPage() {
  const settings = useLoad('/settings');

  async function saveSettings(values) {
    await api.put('/settings', values);
    await settings.reload();
    toast.success('Settings saved');
  }

  return (
    <>
      <PageHeader title="Settings" note="The scheduler uses these the next time it runs." />
      <Loaded from={settings}>
        {(data) => <SettingsForm settings={data} onSave={saveSettings} />}
      </Loaded>
    </>
  );
}
