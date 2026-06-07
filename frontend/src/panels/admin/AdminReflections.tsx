import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button } from '@vkontakte/vkui';
import { adminGetReflections, adminCreateReflection, adminDeleteReflection } from '../../api/client';

export const AdminReflections: React.FC<{ id: string }> = ({ id }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      setQuestions(await adminGetReflections());
    } catch (e) {
      console.error('Load reflections error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    const text = prompt('Текст вопроса:');
    if (!text) return;
    const type = prompt('Тип (daily/track/general):', 'daily') || 'daily';
    const publishTime = prompt('Время публикации (ISO):', new Date().toISOString());
    if (!publishTime) return;
    try {
      await adminCreateReflection({ text, type, publishTime, points: 10 });
      loadQuestions();
    } catch (e) {
      console.error('Create reflection error:', e);
    }
  };

  const handleDelete = async (qId: number) => {
    if (!confirm('Удалить вопрос?')) return;
    try {
      await adminDeleteReflection(qId);
      setQuestions((prev) => prev.filter((q) => q.id !== qId));
    } catch (e) {
      console.error('Delete reflection error:', e);
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>💬 Вопросы рефлексии</PanelHeader>
      <Div>
        <Button stretched size="l" style={{ background: '#3b4ec0', borderRadius: 9, marginBottom: 12 }} onClick={handleAdd}>
          + Добавить вопрос
        </Button>

        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Загрузка...</Text>
        ) : questions.length === 0 ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Нет вопросов</Text>
        ) : (
          questions.map((q) => (
            <Card key={q.id} style={{ padding: '9px 11px', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 9 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.4 }}>{q.text}</div>
                  <div style={{ fontSize: 9, color: '#888', marginTop: 3 }}>
                    {q.type} · +{q.points} б. · {q.track || 'all'}
                  </div>
                  <div style={{ fontSize: 8, color: '#aaa', marginTop: 2 }}>
                    {q.publishTime ? new Date(q.publishTime).toLocaleString('ru-RU') : ''}
                  </div>
                </div>
                <Button mode="outline" size="s" style={{ color: '#e74c3c', borderColor: '#e74c3c' }} onClick={() => handleDelete(q.id)}>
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
