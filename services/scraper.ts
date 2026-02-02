import { LogEntry } from '../types';

// Helper to convert '12.5K' -> 12500
const parseViews = (text: string): number => {
  const cleanText = text.replace(/\s/g, '').toUpperCase();
  if (cleanText.includes('M')) {
    return Math.round(parseFloat(cleanText.replace('M', '')) * 1000000);
  } else if (cleanText.includes('K')) {
    return Math.round(parseFloat(cleanText.replace('K', '')) * 1000);
  }
  const val = parseInt(cleanText.replace(/[^0-9]/g, ''), 10);
  return isNaN(val) ? 0 : val;
};

// Helper to add logs
const createLog = (message: string, type: LogEntry['type'] = 'info'): LogEntry => ({
  timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
  message,
  type
});

// Proxy strategies
const PROXY_STRATEGIES = [
  // Primary: AllOrigins (More reliable for raw HTML currently)
  // Added timestamp to prevent caching
  (url: string) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}&d=${Date.now()}`,
  // Fallback 1: CodeTabs
  (url: string) => `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
  // Fallback 2: corsproxy.io (Moved to last as it often returns 403 recently)
  (url: string) => `https://corsproxy.io/?${encodeURIComponent(url)}`
];

const fetchWithFallback = async (targetUrl: string, onLog: (log: LogEntry) => void): Promise<string> => {
  let lastError: any = null;

  for (const strategy of PROXY_STRATEGIES) {
    try {
      const proxyUrl = strategy(targetUrl);
      
      const response = await fetch(proxyUrl);
      
      if (!response.ok) {
        throw new Error(`HTTP Error ${response.status}`);
      }
      
      const text = await response.text();
      
      // Basic validation to ensure we got HTML
      if (!text || text.length < 50) {
        throw new Error("Empty response");
      }
      
      return text;
    } catch (err) {
      // console.warn(`Proxy strategy failed:`, err);
      lastError = err;
      // Continue to next strategy
    }
  }
  
  throw lastError || new Error("All proxies failed. Check internet or try again later.");
};

export const scrapeTelegramChannel = async (
  username: string,
  targetDateStr: string,
  startHour: number,
  endHour: number,
  onLog: (log: LogEntry) => void,
  shouldStop: () => boolean
): Promise<{ totalPosts: number; totalViews: number; postContents: string[] }> => {
  
  let cleanUsername = username.replace('@', '').trim();
  const baseUrl = `https://t.me/s/${cleanUsername}`;
  let currentUrl = baseUrl;
  
  // Parse target date to local time boundaries
  const [y, m, d] = targetDateStr.split('-').map(Number);
  const startOfDay = new Date(y, m - 1, d, 0, 0, 0);
  const endOfDay = new Date(y, m - 1, d, 23, 59, 59, 999);

  let totalViews = 0;
  let totalPosts = 0;
  let searching = true;
  const collectedTexts: string[] = [];

  onLog(createLog(`Starting analysis for channel @${cleanUsername}`, 'info'));
  onLog(createLog(`Target Date: ${targetDateStr}`, 'info'));
  onLog(createLog(`Time Window: ${startHour.toString().padStart(2,'0')}:00 to ${endHour.toString().padStart(2,'0')}:00`, 'info'));

  try {
    while (searching) {
      if (shouldStop()) {
        onLog(createLog("Operation stopped by user.", 'warning'));
        break;
      }

      onLog(createLog(`Fetching page content...`, 'info'));
      
      let htmlText: string;
      try {
        htmlText = await fetchWithFallback(currentUrl, onLog);
      } catch (e: any) {
        throw new Error(`Failed to connect. Proxies busy. (${e.message})`);
      }

      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, 'text/html');
      
      const messageWraps = Array.from(doc.querySelectorAll('.tgme_widget_message_wrap'));

      if (messageWraps.length === 0) {
        // If it's the first page and no messages, channel might not exist or be private
        if (currentUrl === baseUrl) {
           onLog(createLog("No content found. Is the channel ID correct?", 'error'));
        } else {
           onLog(createLog("End of accessible content.", 'warning'));
        }
        break;
      }

      // Process messages in reverse order (newest to oldest on page)
      for (let i = messageWraps.length - 1; i >= 0; i--) {
        // Check stop signal frequently
        if (shouldStop()) {
          searching = false;
          break;
        }

        // Artificial delay for precision and to allow UI to update
        await new Promise(r => setTimeout(r, 20));

        const msg = messageWraps[i];
        const timeTag = msg.querySelector('time.time');
        
        if (!timeTag) continue;

        const datetimeStr = timeTag.getAttribute('datetime');
        if (!datetimeStr) continue;

        const msgDate = new Date(datetimeStr); 
        const msgTimeStr = msgDate.toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit' });
        
        // --- PRECISE FILTERING LOGIC ---

        // 1. Check if post is in the future relative to target (Too new)
        if (msgDate > endOfDay) {
          // onLog(createLog(`Post at ${msgTimeStr}: Skipped (Too new)`, 'rejected'));
          continue; 
        }

        // 2. Check if post is in the past relative to target (Too old)
        if (msgDate < startOfDay) {
          searching = false;
          onLog(createLog(`Reached messages older than target date. Stopping.`, 'success'));
          break;
        }

        // 3. It is ON the target date. Check Hour.
        const msgHour = msgDate.getHours();
        
        // Check time window
        let inRange = false;
        if (startHour <= endHour) {
          inRange = msgHour >= startHour && msgHour < endHour;
        } else {
          // Cross-midnight range e.g., 22:00 to 02:00
          inRange = msgHour >= startHour || msgHour < endHour;
        }

        if (inRange) {
          const viewSpan = msg.querySelector('.tgme_widget_message_views');
          const viewsText = viewSpan ? viewSpan.textContent || '' : '0';
          const views = parseViews(viewsText);
          
          const textContent = msg.querySelector('.tgme_widget_message_text')?.textContent || '';

          totalViews += views;
          totalPosts++;
          
          if (textContent) collectedTexts.push(textContent.substring(0, 100));

          onLog(createLog(`Post at ${msgTimeStr}: Captured (+${views.toLocaleString()} views)`, 'success'));
        } else {
          onLog(createLog(`Post at ${msgTimeStr}: Out of time window (Skipped)`, 'rejected'));
        }
      }

      // Pagination Logic
      if (searching) {
        const firstMsg = doc.querySelector('.tgme_widget_message');
        if (firstMsg) {
          const dataPost = firstMsg.getAttribute('data-post');
          if (dataPost) {
            const parts = dataPost.split('/');
            const id = parts[parts.length - 1];
            currentUrl = `${baseUrl}?before=${id}`;
            
            // onLog(createLog(`Loading older posts...`, 'info'));
            await new Promise(r => setTimeout(r, 1000));
          } else {
            searching = false;
          }
        } else {
          searching = false;
        }
      }
    }
  } catch (error: any) {
    onLog(createLog(`Error: ${error.message}`, 'error'));
    throw error;
  }

  return { totalPosts, totalViews, postContents: collectedTexts };
};
