import React, { useEffect, useRef } from 'react';
import { LogEntry } from '../types';

interface LogConsoleProps {
  logs: LogEntry[];
}

const LogConsole: React.FC<LogConsoleProps> = ({ logs }) => {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [logs]);

  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 h-96 overflow-y-auto custom-scrollbar font-mono text-xs shadow-inner leading-relaxed">
      {logs.length === 0 && (
        <div className="text-slate-500 italic text-center mt-20">Ready to start analysis...</div>
      )}
      {logs.map((log, index) => (
        <div key={index} className="mb-1 border-b border-slate-800/50 pb-1 last:border-0">
          <span className="text-slate-500 mr-2 inline-block w-20">[{log.timestamp}]</span>
          <span className={`
            ${log.type === 'error' ? 'text-red-500 font-bold' : ''}
            ${log.type === 'rejected' ? 'text-red-400' : ''}
            ${log.type === 'success' ? 'text-green-400 font-medium' : ''}
            ${log.type === 'warning' ? 'text-yellow-400' : ''}
            ${log.type === 'info' ? 'text-slate-300' : ''}
          `}>
            {log.type === 'success' && '✅ '}
            {log.type === 'rejected' && '⛔ '}
            {log.type === 'error' && '✕ '}
            {log.type === 'warning' && '⚠ '}
            {log.message}
          </span>
        </div>
      ))}
      <div ref={endRef} />
    </div>
  );
};

export default LogConsole;