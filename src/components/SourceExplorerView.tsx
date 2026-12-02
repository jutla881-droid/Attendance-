import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search } from 'lucide-react';
import { AndroidProjectFile } from '../types/attendance';
import { triggerFileDownload } from '../utils/zipExporter';

interface SourceExplorerViewProps {
  files: AndroidProjectFile[];
  selectedFilePath: string;
  onSelectFile: (path: string) => void;
}

const FOLDER_ORDER: AndroidProjectFile['folder'][] = [
  'Jetpack Compose UI',
  'Automation Engine',
  'Data & Security',
  'Manifest & XML',
  'Gradle',
];

export const SourceExplorerView: React.FC<SourceExplorerViewProps> = ({
  files,
  selectedFilePath,
  onSelectFile,
}) => {
  const [search, setSearch] = useState('');
  const [copied, setCopied] = useState(false);

  const selectedFile = useMemo(
    () => files.find((f) => f.path === selectedFilePath) ?? files[0],
    [files, selectedFilePath]
  );

  const groupedFiles = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? files.filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            f.path.toLowerCase().includes(q) ||
            f.summary.toLowerCase().includes(q)
        )
      : files;

    return FOLDER_ORDER.map((folder) => ({
      folder,
      items: filtered.filter((f) => f.folder === folder),
    })).filter((g) => g.items.length > 0);
  }, [files, search]);

  const lines = useMemo(() => selectedFile.content.split('\n'), [selectedFile]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(selectedFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback if clipboard API is blocked
    }
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([selectedFile.content], { type: 'text/plain;charset=utf-8' });
    triggerFileDownload(blob, selectedFile.name);
  };

  return (
    <div className="grid grid-cols-1 overflow-hidden rounded-2xl border border-[#E2E7EE] bg-white lg:grid-cols-[290px_1fr]">
      {/* Left Sidebar File Tree */}
      <aside className="flex flex-col border-b border-[#E2E7EE] bg-[#FAFBFD] lg:h-[740px] lg:border-b-0 lg:border-r">
        <div className="border-b border-[#E2E7EE] p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[14px] font-semibold text-[#111827]">Android Project Files</h2>
            <span className="font-mono text-[11px] text-[#64748B] tabular-nums">
              {files.length} files
            </span>
          </div>
          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter Kotlin or XML files..."
              className="h-8.5 w-full rounded-lg border border-[#D8DFE8] bg-white pl-8 pr-3 text-[12.5px] text-[#111827] focus:border-[#1B6B50] focus:outline-none"
            />
          </div>
        </div>

        <div className="thin-scroll flex-1 overflow-y-auto p-3 space-y-5">
          {groupedFiles.map((group) => (
            <div key={group.folder}>
              <p className="px-2.5 text-[11px] font-semibold text-[#64748B]">{group.folder}</p>
              <div className="mt-1.5 space-y-0.5">
                {group.items.map((file) => {
                  const active = file.path === selectedFile.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => onSelectFile(file.path)}
                      className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition-colors ${
                        active
                          ? 'bg-[#E3F2EC] font-semibold text-[#114835]'
                          : 'text-[#334155] hover:bg-[#EFF3F7]'
                      }`}
                    >
                      <FileCode2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          active ? 'text-[#1B6B50]' : 'text-[#94A3B8]'
                        }`}
                      />
                      <span className="truncate font-mono text-[12px]">{file.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </aside>

      {/* Right Code Editor Pane */}
      <div className="flex min-w-0 flex-col lg:h-[740px]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E7EE] bg-white px-5 py-3.5">
          <div className="min-w-0">
            <p className="truncate font-mono text-[12.5px] font-semibold text-[#111827]">
              {selectedFile.path}
            </p>
            <p className="mt-0.5 text-[12.5px] text-[#475569]">{selectedFile.summary}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[#D8DFE8] bg-white px-3 text-[12px] font-medium text-[#1F2937] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#64748B]" />
                  <span>Copy File</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadSingle}
              className="flex h-9 items-center gap-1.5 rounded-lg border border-[#D8DFE8] bg-white px-3 text-[12px] font-medium text-[#1F2937] hover:bg-[#F8FAFC] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-[#64748B]" />
              <span>Save</span>
            </button>
          </div>
        </div>

        {/* Code Viewport */}
        <div className="thin-scroll flex-1 overflow-auto bg-[#0F172A] p-4 text-[12.5px] leading-6 text-[#E2E8F0]">
          <table className="w-full border-collapse font-mono">
            <tbody>
              {lines.map((line, index) => (
                <tr key={index} className="hover:bg-white/[0.03]">
                  <td className="w-12 select-none pr-4 text-right align-top text-[11.5px] text-[#64748B] tabular-nums">
                    {index + 1}
                  </td>
                  <td className="whitespace-pre text-[#E2E8F0]">{highlightLine(line)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer metadata */}
        <div className="flex items-center justify-between border-t border-[#E2E7EE] bg-[#FAFBFD] px-5 py-2.5 text-[12px] text-[#64748B]">
          <span>
            {selectedFile.folder} · {selectedFile.language.toUpperCase()}
          </span>
          <span className="font-mono tabular-nums">{lines.length} lines</span>
        </div>
      </div>
    </div>
  );
};

function highlightLine(line: string): React.ReactNode {
  const trimmed = line.trim();
  if (trimmed.startsWith('//') || trimmed.startsWith('/*') || trimmed.startsWith('*') || trimmed.startsWith('<!--')) {
    return <span className="text-[#94A3B8]">{line}</span>;
  }

  // Lightweight safe token coloring for Kotlin / XML
  const parts = line.split(/(".*?"|\b(?:package|import|class|object|interface|fun|val|var|override|private|suspend|return|if|else|when|for|while|null|true|false|data|enum|abstract|companion|const|try|finally)\b|@[A-Za-z0-9_]+)/g);

  return parts.map((part, idx) => {
    if (!part) return null;
    if (part.startsWith('"') && part.endsWith('"')) {
      return (
        <span key={idx} className="text-[#86EFAC]">
          {part}
        </span>
      );
    }
    if (part.startsWith('@')) {
      return (
        <span key={idx} className="text-[#FCD34D]">
          {part}
        </span>
      );
    }
    if (
      /^(package|import|class|object|interface|fun|val|var|override|private|suspend|return|if|else|when|for|while|null|true|false|data|enum|abstract|companion|const|try|finally)$/.test(
        part
      )
    ) {
      return (
        <span key={idx} className="text-[#93C5FD]">
          {part}
        </span>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}
