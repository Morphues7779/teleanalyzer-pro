import React, { useState } from 'react';
import { AnalysisStats } from '../types';
import { generateChannelReport } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';

interface StatsDisplayProps {
  stats: AnalysisStats;
  postSnippets: string[];
}

const StatsDisplay: React.FC<StatsDisplayProps> = ({ stats, postSnippets }) => {
  const [report, setReport] = useState<string | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);

  const handleGenerateReport = async () => {
    setLoadingReport(true);
    const result = await generateChannelReport(stats, postSnippets);
    setReport(result);
    setLoadingReport(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-md border border-slate-200 overflow-hidden mt-6 animate-fade-in">
      <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex justify-between items-center">
        <h3 className="font-bold text-slate-800">Analysis Results</h3>
        <span className="text-xs font-mono bg-green-100 text-green-700 px-2 py-1 rounded">COMPLETED</span>
      </div>
      
      <div className="p-6 grid grid-cols-2 gap-6">
        <div className="text-center p-4 bg-blue-50 rounded-lg">
          <div className="text-3xl font-bold text-telegram-600">{stats.totalPosts}</div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mt-1">Total Posts</div>
        </div>
        <div className="text-center p-4 bg-blue-50 rounded-lg">
          <div className="text-3xl font-bold text-telegram-600">{stats.totalViews.toLocaleString()}</div>
          <div className="text-xs text-slate-500 uppercase tracking-wider mt-1">Total Views</div>
        </div>
      </div>

      <div className="px-6 pb-6">
        {!report && !loadingReport && (
          <button 
            onClick={handleGenerateReport}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white rounded-lg font-medium shadow-md transition-all flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.316 3.051a1 1 0 01.633 1.265l-4 12a1 1 0 11-1.898-.632l4-12a1 1 0 011.265-.633zM5.707 6.293a1 1 0 010 1.414L3.414 10l2.293 2.293a1 1 0 11-1.414 1.414l-3-3a1 1 0 010-1.414l3-3a1 1 0 011.414 0zm8.586 0a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 11-1.414-1.414L16.586 10l-2.293-2.293a1 1 0 010-1.414z" clipRule="evenodd" />
            </svg>
            Generate AI Insights with Gemini
          </button>
        )}

        {loadingReport && (
          <div className="text-center py-4 text-purple-600 animate-pulse font-medium">
            Generating strategic report...
          </div>
        )}

        {report && (
          <div className="mt-4 p-5 bg-slate-50 rounded-lg border border-slate-200">
            <h4 className="text-sm font-bold text-purple-700 mb-3 flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
              </svg>
              AI Consultant Report
            </h4>
            <div className="prose prose-sm prose-slate max-w-none">
               <ReactMarkdown>{report}</ReactMarkdown>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsDisplay;