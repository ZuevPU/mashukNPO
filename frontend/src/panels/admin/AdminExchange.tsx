import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button } from '@vkontakte/vkui';
import { adminGetPendingExchange, adminModerateExchange } from '../../api/client';

export const AdminExchange: React.FC<{ id: string }> = ({ id }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    setLoading(true);
    try {
      setQuestions(await adminGetPendingExchange());
    } catch (e) {
      console.error('Load pending exchange error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleModerate = async (qId: number, status: 'approved' | 'rejected') => {
    try {
      await adminModerateExchange(qId, status);
      setQuestions((prev) => prev.filter((q) => q.id !== qId));
    } catch (e) {
      console.error('Moderate error:', e);
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>💡 Модерация обмена опытом</PanelHeader>
      <Div>
        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Загрузка...</Text>
        ) : questions.length === 0 ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Нет вопросов на модерации</Text>
        ) : (
          questions.map((q) => (
            <Card key={q.id} style={{ padding: '9px 11px', marginBottom: 6 }}>
              <div style={{ fontSize: 11, fontWeight: 600, lineHeight: 1.4 }}>{q.text}</div>
              <div style={{ fontSize: 9, color: '#888', marginTop: 4 }}>
                {q.user?.firstName} {q.user?.lastName} · {q.user?.track} · {q.scope === 'all' ? 'Всем' : 'Трек'}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                <Button size="s" style={{ background: '#0f6e56', flex: 1 }} onClick={() => handleModerate(q.id, 'approved')}>
                  Одобрить
                </Button>
                <Button size="s" mode="outline" style={{ color: '#e74c3c', borderColor: '#e74c3c', flex: 1 }} onClick={() => handleModerate(q.id, 'rejected')}>
                  Отклонить
                </Button>
              </div>
            </Card>
          ))
        )}
      </Div>
    </Panel>
  );
};
