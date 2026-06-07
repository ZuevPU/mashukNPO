import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text } from '@vkontakte/vkui';
import { useStore } from '../store/userStore';
import { getEvents } from '../api/client';

interface Props {
  id: string;
}

const DAYS = [
  { label: '18 июн', date: '2025-06-18' },
  { label: '19 июн', date: '2025-06-19' },
  { label: '20 июн', date: '2025-06-20' },
  { label: '21 июн', date: '2025-06-21' },
];

export const Schedule: React.FC<Props> = ({ id }) => {
  const user = useStore((s) => s.user);
  const [activeDay, setActiveDay] = useState(1);
  const [filter, setFilter] = useState<'track' | 'all'>('track');
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEvents();
  }, [activeDay, filter]);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const data = await getEvents({
        date: DAYS[activeDay].date,
        all: filter === 'all',
      });
      setEvents(data);
    } catch (e) {
      console.error('Events load error:', e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <Text style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
          Программа мероприятия
        </Text>
        <div style={{ display: 'flex', gap: 4, marginTop: 7 }}>
          {DAYS.map((day, i) => (
            <div
              key={i}
              style={{
                fontSize: 9, padding: '3px 8px', borderRadius: 6, cursor: 'pointer',
                background: i === activeDay ? 'rgba(255,255,255,0.22)' : 'transparent',
                color: i === activeDay ? '#fff' : 'rgba(255,255,255,0.55)',
                fontWeight: i === activeDay ? 700 : 400,
              }}
              onClick={() => setActiveDay(i)}
            >
              {day.label}
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 5, padding: '9px 14px 5px', background: '#f2f3f9' }}>
        {(['track', 'all'] as const).map((f) => (
          <div
            key={f}
            style={{
              fontSize: 10, padding: '4px 11px', borderRadius: 7, cursor: 'pointer',
              background: filter === f ? '#3b4ec0' : '#e8eaff',
              color: filter === f ? '#fff' : '#3b4ec0',
              fontWeight: filter === f ? 700 : 400,
            }}
            onClick={() => setFilter(f)}
          >
            {f === 'track' ? 'Мой трек' : 'Все'}
          </div>
        ))}
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 6 }}>
        {loading ? (
          <Text style={{ textAlign: 'center', padding: 20, color: '#888' }}>
            Загрузка...
          </Text>
        ) : events.length === 0 ? (
          <Text style={{ textAlign: 'center', padding: 20, color: '#888' }}>
            Нет событий на этот день
          </Text>
        ) : (
          events.map((event, i) => (
            <div
              key={event.id || i}
              style={{
                display: 'flex', gap: 9,
                background: '#fff', borderRadius: event.isNow ? '0 11px 11px 0' : 11,
                padding: '9px 11px',
                borderLeft: event.isNow ? '3px solid #3bbfa0' : undefined,
              }}
            >
              <div style={{
                fontSize: 9, fontWeight: 700, color: event.isNow ? '#0f6e56' : '#3b4ec0',
                minWidth: 30, flexShrink: 0, lineHeight: 1.4,
              }}>
                {new Date(event.startTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{
                  fontSize: 11, fontWeight: 600,
                  color: event.isNow ? '#0f6e56' : '#1a1a2e', lineHeight: 1.3,
                }}>
                  {event.title}
                </div>
                {event.place && (
                  <div style={{ fontSize: 9, color: '#888', marginTop: 2 }}>
                    📍 {event.place}
                  </div>
                )}
                <div style={{
                  fontSize: 8, borderRadius: 4, padding: '1px 7px',
                  display: 'inline-block', marginTop: 3,
                  background: event.isNow ? '#3bbfa0' : event.track === 'all' || !event.track ? '#e2f8f3' : '#e8eaff',
                  color: event.isNow ? '#fff' : event.track === 'all' || !event.track ? '#0f6e56' : '#3b4ec0',
                  fontWeight: event.isNow ? 700 : 400,
                }}>
                  {event.isNow ? 'Сейчас' : event.track === 'all' || !event.track ? 'Общее' : event.track}
                </div>
              </div>
            </div>
          ))
        )}
      </Div>
    </Panel>
  );
};