import React from 'react';

interface InputSectionProps {
  username: string;
  setUsername: (val: string) => void;
  targetDate: string;
  setTargetDate: (val: string) => void;
  startHour: number;
  setStartHour: (val: number) => void;
  endHour: number;
  setEndHour: (val: number) => void;
  disabled: boolean;
  onStart: () => void;
}

const InputSection: React.FC<InputSectionProps> = ({
  username, setUsername, targetDate, setTargetDate, startHour, setStartHour, endHour, setEndHour, disabled, onStart
}) => {
  
  const hours = Array.from({ length: 24 }, (_, i) => i);

  // This function attempts to open the browser's native date picker
  const handleInputClick = (e: React.MouseEvent<HTMLInputElement>) => {
    if (disabled) return;
    
    // Attempt to open the picker programmatically using showPicker()
    // This is supported in modern browsers (Chrome 99+, Firefox 98+, Safari 16+)
    try {
      const input = e.currentTarget;
      if (typeof (input as any).showPicker === 'function') {
        (input as any).showPicker();
      } else {
        // Fallback for older browsers: just focus it
        input.focus();
      }
    } catch (err) {
      // Security restrictions might prevent showPicker() if not triggered by user gesture
      // but onClick IS a user gesture, so this should usually work.
      console.log('Picker open failed', err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <label className="block text-sm font-semibold text-slate-700 mb-2">Channel Username</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">@</span>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={disabled}
            className="w-full pl-8 pr-4 py-3 bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-telegram-500 focus:border-telegram-500 outline-none transition-all disabled:opacity-60"
            placeholder="akharinkhabar"
          />
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-telegram-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Filter Settings
        </h3>
        
        <div className="mb-4">
           <label className="block text-xs text-slate-500 mb-1">Target Date</label>
           <div className="relative group">
             {/* The input handles the click. The cursor-pointer makes it clear it's interactive. */}
             <input 
               type="date"
               value={targetDate}
               onChange={(e) => setTargetDate(e.target.value)}
               disabled={disabled}
               onClick={handleInputClick}
               className="w-full p-2 pr-10 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-telegram-500 outline-none disabled:opacity-60 text-slate-700 cursor-pointer"
             />
             
             {/* 
                pointer-events-none ensures clicks on the icon pass through to the input underneath.
                This is crucial because the input is the element that knows how to open the picker.
             */}
             <div 
                className="absolute right-0 top-0 bottom-0 w-10 flex items-center justify-center text-slate-500 bg-transparent rounded-r-lg pointer-events-none"
             >
               <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
               </svg>
             </div>
           </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-slate-500 mb-1">From Hour</label>
            <select
              value={startHour}
              onChange={(e) => setStartHour(Number(e.target.value))}
              disabled={disabled}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-telegram-500 outline-none disabled:opacity-60"
            >
              {hours.map(h => (
                <option key={`start-${h}`} value={h}>{h.toString().padStart(2, '0')}:00</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">To Hour</label>
            <select
              value={endHour}
              onChange={(e) => setEndHour(Number(e.target.value))}
              disabled={disabled}
              className="w-full p-2 bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-telegram-500 outline-none disabled:opacity-60"
            >
              {hours.map(h => (
                <option key={`end-${h}`} value={h}>{h.toString().padStart(2, '0')}:00</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <button
        onClick={onStart}
        disabled={disabled}
        className={`w-full py-4 rounded-xl font-bold text-white shadow-lg transition-all transform active:scale-95 flex items-center justify-center gap-2
          ${disabled 
            ? 'bg-slate-400 cursor-not-allowed' 
            : 'bg-gradient-to-r from-telegram-500 to-telegram-600 hover:from-telegram-400 hover:to-telegram-500 shadow-telegram-500/30'
          }`}
      >
        {disabled ? (
          <>
            <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
            Processing...
          </>
        ) : (
          <>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Start Analysis
          </>
        )}
      </button>
    </div>
  );
};

export default InputSection;