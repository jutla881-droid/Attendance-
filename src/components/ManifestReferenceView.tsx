import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { AndroidProjectFile } from '../types/attendance';

interface ManifestReferenceViewProps {
  files: AndroidProjectFile[];
  onOpenSourceFile: (path: string) => void;
}

const PERMISSION_MATRIX = [
  {
    permission: 'BIND_ACCESSIBILITY_SERVICE',
    apiLevel: 'API 26+',
    purpose: 'Allows AttendanceAccessibilityService to read target app window text and click attendance controls during active sessions.',
    settingsIntent: 'Settings.ACTION_ACCESSIBILITY_SETTINGS',
    detectionApi: 'Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES',
  },
  {
    permission: 'SCHEDULE_EXACT_ALARM',
    apiLevel: 'API 31+ (Android 12)',
    purpose: 'Required to call AlarmManager.setExactAndAllowWhileIdle() for minute-accurate check-in triggers.',
    settingsIntent: 'Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM',
    detectionApi: 'AlarmManager.canScheduleExactAlarms()',
  },
  {
    permission: 'REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    apiLevel: 'API 26+',
    purpose: 'Requests Doze mode exemption so scheduled morning alarms are not deferred by OEM battery management.',
    settingsIntent: 'Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
    detectionApi: 'PowerManager.isIgnoringBatteryOptimizations()',
  },
  {
    permission: 'POST_NOTIFICATIONS',
    apiLevel: 'API 33+ (Android 13)',
    purpose: 'Delivers IMPORTANCE_HIGH manual-action alerts if the screen is locked, OTP/biometrics appear, or 15s timeout fires.',
    settingsIntent: 'ActivityResultContracts.RequestPermission()',
    detectionApi: 'ContextCompat.checkSelfPermission()',
  },
  {
    permission: 'RECEIVE_BOOT_COMPLETED',
    apiLevel: 'API 26+',
    purpose: 'Lets BootCompletedReceiver reschedule exact alarms after device restart or timezone updates.',
    settingsIntent: 'Install-time manifest grant',
    detectionApi: 'Implicit (system broadcast)',
  },
  {
    permission: 'WAKE_LOCK & QUERY_ALL_PACKAGES',
    apiLevel: 'API 26+ / 30+',
    purpose: 'Briefly wakes CPU on alarm delivery and lists launchable installed apps in the Setup app picker.',
    settingsIntent: 'Install-time / <queries> launcher filter',
    detectionApi: 'PackageManager.queryIntentActivities()',
  },
];

