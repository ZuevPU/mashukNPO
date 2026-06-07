import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button, Textarea } from '@vkontakte/vkui';
import { adminGetBroadcasts, adminCreateBroadcast } from '../../api/client';

export const AdminBroadcasts: React.FC<{ id: string }> = ({ id }) => {
  const [broadcasts, setBroadcasts] = useState<any[]>([]);
  const [text, setText] = useState('');
  const [targetType, setTargetType] = useState('all');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadBroadcasts();
  }, []);

  const loadBroadcasts = async () => {
    setLoading(true);
    try {
      setBroadcasts(await adminGetBroadcasts());
    } catch (e) {
      console.error('Load broadcasts error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async () => {
    if (!text.trim()) return;
    setSending(true);
    try {
      await adminCreateBroadcast({
        text: text.trim(),
        targetType,
        scheduledAt: new Date().toISOString(),
      });
      setText('');
      loadBroadcasts();
    } catch (e) {
      console.error('Create broadcast error:', e);
    } finally {
      setSending(false);
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>📨 Рассылки</PanelHeader>
      <Div>
        <Card style={{ padding: '11px 13px', marginBottom: 12 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginBottom: 6 }}>Новая рассылка</div>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Текст сообщения..."
            style={{ minHeight: 80, marginBottom: 8 }}
          />
          <select
            value={targetType}
            onChange={(e) => setTargetType(e.target.value)}
            style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #ddd', marginBottom: 8, fontSize: 12 }}
          >
            <option value="all">Всем участникам</option>
            <option value="track">По треку</option>
            <option value="user">Конкретному пользователю</option>
          </select>
          <Button
            stretched
            size="l"
            disabled={!text.trim() || sending}
            style={{ background: '#3b4ec0', borderRadius: 9 }}
            onClick={handleSend}
          >
            {sending ? 'Отправка...' : 'Отправить сейчас'}
          </Button>
        </Card>

        <div style={{ fontSize: 10, fontWeight: 700, color: '#888', marginBottom: 6 }}>История рассылок</div>
        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Загрузка...</Text>
        ) : broadcasts.length === 0 ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Нет рассылок</Text>
        ) : (
          broadcasts.map((b) => (
            <Card key={b.id} style={{ padding: '9px 11px', marginBottom: 6 }}>
              <div style={{ fontSize: 10, lineHeight: 1.4 }}>{b.text}</div>
              <div style={{ fontSize: 8, color: '#888', marginTop: 4 }}>
                {b.targetType} · {b.sentAt ? `✅ ${new Date(b.sentAt).toLocaleString('ru-RU')}` : `⏳ ${new Date(b.scheduledAt).toLocaleString('ru-RU')}`}
              </div>
            </Card>
          ))
        )}
      </Div>
    </Panel>
  );
};
