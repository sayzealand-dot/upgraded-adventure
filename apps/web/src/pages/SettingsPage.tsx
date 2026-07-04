import { useState, useEffect } from 'react';
import { authApi, settingsApi } from '@/api/endpoints';
import { Button } from '@/components/ui/Button';
import { AlertTriangle, Save, Lock, Bell, Settings2, Eye, EyeOff, Globe, ToggleLeft, ToggleRight } from 'lucide-react';
import clsx from 'clsx';
import { motion } from 'framer-motion';

type SettingsTab = 'general' | 'security' | 'notifications' | 'system';

const TABS: { key: SettingsTab; label: string; icon: typeof Globe }[] = [
  { key: 'general', label: 'General', icon: Globe },
  { key: 'security', label: 'Security', icon: Lock },
  { key: 'notifications', label: 'Notifications', icon: Bell },
  { key: 'system', label: 'System', icon: Settings2 },
];

interface SystemSetting { key: string; value: string; category?: string; }

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [siteName, setSiteName] = useState('SafeTrack Enterprise');
  const [siteDescription, setSiteDescription] = useState('Advanced threat intelligence and incident management platform');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [alertNotifications, setAlertNotifications] = useState(true);
  const [reportNotifications, setReportNotifications] = useState(true);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [systemSettings, setSystemSettings] = useState<SystemSetting[]>([]);
  const [loadingSystem, setLoadingSystem] = useState(false);

  useEffect(() => {
    if (activeTab === 'system') {
      let cancelled = false;
      async function fetchSystem() {
        setLoadingSystem(true);
        try {
          const response = await settingsApi.getAll();
          const data = response.data as any;
          const settings: SystemSetting[] = data.data || data || [];
          if (!cancelled) setSystemSettings(Array.isArray(settings) ? settings : []);
        } catch { if (!cancelled) setSystemSettings([]); }
        finally { if (!cancelled) setLoadingSystem(false); }
      }
      fetchSystem();
      return () => { cancelled = true; };
    }
  }, [activeTab]);

  const handleGeneralSave = async () => {
    setSaving(true); setSaveMessage('');
    try { await settingsApi.update('site_name', { value: siteName }); setSaveMessage('Settings saved successfully'); setTimeout(() => setSaveMessage(''), 3000); }
    catch { setSaveMessage('Failed to save settings'); }
    finally { setSaving(false); }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) { setError('All password fields are required'); return; }
    if (newPassword !== confirmPassword) { setError('New passwords do not match'); return; }
    if (newPassword.length < 8) { setError('Password must be at least 8 characters'); return; }
    setError(''); setChangingPassword(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setSaveMessage('Password changed successfully');
      setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err: any) { setError(err?.response?.data?.message || 'Failed to change password'); }
    finally { setChangingPassword(false); }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <h1 className="text-2xl font-bold text-white tracking-tight">Settings</h1>
        <p className="text-white/40 text-sm mt-1">Manage your application preferences</p>
      </motion.div>

      <div className="flex gap-1 bg-surface-850 border border-white/5 rounded-xl p-1">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button key={key} onClick={() => setActiveTab(key)} className={clsx('flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all', activeTab === key ? 'bg-safetrack-500 text-white shadow-sm' : 'text-white/40 hover:text-white hover:bg-white/5')}>
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-critical bg-critical/10 border border-critical/20 rounded-xl px-4 py-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}
      {saveMessage && (
        <div className={clsx('flex items-center gap-2 text-sm rounded-xl px-4 py-2.5 border', saveMessage.includes('successfully') ? 'text-success bg-success/10 border-success/20' : 'text-critical bg-critical/10 border-critical/20')}>
          {saveMessage}
        </div>
      )}

      {activeTab === 'general' && (
        <div className="card-premium p-6">
          <h3 className="text-base font-semibold text-white mb-4">General Settings</h3>
          <div className="space-y-4 max-w-md">
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Site Name</label>
              <input type="text" value={siteName} onChange={(e) => setSiteName(e.target.value)} className="input text-sm w-full" />
            </div>
            <div>
              <label className="block text-sm text-white/60 mb-1.5 font-medium">Site Description</label>
              <textarea value={siteDescription} onChange={(e) => setSiteDescription(e.target.value)} rows={3} className="input text-sm w-full resize-none" />
            </div>
            <Button variant="primary" onClick={handleGeneralSave} isLoading={saving}><Save className="w-4 h-4" /> Save Changes</Button>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="space-y-4">
          <div className="card-premium p-6">
            <h3 className="text-base font-semibold text-white mb-4">Change Password</h3>
            <div className="space-y-4 max-w-md">
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Current Password</label>
                <div className="relative">
                  <input type={showPasswords ? 'text' : 'password'} value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input text-sm w-full pr-10" />
                  <button type="button" onClick={() => setShowPasswords(!showPasswords)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                    {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">New Password</label>
                <input type={showPasswords ? 'text' : 'password'} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input text-sm w-full" />
              </div>
              <div>
                <label className="block text-sm text-white/60 mb-1.5 font-medium">Confirm New Password</label>
                <input type={showPasswords ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="input text-sm w-full" />
              </div>
              <Button variant="primary" onClick={handleChangePassword} isLoading={changingPassword}><Lock className="w-4 h-4" /> Update Password</Button>
            </div>
          </div>
          <div className="card-premium p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold text-white">Multi-Factor Authentication</h3>
                <p className="text-sm text-white/40 mt-0.5">Add an extra layer of security to your account</p>
              </div>
              <button onClick={() => setMfaEnabled(!mfaEnabled)} className={clsx('flex items-center gap-1.5 text-sm font-medium transition-colors', mfaEnabled ? 'text-success' : 'text-white/40')}>
                {mfaEnabled ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                {mfaEnabled ? 'Enabled' : 'Disabled'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'notifications' && (
        <div className="card-premium p-6">
          <h3 className="text-base font-semibold text-white mb-4">Notification Preferences</h3>
          <div className="space-y-4 max-w-md">
            {[
              { key: 'email', label: 'Email Notifications', desc: 'Receive updates via email', val: emailNotifications, set: setEmailNotifications },
              { key: 'alert', label: 'Alert Notifications', desc: 'Get notified of new security alerts', val: alertNotifications, set: setAlertNotifications },
              { key: 'report', label: 'Report Notifications', desc: 'Receive notifications when reports are generated', val: reportNotifications, set: setReportNotifications },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-white/80">{item.label}</p>
                  <p className="text-xs text-white/40 mt-0.5">{item.desc}</p>
                </div>
                <button onClick={() => item.set(!item.val)} className={clsx('flex items-center gap-1.5 text-sm font-medium transition-colors', item.val ? 'text-success' : 'text-white/40')}>
                  {item.val ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                  {item.val ? 'On' : 'Off'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'system' && (
        <div className="card-premium-lg overflow-hidden">
          <div className="p-6 pb-4">
            <h3 className="text-base font-semibold text-white">System Settings</h3>
          </div>
          {loadingSystem ? (
            <div className="px-6 pb-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton h-10 w-full rounded-xl" />)}
            </div>
          ) : systemSettings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12">
              <Settings2 className="w-10 h-10 text-white/10 mb-2" />
              <p className="text-white/40 text-sm">No system settings found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-premium">
                <thead>
                  <tr><th>Key</th><th>Value</th><th>Category</th></tr>
                </thead>
                <tbody>
                  {systemSettings.map((setting, idx) => (
                    <tr key={setting.key || idx}>
                      <td><span className="font-mono text-xs text-white/70">{setting.key}</span></td>
                      <td><span className="font-mono text-xs text-white/50">{setting.value}</span></td>
                      <td><span className="text-xs text-white/40">{setting.category || '-'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}