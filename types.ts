export interface AnalysisStats {
  totalPosts: number;
  totalViews: number;
  channelName: string;
  targetDate: string;
  startTime: string;
  endTime: string;
}

export interface LogEntry {
  timestamp: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning' | 'rejected';
}

export interface ScrapeResult {
  stats: AnalysisStats;
  logs: LogEntry[];
  postContents: string[]; // For AI analysis
}

export enum ScrapeStatus {
  IDLE = 'IDLE',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
}