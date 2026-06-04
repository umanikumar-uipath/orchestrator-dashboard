import { useEffect, useMemo, useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { Processes } from '@uipath/uipath-typescript/processes';
import { Jobs } from '@uipath/uipath-typescript/jobs';
import { Queues } from '@uipath/uipath-typescript/queues';
import type { ProcessGetResponse } from '@uipath/uipath-typescript/processes';
import type { JobGetResponse } from '@uipath/uipath-typescript/jobs';
import type { QueueGetResponse } from '@uipath/uipath-typescript/queues';

type Tab = 'processes' | 'jobs' | 'queues';

export function Dashboard() {
  const { sdk, logout } = useAuth();
  const processes = useMemo(() => new Processes(sdk), [sdk]);
  const jobs = useMemo(() => new Jobs(sdk), [sdk]);
  const queues = useMemo(() => new Queues(sdk), [sdk]);

  const [tab, setTab] = useState<Tab>('processes');
  const [processItems, setProcessItems] = useState<ProcessGetResponse[]>([]);
  const [jobItems, setJobItems] = useState<JobGetResponse[]>([]);
  const [queueItems, setQueueItems] = useState<QueueGetResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 'processes') {
        const res = await processes.getAll();
        setProcessItems(res.items as ProcessGetResponse[]);
      } else if (tab === 'jobs') {
        const res = await jobs.getAll();
        setJobItems(res.items as JobGetResponse[]);
      } else {
        const res = await queues.getAll();
        setQueueItems(res.items as QueueGetResponse[]);
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setError(`Failed to load ${tab}: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [tab]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="flex justify-between items-center px-6 py-4 bg-white border-b">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">UiPath Orchestrator Dashboard</h1>
          <p className="text-sm text-gray-500">Manage processes, jobs, and queues</p>
        </div>
        <button
          onClick={logout}
          className="text-sm text-gray-600 hover:text-gray-900"
        >
          Sign out
        </button>
      </header>

      <nav className="px-6 pt-4 flex gap-2 border-b bg-white">
        {(['processes', 'jobs', 'queues'] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px capitalize ${
              tab === t
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {t}
          </button>
        ))}
      </nav>

      <main className="p-6">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4 flex justify-between items-center">
            <span>{error}</span>
            <button
              onClick={load}
              className="ml-4 px-3 py-1 bg-white border border-red-300 rounded text-sm hover:bg-red-100"
            >
              Try again
            </button>
          </div>
        )}

        {loading && <div className="text-gray-500">Loading...</div>}

        {!loading && !error && tab === 'processes' && (
          <Table
            columns={['Name', 'Package', 'Version', 'Folder']}
            rows={processItems.map(p => [p.name, p.packageKey, p.packageVersion, p.folderName])}
            empty="No processes found."
          />
        )}

        {!loading && !error && tab === 'jobs' && (
          <Table
            columns={['Process', 'State', 'Started', 'Ended']}
            rows={jobItems.map(j => [
              j.processName,
              j.state,
              j.startTime ? new Date(j.startTime).toLocaleString() : '—',
              j.endTime ? new Date(j.endTime).toLocaleString() : '—',
            ])}
            empty="No jobs found."
          />
        )}

        {!loading && !error && tab === 'queues' && (
          <Table
            columns={['Name', 'Description', 'Max Retries', 'Folder']}
            rows={queueItems.map(q => [q.name, q.description ?? '—', q.maxNumberOfRetries, q.folderName])}
            empty="No queues found."
          />
        )}
      </main>
    </div>
  );
}

function Table({
  columns,
  rows,
  empty,
}: {
  columns: string[];
  rows: (string | number | undefined | null)[][];
  empty: string;
}) {
  if (rows.length === 0) {
    return <div className="text-gray-500">{empty}</div>;
  }
  return (
    <div className="bg-white border rounded shadow-sm overflow-x-auto">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50 text-gray-700">
          <tr>
            {columns.map(c => (
              <th key={c} className="text-left px-4 py-2 font-medium border-b">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-b last:border-0 hover:bg-gray-50">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-2 text-gray-800">
                  {cell ?? '—'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