export const ManifestReferenceView: React.FC<ManifestReferenceViewProps> = ({
  files,
  onOpenSourceFile,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const manifestFile = files.find((f) => f.name === 'AndroidManifest.xml');
  const accessibilityFile = files.find((f) => f.name === 'accessibility_service_config.xml');

  const copyContent = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures in restricted frames
    }
  };

  return (
    <div className="space-y-8">
      <div className="max-w-3xl">
        <h1 className="text-[28px] font-bold tracking-tight text-[#111827] [text-wrap:balance]">
          AndroidManifest.xml & Accessibility Service Config
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
          Complete manifest declarations, XML service metadata, and Android Settings intent mappings verified for compileSdk 35 (Android 15) down to minSdk 26 (Android 8.0).
        </p>
      </div>

      {/* Permissions Matrix Table */}
      <div className="overflow-hidden rounded-2xl border border-[#E2E7EE] bg-white">
        <div className="border-b border-[#E2E7EE] px-6 py-4">
          <h2 className="text-[15px] font-semibold text-[#111827]">
            Declared Permissions & Runtime Verification APIs
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-left text-[13px]">
            <thead>
              <tr className="border-b border-[#E2E7EE] bg-[#FAFBFD] text-[12px] font-semibold text-[#475569]">
                <th className="px-6 py-3">Permission / Capability</th>
                <th className="px-4 py-3">API Level</th>
                <th className="px-4 py-3">Purpose</th>
                <th className="px-6 py-3">Settings Intent / Detection API</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2F6]">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.permission} className="align-top hover:bg-[#FAFBFD]">
                  <td className="px-6 py-3.5 font-mono text-[12px] font-medium text-[#111827]">
                    {row.permission}
                  </td>
                  <td className="px-4 py-3.5 whitespace-nowrap text-[12.5px] text-[#475569] tabular-nums">
                    {row.apiLevel}
                  </td>
                  <td className="px-4 py-3.5 text-[#334155] leading-relaxed">{row.purpose}</td>
                  <td className="px-6 py-3.5 font-mono text-[11.5px] text-[#475569]">
                    <div className="text-[#1B6B50]">{row.settingsIntent}</div>
                    <div className="mt-1 text-[#64748B]">{row.detectionApi}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Side-by-side XML Code Panels */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {manifestFile && (
          <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E7EE] bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E7EE] px-5 py-3.5">
              <div>
                <h3 className="font-mono text-[13px] font-semibold text-[#111827]">
                  AndroidManifest.xml
                </h3>
                <p className="text-[12px] text-[#64748B]">{manifestFile.path}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenSourceFile(manifestFile.path)}
                  className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#1B6B50] hover:bg-[#E3F2EC]"
                >
                  Open in Explorer
                </button>
                <button
                  type="button"
                  onClick={() => copyContent('manifest', manifestFile.content)}
                  className="flex items-center gap-1.5 rounded-lg border border-[#D8DFE8] px-3 py-1.5 text-[12px] font-medium text-[#1F2937] hover:bg-[#F8FAFC]"
                >
                  {copiedId === 'manifest' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="thin-scroll max-h-[480px] flex-1 overflow-auto bg-[#0F172A] p-4 font-mono text-[12px] leading-6 text-[#E2E8F0]">
              {manifestFile.content}
            </pre>
          </div>
        )}

        {accessibilityFile && (
          <div className="flex flex-col overflow-hidden rounded-2xl border border-[#E2E7EE] bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-[#E2E7EE] px-5 py-3.5">
              <div>
                <h3 className="font-mono text-[13px] font-semibold text-[#111827]">
                  accessibility_service_config.xml
                </h3>
                <p className="text-[12px] text-[#64748B]">{accessibilityFile.path}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenSourceFile(accessibilityFile.path)}
                  className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#1B6B50] hover:bg-[#E3F2EC]"
                >
                  Open in Explorer
                </button>
                <button
                  type="button"
                  onClick={() => copyContent('a11y', accessibilityFile.content)}
                  className="flex items-center gap-1.5 rounded-lg border border-[#D8DFE8] px-3 py-1.5 text-[12px] font-medium text-[#1F2937] hover:bg-[#F8FAFC]"
                >
                  {copiedId === 'a11y' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#15803D]" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <pre className="thin-scroll max-h-[480px] flex-1 overflow-auto bg-[#0F172A] p-4 font-mono text-[12px] leading-6 text-[#E2E8F0]">
              {accessibilityFile.content}
            </pre>
            <div className="border-t border-[#E2E7EE] bg-[#FAFBFD] p-5 space-y-2.5 text-[13px] text-[#334155]">
              <p className="font-semibold text-[#111827]">Why these accessibility flags matter</p>
              <p className="leading-relaxed text-[#475569]">
                <code className="font-mono text-[12px] text-[#111827]">canRetrieveWindowContent=&quot;true&quot;</code>{' '}
                enables reading visible button text and EditText nodes, while{' '}
                <code className="font-mono text-[12px] text-[#111827]">canPerformGestures=&quot;false&quot;</code>{' '}
                adheres to least-privilege design by relying strictly on semantic{' '}
                <code className="font-mono text-[12px] text-[#111827]">ACTION_SET_TEXT</code> and{' '}
                <code className="font-mono text-[12px] text-[#111827]">ACTION_CLICK</code> node actions.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
