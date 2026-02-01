import React, { useState, useRef } from 'react';
import InputSection from './components/InputSection';
import LogConsole from './components/LogConsole';
import StatsDisplay from './components/StatsDisplay';
import { LogEntry, ScrapeStatus, AnalysisStats } from './types';
import { scrapeTelegramChannel } from './services/scraper';

function App() {
  const [username, setUsername] = useState('akharinkhabar');
  const [targetDate, setTargetDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [startHour, setStartHour] = useState(8);
  const [endHour, setEndHour] = useState(10);
  
  const [status, setStatus] = useState<ScrapeStatus>(ScrapeStatus.IDLE);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [result, setResult] = useState<{ stats: AnalysisStats, postSnippets: string[] } | null>(null);
  
  const stopRef = useRef(false);

  const addLog = (log: LogEntry) => {
    setLogs(prev => [...prev, log]);
  };

  const handleStart = async () => {
    if (!username || !targetDate) return;
    
    // Reset state
    setLogs([]);
    setResult(null);
    setStatus(ScrapeStatus.RUNNING);
    stopRef.current = false;

    try {
      const data = await scrapeTelegramChannel(
        username, 
        targetDate,
        startHour, 
        endHour, 
        addLog,
        () => stopRef.current
      );

      setResult({
        stats: {
          totalPosts: data.totalPosts,
          totalViews: data.totalViews,
          channelName: username,
          targetDate: targetDate,
          startTime: `${startHour.toString().padStart(2, '0')}:00`,
          endTime: `${endHour.toString().padStart(2, '0')}:00`
        },
        postSnippets: data.postContents
      });
      setStatus(ScrapeStatus.COMPLETED);
      addLog({ timestamp: new Date().toLocaleTimeString(), message: 'Analysis completed successfully.', type: 'success' });
      
    } catch (error) {
      console.error(error);
      setStatus(ScrapeStatus.ERROR);
    }
  };

  const handleStop = () => {
    stopRef.current = true;
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 font-sans">
      <div className="max-w-2xl mx-auto">
        <header className="mb-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-telegram-100 text-telegram-600 mb-4 shadow-sm">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.48-.94-2.4-1.54-1.06-.7-.37-1.09.23-1.72.15-.16 2.78-2.55 2.83-2.76.01-.05.01-.1-.06-.14-.07-.04-.17-.03-.24-.01-.11.02-1.87 1.18-5.29 3.46-.5.34-.95.51-1.35.5-.45-.01-1.31-.25-1.95-.46-.78-.26-1.4-.4-1.35-.85.03-.24.36-.48.99-.74 3.88-1.69 6.47-2.8 7.76-3.33 3.69-1.52 4.45-1.8 4.95-1.81.11 0 .36.03.52.16.13.11.17.26.19.43 0 .07.01.25.01.27z"/>
            </svg>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">TeleAnalyzer Pro</h1>
          <p className="text-slate-500 mt-2">Advanced Telegram Channel Hourly Analysis & AI Insights</p>
        </header>

        <div className="grid gap-6">
          <InputSection
            username={username}
            setUsername={setUsername}
            targetDate={targetDate}
            setTargetDate={setTargetDate}
            startHour={startHour}
            setStartHour={setStartHour}
            endHour={endHour}
            setEndHour={setEndHour}
            disabled={status === ScrapeStatus.RUNNING}
            onStart={handleStart}
          />

          {status === ScrapeStatus.RUNNING && (
            <div className="text-center">
              <button 
                onClick={handleStop}
                className="text-sm text-red-500 hover:text-red-700 font-medium underline"
              >
                Stop Process
              </button>
            </div>
          )}

          <LogConsole logs={logs} />

          {result && status === ScrapeStatus.COMPLETED && (
            <StatsDisplay stats={result.stats} postSnippets={result.postSnippets} />
          )}
        </div>
        
        <footer className="mt-12 text-center text-xs text-slate-400">
          <p>This tool uses a public CORS proxy. If it fails, check your network connection.</p>
          <p className="mt-1">© {new Date().getFullYear()} TeleAnalyzer Pro</p>
        </footer>
      </div>
    </div>
  );
}

export default App;