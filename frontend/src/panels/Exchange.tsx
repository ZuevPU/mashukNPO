import React, { useEffect, useState } from 'react';
import { Panel, Div, Text, Button, Input, Card } from '@vkontakte/vkui';
import {
  getExchangeQuestions,
  createExchangeQuestion,
  getExchangeQuestionDetail,
  answerExchangeQuestion,
} from '../api/client';

interface Props {
  id: string;
}

export const Exchange: React.FC<Props> = ({ id }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [filter, setFilter] = useState<'all' | 'track'>('all');
  const [showAskForm, setShowAskForm] = useState(false);
  const [newQuestion, setNewQuestion] = useState('');
  const [questionScope, setQuestionScope] = useState<'all' | 'track'>('all');
  const [selectedQuestion, setSelectedQuestion] = useState<any>(null);
  const [answerText, setAnswerText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (!selectedQuestion) loadQuestions();
  }, [filter, selectedQuestion]);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const data = await getExchangeQuestions(filter);
      setQuestions(data);
    } catch (e) {
      console.error('Load exchange error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAskQuestion = async () => {
    if (!newQuestion.trim()) return;
    setSending(true);
    try {
      await createExchangeQuestion(newQuestion, questionScope);
      setNewQuestion('');
      setShowAskForm(false);
      loadQuestions();
    } catch (e) {
      console.error('Ask question error:', e);
    } finally {
      setSending(false);
    }
  };

  const handleSelectQuestion = async (qId: number) => {
    try {
      const detail = await getExchangeQuestionDetail(qId);
      setSelectedQuestion(detail);
    } catch (e) {
      console.error('Load question detail error:', e);
    }
  };

  const handleAnswer = async () => {
    if (!answerText.trim() || !selectedQuestion) return;
    setSending(true);
    try {
      await answerExchangeQuestion(selectedQuestion.id, answerText);
      setAnswerText('');
      handleSelectQuestion(selectedQuestion.id); // reload
    } catch (e) {
      console.error('Answer error:', e);
    } finally {
      setSending(false);
    }
  };

  // Детальный просмотр вопроса с ответами
  if (selectedQuestion) {
    return (
      <Panel id={id}>
        <div style={{
          background: 'linear-gradient(135deg,#3b4ec0,#6b5ecf)',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
            Обмен опытом 💡
          </div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>
            Ответы на вопрос
          </div>
        </div>
        <Div style={{ background: '#f2f3f9', minHeight: 'calc(100vh - 130px)' }}>
          <Button
            mode="link"
            size="s"
            onClick={() => setSelectedQuestion(null)}
            style={{ marginBottom: 10, color: '#3b4ec0' }}
          >
            ← Назад к ленте
          </Button>

          <Card style={{ padding: '11px 13px', marginBottom: 10 }}>
            <div style={{
              fontSize: 9, fontWeight: 700, color: '#3bbfa0',
              textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6,
            }}>
              Вопрос
            </div>
            <div style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.5, marginBottom: 5 }}>
              {selectedQuestion.text}
            </div>
            <div style={{ fontSize: 9, color: '#888' }}>
              {selectedQuestion.user?.firstName} · {selectedQuestion.user?.track || 'Участник'}
            </div>
          </Card>

          {/* Ответы */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, marginBottom: 10 }}>
            {selectedQuestion.answers?.map((a: any) => (
              <div key={a.id} style={{
                background: '#f5f6ff', borderRadius: 9, padding: '9px 11px',
              }}>
                <div style={{ fontSize: 10, lineHeight: 1.5 }}>
                  «{a.answerText}»
                </div>
                <div style={{ fontSize: 9, color: '#888', marginTop: 3 }}>
                  {a.user?.firstName} · {a.user?.track}
                </div>
              </div>
            ))}
            {(!selectedQuestion.answers || selectedQuestion.answers.length === 0) && (
              <Text style={{ textAlign: 'center', color: '#888', fontSize: 10 }}>
                Пока нет ответов. Будь первым!
              </Text>
            )}
          </div>

          {/* Свой ответ */}
          <Card style={{ padding: '11px 13px' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginBottom: 5 }}>
              Твой ответ
            </div>
            <Input
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Поделись своим опытом или идеей..."
            />
            <Button
              stretched
              size="l"
              disabled={!answerText.trim() || sending}
              style={{ marginTop: 7, background: '#3b4ec0', borderRadius: 9 }}
              onClick={handleAnswer}
            >
              {sending ? 'Отправка...' : 'Отправить ответ'}
            </Button>
          </Card>
        </Div>
      </Panel>
    );
  }

  // Лента вопросов
  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#6b5ecf)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>
          Обмен опытом 💡
        </div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>
          Задай вопрос — участники ответят
        </div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 9, minHeight: 'calc(100vh - 130px)' }}>
        {/* Форма вопроса */}
        {showAskForm ? (
          <Card style={{ padding: '11px 13px' }}>
            <div style={{
              fontSize: 9, fontWeight: 700, color: '#3b4ec0',
              textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5,
            }}>
              Задать вопрос
            </div>
            <Input
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="Что тебя сейчас волнует?"
            />
            <div style={{ display: 'flex', gap: 5, margin: '7px 0' }}>
              {(['all', 'track'] as const).map((s) => (
                <div
                  key={s}
                  style={{
                    flex: 1, padding: '5px 7px', borderRadius: 8, cursor: 'pointer',
                    textAlign: 'center', fontSize: 9,
                    background: questionScope === s ? '#3b4ec0' : '#f5f6ff',
                    color: questionScope === s ? '#fff' : '#3b4ec0',
                    border: `1px solid ${questionScope === s ? '#3b4ec0' : '#d0d4ff'}`,
                    fontWeight: questionScope === s ? 600 : 400,
                  }}
                  onClick={() => setQuestionScope(s)}
                >
                  {s === 'all' ? 'Всем участникам' : 'Только моему треку'}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 5 }}>
              <Button
                mode="outline"
                size="s"
                onClick={() => setShowAskForm(false)}
                style={{ flex: 1 }}
              >
                Отмена
              </Button>
              <Button
                size="s"
                disabled={!newQuestion.trim() || sending}
                style={{
                  flex: 2,
                  background: 'linear-gradient(135deg,#3b4ec0,#6b5ecf)',
                  borderRadius: 9,
                }}
                onClick={handleAskQuestion}
              >
                {sending ? '...' : 'Отправить вопрос'}
              </Button>
            </div>
          </Card>
        ) : (
          <Card style={{ padding: '11px 13px', cursor: 'pointer' }} onClick={() => setShowAskForm(true)}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginBottom: 5 }}>
              ✏️ Задать вопрос
            </div>
            <div style={{ fontSize: 10, color: '#888' }}>
              Напиши, что тебя волнует — участники ответят
            </div>
          </Card>
        )}

        {/* Фильтр */}
        <div style={{ display: 'flex', gap: 5 }}>
          {(['all', 'track'] as const).map((f) => (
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
              {f === 'all' ? 'Все треки' : 'Мой трек'}
            </div>
          ))}
        </div>

        {/* Лента */}
        <div style={{ fontSize: 9, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Вопросы участников
        </div>

        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888', fontSize: 10 }}>Загрузка...</Text>
        ) : questions.length === 0 ? (
          <Text style={{ textAlign: 'center', color: '#888', fontSize: 10 }}>
            Пока нет вопросов
          </Text>
        ) : (
          questions.map((q) => (
            <div
              key={q.id}
              style={{
                padding: '7px 0', borderBottom: '0.5px solid #f0f0f0',
                cursor: 'pointer',
              }}
              onClick={() => handleSelectQuestion(q.id)}
            >
              <div style={{ fontSize: 11, fontWeight: 500, lineHeight: 1.4 }}>{q.text}</div>
              <div style={{ fontSize: 9, color: '#888', marginTop: 2 }}>
                {q.answerCount} ответов · {q.scope === 'all' ? 'Все треки' : q.author?.track}
              </div>
            </div>
          ))
        )}
      </Div>
    </Panel>
  );
};