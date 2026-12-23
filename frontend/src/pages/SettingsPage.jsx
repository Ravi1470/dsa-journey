import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Upload, ShieldCheck, KeyRound, User, Database } from 'lucide-react';
import { authApi, datasetApi, plannerApi, progressApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, updateUser } = useAuth();
  const queryClient = useQueryClient();

  const [name, setName] = useState(user?.name || '');
  const [theme, setTheme] = useState(user?.themePreference || 'dark');
  const [profileMsg, setProfileMsg] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordMsg, setPasswordMsg] = useState('');
  const [passwordErr, setPasswordErr] = useState('');

  const [importMsg, setImportMsg] = useState('');

  const { data: report } = useQuery({
    queryKey: ['datasetReport'],
    queryFn: datasetApi.report
  });

  const { data: planner } = useQuery({
    queryKey: ['planner'],
    queryFn: plannerApi.get
  });

  const profileMutation = useMutation({
    mutationFn: () => authApi.updateProfile({ name, themePreference: theme }),
    onSuccess: (updated) => {
      updateUser(updated);
      setProfileMsg('Profile updated!');
      setTimeout(() => setProfileMsg(''), 3000);
    }
  });

  const passwordMutation = useMutation({
    mutationFn: () => authApi.updatePassword({ currentPassword, newPassword }),
    onSuccess: () => {
      setCurrentPassword('');
      setNewPassword('');
      setPasswordErr('');
      setPasswordMsg('Password updated successfully!');
      setTimeout(() => setPasswordMsg(''), 3000);
    },
    onError: (err) => {
      setPasswordErr(err.response?.data?.message || 'Could not update password');
    }
  });

  const handleExportCsv = async () => {
    const blob = await progressApi.exportCsv();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dsa-journey-progress.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = async () => {
    const backup = await progressApi.exportJson();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'dsa-journey-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await progressApi.importJson(file);
    setImportMsg(`Restored ${res.restoredProgress} progress items and ${res.restoredRevisions} revisions.`);
    queryClient.invalidateQueries();
  };

  const handleImportDataset = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await datasetApi.importDataset(file);
    setImportMsg(`Dataset import: inserted ${res.inserted}, updated ${res.updated}, total ${res.totalInDatabase}.`);
    queryClient.invalidateQueries();
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Settings</h1>
        <p className="text-sm text-text-secondary">
          Manage your profile, security, theme preference, backups, and dataset validation.
        </p>
      </div>

      {/* Profile & Theme */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          profileMutation.mutate();
        }}
        className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
          <User className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">User Profile & Theme</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-text-secondary mb-1.5">Display Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary mb-1.5">Theme Preference</label>
            <select
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary"
            >
              <option value="dark">Dark Mode (Default)</option>
              <option value="light">Light Mode</option>
            </select>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-xs text-status-success">{profileMsg}</span>
          <button
            type="submit"
            disabled={profileMutation.isPending}
            className="rounded-lg bg-accent px-4 py-2 text-xs font-medium text-white hover:bg-accent-hover"
          >
            Save Profile
          </button>
        </div>
      </form>

      {/* Password */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          passwordMutation.mutate();
        }}
        className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-4"
      >
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
          <KeyRound className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Update Password</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-text-secondary mb-1.5">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary mb-1.5">New Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full rounded-lg border border-border-subtle bg-bg-main px-3 py-2 text-sm text-text-primary"
            />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className={`text-xs ${passwordErr ? 'text-status-error' : 'text-status-success'}`}>
            {passwordErr || passwordMsg}
          </span>
          <button
            type="submit"
            disabled={passwordMutation.isPending}
            className="rounded-lg border border-border-subtle bg-bg-main px-4 py-2 text-xs font-medium text-text-primary hover:border-accent"
          >
            Update Password
          </button>
        </div>
      </form>

      {/* Export / Backup / Restore */}
      <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 border-b border-border-subtle pb-3">
          <Download className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">Export, Backup & Restore</h2>
        </div>

        {planner && (
          <p className="text-xs text-text-secondary">
            Current Study Goals: <strong className="text-text-primary">{planner.dailyTarget}/day</strong> •{' '}
            <strong className="text-text-primary">{planner.weeklyTarget}/week</strong> • Revision schedule:{' '}
            <span className="font-mono text-text-primary">{planner.revisionIntervals}</span> days.
          </p>
        )}

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 text-xs font-medium text-white hover:bg-accent-hover"
          >
            <Download className="h-3.5 w-3.5" />
            Export Progress CSV
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-main px-3.5 py-2 text-xs font-medium text-text-primary hover:border-accent"
          >
            <Download className="h-3.5 w-3.5" />
            Download JSON Backup
          </button>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-main px-3.5 py-2 text-xs font-medium text-text-primary hover:border-accent cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            Restore JSON Backup
            <input type="file" accept=".json" onChange={handleImportBackup} className="hidden" />
          </label>
        </div>

        {importMsg && (
          <div className="rounded-lg border border-status-success/30 bg-status-success/10 px-3 py-2 text-xs text-status-success">
            {importMsg}
          </div>
        )}
      </div>

      {/* Dataset Validation Report & Maintenance */}
      {report && (
        <div className="rounded-xl border border-border-subtle bg-bg-card p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-border-subtle pb-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-accent" />
              <h2 className="text-sm font-semibold text-text-primary">Dataset Validation Report</h2>
            </div>
            <label className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-main px-3 py-1.5 text-xs font-medium text-text-primary hover:border-accent cursor-pointer">
              <Upload className="h-3.5 w-3.5" />
              Import Dataset (JSON/CSV)
              <input type="file" accept=".json,.csv" onChange={handleImportDataset} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-bg-main border border-border-subtle p-3">
              <div className="text-text-secondary">Total Questions</div>
              <div className="mt-1 text-lg font-semibold text-text-primary">{report.totalQuestions}</div>
            </div>
            <div className="rounded-lg bg-bg-main border border-border-subtle p-3">
              <div className="text-text-secondary flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-status-success" /> Verified LeetCode
              </div>
              <div className="mt-1 text-lg font-semibold text-status-success">{report.verifiedLeetCode}</div>
            </div>
            <div className="rounded-lg bg-bg-main border border-border-subtle p-3">
              <div className="text-text-secondary">Verified GFG</div>
              <div className="mt-1 text-lg font-semibold text-status-success">{report.verifiedGfg}</div>
            </div>
            <div className="rounded-lg bg-bg-main border border-border-subtle p-3">
              <div className="text-text-secondary">Verified TUF</div>
              <div className="mt-1 text-lg font-semibold text-accent">{report.verifiedTuf}</div>
            </div>
            <div className="rounded-lg bg-bg-main border border-border-subtle p-3">
              <div className="text-text-secondary">Unverified Links</div>
              <div className="mt-1 text-lg font-semibold text-status-warning">{report.unverifiedLinks}</div>
            </div>
            <div className="rounded-lg bg-bg-main border border-border-subtle p-3">
              <div className="text-text-secondary">Missing Links</div>
              <div className="mt-1 text-lg font-semibold text-status-error">{report.missingLinks}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
