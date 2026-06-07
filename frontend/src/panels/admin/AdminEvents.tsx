import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button, Input, FormLayout, FormItem } from '@vkontakte/vkui';
import { getEvents, getMyProfile } from '../../api/client';

export const AdminEvents: React.FC<{ id: string }> = ({ id }) => {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      const data = await getEvents({ all: true });
      setEvents(data);
    } catch (e) {
      console.error('Load events error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvent = async () => {
    const title = prompt('Название события:');
    if (!title) return;
    const startTime = prompt('Время начала (ISO):', '2025-06-19T10:00:00Z');
    const endTime = prompt('Время окончания (ISO):', '2025-06-19T11:00:00Z');
    if (!startTime || !endTime) return;

    try {
      await fetch('/api/admin/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, startTime, endTime }),
      });
      loadEvents();
    } catch (e) {
      console.error('Add event error:', e);
    }
  };

  const handleDeleteEvent = async (id: number) => {
    if (!confirm('Удалить событие?')) return;
    try {
      await fetch(`/api/admin/events/${id}`, { method: 'DELETE' });
      setEvents((prev) => prev.filter((e) => e.id !== id));
    } catch (e) {
      console.error('Delete event error:', e);
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>📅 Управление расписанием</PanelHeader>
      <Div>
        <Button stretched size="l" style={{ background: '#3b4ec0', borderRadius: 9, marginBottom: 12 }} onClick={handleAddEvent}>
          + Добавить событие
        </Button>

        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Загрузка...</Text>
        ) : events.length === 0 ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Нет событий</Text>
        ) : (
          events.map((ev) => (
            <Card key={ev.id} style={{ padding: '9px 11px', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 600 }}>{ev.title}</div>
                  <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>
                    {ev.startTime ? new Date(ev.startTime).toLocaleString('ru-RU') : ''}
                    {ev.place && ` · 📍 ${ev.place}`}
                  </div>
                  {ev.track && (
                    <div style={{
                      fontSize: 8, borderRadius: 4, padding: '1px 6px', display: 'inline-block', marginTop: 3,
                      background: ev.track === 'all' ? '#e2f8f3' : '#e8eaff',
                      color: ev.track === 'all' ? '#0f6e56' : '#3b4ec0',
                    }}>
                      {ev.track === 'all' ? 'Общее' : ev.track}
                    </div>
                  )}
                </div>
                <Button mode="outline" size="s" style={{ color: '#e74c3c', borderColor: '#e74c3c' }} onClick={() => handleDeleteEvent(ev.id)}>
                  ✕
                </Button>
              </div>
            </Card>
          ))
        )}
      </Div>
    </Panel>
  );
};