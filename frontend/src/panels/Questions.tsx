import React, { useEffect, useState } from 'react';
import { Panel, Div, Text, Button, Input } from '@vkontakte/vkui';
import { getReflections, answerReflection } from '../api/client';

interface Props {
  id: string;
}

export const Questions: React.FC<Props> = ({ id }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState<number | null>(null);

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    try {
      const data = await getReflections();
      setQuestions(data);
    } catch (e) {
      console.error('Load questions error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = async (questionId: number) => {
    const text = answers[questionId];
    if (!text || !text.trim()) return;
    setSending(questionId);
    try {
      await answerReflection(questionId, text);
      setQuestions((prev) =>
        prev.map((q) =>
          q.id === questionId ? { ...q, isAnswered: true, status: 'answered' } : q
        )
      );
      setAnswers((prev) => ({ ...prev, [questionId]: '' }));
    } catch (e) {
      console.error('Answer error:', e);
    } finally {
      setSending(null);
    }
  };

  const typeLabels: Record<string, string> = {
    entrance: 'Входной вопрос',
    day: 'Вопрос дня',
    after_block: 'После блока',
    final: 'Итоговая рефлексия',
  };

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Вопросы</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
          Рефлексия и смысловая фиксация
        </div>
      </div>

      <Div style={{ display: 'flex', flexDirection: 'column', gap: 8, background: '#f2f3f9', minHeight: 'calc(100vh - 130px)' }}>
        {loading ? (
          <Text style={{ textAlign: 'center', padding: 20, color: '#888' }}>Загрузка...</Text>
        ) : questions.length === 0 ? (
          <Text style={{ textAlign: 'center', padding: 20, color: '#888' }}>
            Нет доступных вопросов
          </Text>
        ) : (
          questions.map((q) => (
            <div key={q.id} style={{ background: '#fff', borderRadius: 12, padding: '11px 13px' }}>
              {/* Статус: отвечен / заблокирован */}
              {q.isAnswered ? (
                <div style={{
                  background: '#e2f8f3', border: '1px solid #3bbfa0',
                  borderRadius: 11, padding: '9px 13px', display: 'flex',
                  alignItems: 'center', gap: 9, marginBottom: 9,
                }}>
                  <span style={{ fontSize: 18 }}>✅</span>
                  <span style={{ fontSize: 10, color: '#0f6e56', fontWeight: 500 }}>
                    {typeLabels[q.type] || 'Вопрос'} отвечен
                  </span>
                </div>
              ) : q.publishTime && new Date(q.publishTime) > new Date() ? (
                <div style={{
                  background: '#f8f8f8', border: '1px solid #eee',
                  borderRadius: 11, padding: '9px 13px', display: 'flex',
                  alignItems: 'center', gap: 9, marginBottom: 9, opacity: 0.55,
                }}>
                  <span style={{ fontSize: 18 }}>🔒</span>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 500, color: '#aaa' }}>
                      {typeLabels[q.type] || 'Вопрос'}
                    </div>
                    <div style={{ fontSize: 9, color: '#ccc' }}>
                      Откроется {new Date(q.publishTime).toLocaleString('ru-RU')}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{
                    fontSize: 9, fontWeight: 700, color: '#3b4ec0',
                    textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5,
                  }}>
                    {typeLabels[q.type] || 'Вопрос'}
                  </div>
                  <div style={{
                    fontSize: 11, fontWeight: 500, lineHeight: 1.5, marginBottom: 9,
                  }}>
                    {q.text}
                  </div>
                  <Input
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder="Напиши свои мысли..."
                    style={{ minHeight: 46 }}
                  />
                  <Button
                    stretched
                    size="l"
                    disabled={!answers[q.id]?.trim() || sending === q.id}
                    style={{
                      marginTop: 7, background: '#3b4ec0', borderRadius: 9,
                    }}
                    onClick={() => handleAnswer(q.id)}
                  >
                    {sending === q.id ? 'Отправка...' : `Отправить ответ +${q.points} б.`}
                  </Button>
                </>
              )}
            </div>
          ))
        )}
      </Div>
    </Panel>
  );
};