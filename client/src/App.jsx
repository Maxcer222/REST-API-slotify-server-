import { useState, useEffect } from 'react';
import { Calendar, momentLocalizer } from 'react-big-calendar';
import moment from 'moment';
import io from 'socket.io-client';

import 'react-big-calendar/lib/css/react-big-calendar.css';
import './App.css';

const localizer = momentLocalizer(moment);
const serverUrl = 'https://slotify-server-400e.onrender.com/';
const socket = io(serverUrl);

const formats = {
  timeGutterFormat: 'HH:mm',
  eventTimeRangeFormat: ({ start, end }, culture, localizer) =>
    localizer.format(start, 'HH:mm', culture) + ' - ' + localizer.format(end, 'HH:mm', culture),
  agendaTimeRangeFormat: ({ start, end }, culture, localizer) =>
    localizer.format(start, 'HH:mm', culture) + ' - ' + localizer.format(end, 'HH:mm', culture),
  selectRangeFormat: ({ start, end }, culture, localizer) =>
    localizer.format(start, 'HH:mm', culture) + ' - ' + localizer.format(end, 'HH:mm', culture),
};

const messages = {
  allDay: 'All Day', previous: 'Back', next: 'Next', today: 'Today',
  month: 'Month', week: 'Week', day: 'Day', agenda: 'Agenda',
  date: 'Date', time: 'Time', event: 'Event', noEventsInRange: 'No events in this range.'
};

