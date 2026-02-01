import { LogEntry } from '../types';

const CORS_PROXY = "https://corsproxy.io/?";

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
  timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second:'2-digit' }),
  message,
  type
});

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

  onLog(createLog(`Starting HIGH PRECISION analysis for @${cleanUsername}`, 'info'));
  onLog(createLog(`Target Date: ${targetDateStr}`, 'info'));
  onLog(createLog(`Time window: ${startHour.toString().padStart(2,'0')}:00 - ${endHour.toString().padStart(2,'0')}:00`, 'info'));

  try {
    while (searching) {
      if (shouldStop()) {
        onLog(createLog("Process stopped by user.", 'warning'));
        break;
      }

      const encodedUrl = encodeURIComponent(currentUrl);
      const fetchUrl = `${CORS_PROXY}${encodedUrl}`;
      
      onLog(createLog(`Fetching page content...`, 'info'));
      
      const response = await fetch(fetchUrl);
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }
      
      const htmlText = await response.text();
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlText, 'text/html');
      
      const messageWraps = Array.from(doc.querySelectorAll('.tgme_widget_message_wrap'));

      if (messageWraps.length === 0) {
        onLog(createLog("No content found on this page.", 'warning'));
        break;
      }

      // Process messages in reverse order (newest to oldest on page)
      for (let i = messageWraps.length - 1; i >= 0; i--) {
        // Check stop signal frequently
        if (shouldStop()) {
          searching = false;
          break;
        }

        // Artificial delay for precision and to allow UI to update (User requested precision over speed)
        await new Promise(r => setTimeout(r, 50));

        const msg = messageWraps[i];
        const timeTag = msg.querySelector('time.time');
        
        if (!timeTag) continue;

        const datetimeStr = timeTag.getAttribute('datetime');
        if (!datetimeStr) continue;

        const msgDate = new Date(datetimeStr); // Automatically handles ISO format
        const msgTimeStr = msgDate.toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit' });
        const msgDateStr = msgDate.toLocaleDateString();

        // --- PRECISE FILTERING LOGIC ---

        // 1. Check if post is in the future relative to target (Too new)
        if (msgDate > endOfDay) {
          onLog(createLog(`Post ${msgDateStr} ${msgTimeStr}: Skipped (Too new)`, 'rejected'));
          continue; 
        }

        // 2. Check if post is in the past relative to target (Too old)
        if (msgDate < startOfDay) {
          searching = false;
          onLog(createLog(`Post ${msgDateStr} ${msgTimeStr}: Reached past data. Stopping analysis.`, 'success'));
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

          onLog(createLog(`Post ${msgDateStr} ${msgTimeStr}: Counted (+${views.toLocaleString()} views)`, 'success'));
        } else {
          onLog(createLog(`Post ${msgDateStr} ${msgTimeStr}: Skipped (Hour ${msgHour} outside ${startHour}-${endHour})`, 'rejected'));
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
            
            // Increased delay to 2.5 seconds to ensure precision and avoid rate limits/blocks
            // as the user prioritized accuracy over speed.
            onLog(createLog(`Loading previous posts... (Waiting for precision)`, 'info'));
            await new Promise(r => setTimeout(r, 2500));
          } else {
            searching = false;
          }
        } else {
          searching = false;
        }
      }
    }
  } catch (error: any) {
    onLog(createLog(`Scraping failed: ${error.message}. Make sure CORS proxy is reachable.`, 'error'));
    throw error;
  }

  return { totalPosts, totalViews, postContents: collectedTexts };
};