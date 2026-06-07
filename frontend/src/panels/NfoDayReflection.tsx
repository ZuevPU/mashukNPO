import React, { useEffect, useState } from 'react';
import { Panel, Div, Text, Button, Card, Input } from '@vkontakte/vkui';
import { getNfoDayQuestion, answerNfoDay } from '../api/client';

interface Props {
  id: string;
}

const FACTORS = [
  'Работа в направлении', 'Общие образовательные блоки', 'Выступления спикеров',
  'Практические занятия', 'Работа в группе', 'Общение с участниками',
  'Общение с модераторами', 'Личные размышления', 'Вопросы и рефлексия',
  'Атмосфера программы', 'Внеформальное общение', 'Истории других участников',
  'Задания программы', 'Культурная программа', 'Другое',
];

export const NfoDayReflection: React.FC<Props> = ({ id }) => {
  const [question, setQuestion] = useState<any>(null);
  const [answerText, setAnswerText] = useState('');
  const [selectedFactors, setSelectedFactors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    loadQuestion();
  }, []);

  const loadQuestion = async () => {
    try {
      const data = await getNfoDayQuestion();
      if (data?.available) {
        setQuestion(data);
        if (data.isAnswered) {
          setDone(true);
          setAnswerText(data.answer?.answerText || '');
          setSelectedFactors(data.answer?.factors || []);
        }
      }
    } catch (e) {
      console.error('Load NFO day error:', e);
    } finally {
      setLoading(false);
    }
  };

  const toggleFactor = (factor: string) => {
    if (selectedFactors.includes(factor)) {
      setSelectedFactors((prev) => prev.filter((f) => f !== factor));
    } else if (selectedFactors.length < 3) {
      setSelectedFactors((prev) => [...prev, factor]);
    }
  };

  const handleSubmit = async () => {
    if (!answerText.trim() || selectedFactors.length === 0) return;
    setSending(true);
    try {
      await answerNfoDay({ answerText: answerText.trim(), factors: selectedFactors });
      setDone(true);
    } catch (e) {
      console.error('Submit NFO day error:', e);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <Panel id={id}>
        <div style={{ padding: 20, textAlign: 'center', color: '#888' }}>Загрузка...</div>
      </Panel>
    );
  }

  if (!question) {
    return (
      <Panel id={id}>
        <div style={{
          background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Вопрос дня</div>
        </div>
        <Div>
          <Text style={{ textAlign: 'center', padding: 20, color: '#888' }}>
            Вопрос дня пока недоступен. Загляни позже!
          </Text>
        </Div>
      </Panel>
    );
  }

  if (done) {
    return (
      <Panel id={id}>
        <div style={{
          background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Вопрос дня</div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
            Ответ записан ✅
          </div>
        </div>
        <Div style={{ background: '#f2f3f9' }}>
          <Card style={{ background: '#e2f8f3', border: '1px solid #3bbfa0', padding: 13, textAlign: 'center' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#0f6e56' }}>
              Твой ответ сохранён
            </div>
            <div style={{ fontSize: 10, color: '#0f6e56', marginTop: 5, opacity: 0.8 }}>
              «{answerText}»
            </div>
          </Card>
        </Div>
      </Panel>
    );
  }

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Вопрос дня</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
          {new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · вечерняя рефлексия
        </div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 9, minHeight: 'calc(100vh - 130px)' }}>
        {/* Q1 */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
            1 · Каким НФО было для тебя сегодня?
          </div>
          <Input
            value={answerText}
            onChange={(e) => setAnswerText(e.target.value)}
            placeholder="Напиши своими словами — одно предложение или больше..."
            style={{ minHeight: 52 }}
          />
        </Card>

        {/* Q2 */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 2 }}>
            2 · Что больше всего повлияло?
          </div>
          <div style={{ fontSize: 8, color: '#888', marginBottom: 7 }}>
            Выбери до 3 вариантов · выбрано {selectedFactors.length}/3
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {FACTORS.map((f) => {
              const isSelected = selectedFactors.includes(f);
              return (
                <div
                  key={f}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '5px 8px',
                    borderRadius: 8, cursor: selectedFactors.length >= 3 && !isSelected ? 'not-allowed' : 'pointer',
                    background: isSelected ? '#3b4ec0' : '#f5f6ff',
                    border: `1px solid ${isSelected ? '#3b4ec0' : '#d0d4ff'}`,
                    opacity: selectedFactors.length >= 3 && !isSelected ? 0.5 : 1,
                  }}
                  onClick={() => toggleFactor(f)}
                >
                  <div style={{
                    width: 14, height: 14, borderRadius: 3,
                    background: isSelected ? '#fff' : 'transparent',
                    border: isSelected ? 'none' : '1.5px solid #d0d4ff',
                    flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    {isSelected && <div style={{ width: 8, height: 8, background: '#3b4ec0', borderRadius: 2 }} />}
                  </div>
                  <div style={{ fontSize: 10, color: isSelected ? '#fff' : '#555', fontWeight: isSelected ? 500 : 400 }}>
                    {f}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Button
          stretched
          size="l"
          disabled={!answerText.trim() || selectedFactors.length === 0 || sending}
          style={{ background: '#3b4ec0', borderRadius: 12 }}
          onClick={handleSubmit}
        >
          {sending ? 'Отправка...' : 'Отправить ответ'}
        </Button>
      </Div>
    </Panel>
  );
};