function App() {
  const urlParams = new URLSearchParams(window.location.search);
  const roomFromUrl = urlParams.get('user');

  const [room] = useState(roomFromUrl || '');
  const [loginName, setLoginName] = useState('');

  const [events, setEvents] = useState([]);
  const [currentDate, setCurrentDate] = useState(new Date());
  
  const initMobile = window.innerWidth < 768;
  const [currentView, setCurrentView] = useState(initMobile ? 'day' : 'week');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [entryType, setEntryType] = useState('client');

  const [procedureName, setProcedureName] = useState('');
  const [clientName, setClientName] = useState('');
  const [personalTask, setPersonalTask] = useState(''); 
  const [duration, setDuration] = useState(60);

  // --- ИНДИКАТОР ПОДКЛЮЧЕНИЯ ---
  const [isConnected, setIsConnected] = useState(socket.connected);

  useEffect(() => {
    function onConnect() { setIsConnected(true); }
    function onDisconnect() { setIsConnected(false); }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);
  // -----------------------------

  useEffect(() => {
    const handleResize = () => {
      const isNowMobile = window.innerWidth < 768;
      setCurrentView((prevView) => {
        if (isNowMobile && (prevView === 'week' || prevView === 'month')) return 'day';
        return prevView;
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (!room) return;
    socket.emit('join_room', room);

    socket.on('load_appointments', (serverEvents) => {
      setEvents(serverEvents.map(event => ({
        ...event, start: new Date(event.start), end: new Date(event.end)
      })));
    });

    socket.on('remove_appointment_from_ui', (deletedId) => {
      setEvents(prev => prev.filter(e => e.id !== deletedId));
    });

    return () => { socket.off('load_appointments'); socket.off('remove_appointment_from_ui'); };
  }, [room]);

  if (!room) {
    return (
      <div style={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#f9fafb', fontFamily: 'sans-serif' }}>
        <div style={{ backgroundColor: 'white', padding: '40px', borderRadius: '16px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)', textAlign: 'center', maxWidth: '400px', width: '100%' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '10px' }}>
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="#3b82f6" style={{ width: '48px', height: '48px', marginBottom: '8px' }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
            </svg>
            <h2 style={{ color: '#111827', margin: 0 }}>Slotify Platform</h2>
          </div>

          <p style={{ color: '#6b7280', marginBottom: '24px', fontSize: '0.9rem' }}>Create your personal calendar or join an existing one</p>
          <input
            type="text" placeholder="Enter your name (e.g., maksym)" value={loginName} onChange={(e) => setLoginName(e.target.value)}
            style={{ width: '100%', padding: '12px', border: '1px solid #d1d5db', borderRadius: '8px', marginBottom: '20px', boxSizing: 'border-box', outline: 'none' }}
          />
          <button
            onClick={() => { if (loginName.trim()) window.location.search = `?user=${loginName.trim()}` }}
            style={{ width: '100%', padding: '12px', backgroundColor: '#3b82f6', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', cursor: 'pointer', transition: '0.2s' }}
          >
            Enter Calendar
          </button>
        </div>
      </div>
    );
  }

  const handleSelectSlot = ({ start, end }) => {
    setSelectedSlot({ start, end });
    const diff = moment(end).diff(moment(start), 'minutes');
    setDuration(diff > 0 ? diff : 60);
    setEntryType('client'); 
    setIsModalOpen(true);
  };

  const handleSelectEvent = (event) => {
    const eventTitle = event.title || 'this event';
    if (window.confirm(`Are you sure you want to cancel:\n${eventTitle}?`)) {
      socket.emit('delete_appointment', { id: event.id, room: room });
    }
  };

  const handleSaveAppointment = () => {
    const endTime = moment(selectedSlot.start).add(duration, 'minutes').toDate();
    let finalTitleToSave;

    if (entryType === 'client') {
      if (!clientName.trim() || !procedureName.trim()) return alert("Please fill in both procedure and client name!");
      finalTitleToSave = `${procedureName} (${clientName})`;
    } else {
      if (!personalTask.trim()) return alert("Please describe the task!");
      finalTitleToSave = `[PERSONAL] ${personalTask}`;
    }

    socket.emit('add_appointment', {
      room: room,
      start: selectedSlot.start,
      end: endTime,
      procedure: finalTitleToSave,
      clientName: ''
    });

    setIsModalOpen(false);
    setClientName('');
    setProcedureName('');
    setPersonalTask('');
  };

  return (
    <div style={{ height: '100vh', padding: '20px', position: 'relative' }}>
      
      {/* ЗАГОЛОВОК С ИНДИКАТОРОМ ПОДКЛЮЧЕНИЯ */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: 0, fontFamily: 'sans-serif' }}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="#3b82f6" style={{ width: '28px', height: '28px' }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
          </svg>
          <span>Schedule: <span style={{color: '#3b82f6'}}>{room}</span></span>
        </h2>
        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', padding: '4px 8px', borderRadius: '12px', backgroundColor: isConnected ? '#dcfce7' : '#fee2e2', color: isConnected ? '#166534' : '#991b1b' }}>
          {isConnected ? '🟢 Online' : '🔴 Offline'}
        </span>
      </div>

      <Calendar
        date={currentDate} onNavigate={setCurrentDate} view={currentView} onView={setCurrentView} localizer={localizer} events={events}
        views={['month', 'week', 'day', 'agenda']} 
        selectable onSelectSlot={handleSelectSlot} onSelectEvent={handleSelectEvent}
        
        eventPropGetter={(event) => {
          let backgroundColor = '#3b82f6'; 
          const title = event.title || ''; 
          if (title.includes('[PERSONAL]')) backgroundColor = '#6b7280'; 
          return { style: { backgroundColor, display: 'block' } };
        }}

        components={{
          event: ({ event }) => {
            const title = event.title || '';
            const displayTitle = title.replace('[PERSONAL] ', '');
            return <span>{displayTitle}</span>;
          }
        }}

        step={30} timeslots={2} min={new Date(0, 0, 0, 9, 0, 0)} max={new Date(0, 0, 0, 21, 0, 0)} formats={formats} messages={messages} style={{ height: '80%' }}
      />

      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ marginBottom: '15px' }}>New Appointment</h3>

            <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <button
                onClick={() => setEntryType('client')}
                style={{
                  flex: 1, padding: '8px', border: 'none', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer',
                  backgroundColor: entryType === 'client' ? '#e0f2fe' : '#f3f4f6',
                  color: entryType === 'client' ? '#0369a1' : '#6b7280'
                }}
              >
                Client
              </button>
              <button
                onClick={() => setEntryType('personal')}
                style={{
                  flex: 1, padding: '8px', borderRadius: '6px', fontWeight: 'bold', cursor: 'pointer',
                  backgroundColor: entryType === 'personal' ? '#f3f4f6' : '#f9fafb',
                  color: entryType === 'personal' ? '#374151' : '#9ca3af',
                  border: entryType === 'personal' ? '1px solid #d1d5db' : '1px solid transparent'
                }}
              >
                Personal
              </button>
            </div>

            <p className="modal-time" style={{ marginBottom: '15px' }}>Start: {moment(selectedSlot.start).format('HH:mm')}</p>

            {entryType === 'client' && (
              <>
                <input type="text" placeholder="Procedure (e.g., General Massage)" value={procedureName} onChange={(e) => setProcedureName(e.target.value)} className="modal-input" style={{ marginBottom: '12px' }} autoFocus />
                <input type="text" placeholder="Client Name" value={clientName} onChange={(e) => setClientName(e.target.value)} className="modal-input" style={{ marginBottom: '12px' }} />
              </>
            )}

            {entryType === 'personal' && (
              <input type="text" placeholder="What needs to be done? (Lunch, Cleaning...)" value={personalTask} onChange={(e) => setPersonalTask(e.target.value)} className="modal-input" style={{ marginBottom: '12px' }} autoFocus />
            )}

            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '24px', gap: '10px' }}>
              <label style={{ color: '#4b5563', fontSize: '0.9rem' }}>Duration (min):</label>
              <input type="number" value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="modal-input" style={{ marginBottom: '0', width: '80px', padding: '8px' }} />
            </div>

            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setIsModalOpen(false)}>Cancel</button>
              <button className="btn-save" onClick={handleSaveAppointment}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;