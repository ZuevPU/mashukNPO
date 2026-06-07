import React, { useEffect, useState } from 'react';
import { Panel, Div, Text, Button, Card, Input } from '@vkontakte/vkui';
import { getCheckins, createCheckin } from '../api/client';

interface Props {
  id: string;
}

const EMOTIONS = [
  { id: 'тревога', label: '😰 Тревога / напряжение' },
  { id: 'растерянность', label: '😕 Растерянность' },
  { id: 'скука', label: '😒 Скука / безразличие' },
  { id: 'раздражение', label: '😤 Раздражение' },
  { id: 'усталость', label: '😴 Усталость / перегруз' },
  { id: 'спокойствие', label: '😌 Спокойствие' },
  { id: 'интерес', label: '🤔 Интерес / любопытство' },
  { id: 'вовлечённость', label: '💪 Вовлечённость' },
  { id: 'воодушевление', label: '✨ Воодушевление' },
  { id: 'радость', label: '🤗 Радость / тепло' },
];

const EMOTIONS_EXTRA = { id: 'гордость', label: '🏅 Гордость / "у меня получается"' };

export const Checkins: React.FC<Props> = ({ id }) => {
  const [history, setHistory] = useState<any[]>([]);
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const [energy, setEnergy] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    try {
      const data = await getCheckins();
      setHistory(data);
    } catch (e) {
      console.error('Load checkins error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedEmotion) return;
    setSending(true);
    try {
      await createCheckin({ emotion: selectedEmotion, energyLevel: energy, comment: comment || undefined });
      setSubmitted(true);
      setSelectedEmotion(null);
      setEnergy(5);
      setComment('');
      loadHistory();
    } catch (e) {
      console.error('Submit checkin error:', e);
    } finally {
      setSending(false);
    }
  };

  if (submitted) {
    return (
      <Panel id={id}>
        <div style={{
          background: 'linear-gradient(135deg,#3b4ec0,#5a4fcf)',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Как ты сейчас? 🌡</div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
            Чекин отправлен — спасибо!
          </div>
        </div>
        <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 9, minHeight: 'calc(100vh - 130px)' }}>
          <Card style={{
            background: '#e2f8f3', border: '1px solid #3bbfa0', padding: 13, textAlign: 'center',
          }}>
            <div style={{ fontSize: 28, marginBottom: 5 }}>✅</div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#0f6e56' }}>Чекин принят!</div>
            <div style={{ fontSize: 10, color: '#0f6e56', marginTop: 3, opacity: 0.8 }}>
              Твоё состояние зафиксировано
            </div>
          </Card>
          <Button stretched size="l" style={{ background: '#3b4ec0', borderRadius: 12 }} onClick={() => setSubmitted(false)}>
            Пройти ещё раз
          </Button>

          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Мои чекины сегодня
          </div>
          {history.slice(0, 10).map((c: any) => (
            <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '6px 0', borderBottom: '0.5px solid #f0f0f0' }}>
              <div style={{ fontSize: 9, fontWeight: 600, color: '#888', minWidth: 36 }}>
                {new Date(c.createdAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 10, fontWeight: 500 }}>{c.emotion}</div>
                <div style={{ background: '#f0f2f8', borderRadius: 3, height: 3, marginTop: 4, overflow: 'hidden' }}>
                  <div style={{ background: '#3bbfa0', height: '100%', width: `${c.energyLevel * 10}%`, borderRadius: 3 }} />
                </div>
              </div>
              <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0' }}>{c.energyLevel}/10</div>
            </div>
          ))}
        </Div>
      </Panel>
    );
  }

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#5a4fcf)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Как ты сейчас? 🌡</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
          Перерыв — 2 минуты на себя
        </div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 9, minHeight: 'calc(100vh - 130px)' }}>
        {/* Emotion */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
            1 · Сейчас я чувствую
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
            {EMOTIONS.map((em) => (
              <div
                key={em.id}
                style={{
                  padding: '6px 8px', borderRadius: 8, cursor: 'pointer', fontSize: 10,
                  lineHeight: 1.3,
                  background: selectedEmotion === em.id ? '#3b4ec0' : '#f5f6ff',
                  color: selectedEmotion === em.id ? '#fff' : '#555',
                  fontWeight: selectedEmotion === em.id ? 600 : 400,
                  border: `1px solid ${selectedEmotion === em.id ? '#3b4ec0' : '#d0d4ff'}`,
                }}
                onClick={() => setSelectedEmotion(em.id)}
              >
                {em.label}
              </div>
            ))}
          </div>
          <div
            style={{
              marginTop: 5, padding: '6px 8px', borderRadius: 8, cursor: 'pointer', fontSize: 10,
              background: selectedEmotion === EMOTIONS_EXTRA.id ? '#3b4ec0' : '#f5f6ff',
              color: selectedEmotion === EMOTIONS_EXTRA.id ? '#fff' : '#555',
              border: `1px solid ${selectedEmotion === EMOTIONS_EXTRA.id ? '#3b4ec0' : '#d0d4ff'}`,
              fontWeight: selectedEmotion === EMOTIONS_EXTRA.id ? 600 : 400,
            }}
            onClick={() => setSelectedEmotion(EMOTIONS_EXTRA.id)}
          >
            {EMOTIONS_EXTRA.label}
          </div>
        </Card>

        {/* Energy */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
            2 · Уровень физической энергии
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9, color: '#888', marginBottom: 5 }}>
            <span>0 — «еле держусь»</span>
            <span>10 — «заряжен»</span>
          </div>
          <div style={{ display: 'flex', gap: 3, justifyContent: 'space-between' }}>
            {Array.from({ length: 11 }, (_, i) => (
              <div
                key={i}
                style={{
                  width: 20, height: 20, borderRadius: 5, cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 8,
                  background: energy === i ? '#3b4ec0' : '#f5f6ff',
                  color: energy === i ? '#fff' : '#888',
                  border: `1px solid ${energy === i ? '#3b4ec0' : '#d0d4ff'}`,
                  fontWeight: energy === i ? 700 : 400,
                }}
                onClick={() => setEnergy(i)}
              >
                {i}
              </div>
            ))}
          </div>
        </Card>

        {/* Comment */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
            3 · Комментарий (необязательно)
          </div>
          <Input
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Моё состояние вызвано тем, что..."
          />
        </Card>

        <Button
          stretched
          size="l"
          disabled={!selectedEmotion || sending}
          style={{ background: '#3b4ec0', borderRadius: 12 }}
          onClick={handleSubmit}
        >
          {sending ? 'Отправка...' : 'Отправить чекин'}
        </Button>
      </Div>
    </Panel>
  );
};