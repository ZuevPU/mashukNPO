import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button } from '@vkontakte/vkui';
import {
  adminGetTasks, adminCreateTask, adminDeleteTask,
  adminGetPendingSubmissions, adminReviewSubmission,
} from '../../api/client';

export const AdminTasks: React.FC<{ id: string }> = ({ id }) => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [tab, setTab] = useState<'tasks' | 'review'>('tasks');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (tab === 'tasks') {
        setTasks(await adminGetTasks());
      } else {
        setSubmissions(await adminGetPendingSubmissions());
      }
    } catch (e) {
      console.error('Admin tasks load error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddTask = async () => {
    const title = prompt('Название задания:');
    if (!title) return;
    const description = prompt('Описание:') || title;
    const points = Number(prompt('Баллы:', '20') || '20');
    try {
      await adminCreateTask({ title, description, points });
      loadData();
    } catch (e) {
      console.error('Create task error:', e);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    if (!confirm('Удалить задание?')) return;
    try {
      await adminDeleteTask(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (e) {
      console.error('Delete task error:', e);
    }
  };

  const handleReview = async (subId: number, status: 'approved' | 'rejected') => {
    const adminComment = status === 'rejected' ? prompt('Причина отклонения:') || '' : undefined;
    try {
      await adminReviewSubmission(subId, { status, adminComment });
      setSubmissions((prev) => prev.filter((s) => s.id !== subId));
    } catch (e) {
      console.error('Review error:', e);
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>⭐ Задания</PanelHeader>
      <Div>
        <div style={{ display: 'flex', gap: 4, marginBottom: 10 }}>
          {(['tasks', 'review'] as const).map((t) => (
            <Button
              key={t}
              size="s"
              mode={tab === t ? 'primary' : 'secondary'}
              style={tab === t ? { background: '#3b4ec0' } : {}}
              onClick={() => setTab(t)}
            >
              {t === 'tasks' ? 'Список' : `На проверке (${submissions.length})`}
            </Button>
          ))}
        </div>

        {tab === 'tasks' && (
          <Button stretched size="l" style={{ background: '#3b4ec0', borderRadius: 9, marginBottom: 12 }} onClick={handleAddTask}>
            + Добавить задание
          </Button>
        )}

        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Загрузка...</Text>
        ) : tab === 'tasks' ? (
          tasks.length === 0 ? (
            <Text style={{ textAlign: 'center', color: '#888' }}>Нет заданий</Text>
          ) : (
            tasks.map((task) => (
              <Card key={task.id} style={{ padding: '9px 11px', marginBottom: 6 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>{task.title}</div>
                    <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>
                      +{task.points} б. {task.track && `· ${task.track}`}
                    </div>
                  </div>
                  <Button mode="outline" size="s" style={{ color: '#e74c3c', borderColor: '#e74c3c' }} onClick={() => handleDeleteTask(task.id)}>
                    ✕
                  </Button>
                </div>
              </Card>
            ))
          )
        ) : (
          submissions.length === 0 ? (
            <Text style={{ textAlign: 'center', color: '#888' }}>Нет заданий на проверке</Text>
          ) : (
            submissions.map((sub) => (
              <Card key={sub.id} style={{ padding: '9px 11px', marginBottom: 6 }}>
                <div style={{ fontSize: 11, fontWeight: 600 }}>{sub.task?.title}</div>
                <div style={{ fontSize: 9, color: '#888', marginTop: 2 }}>
                  {sub.user?.firstName} {sub.user?.lastName} · {sub.user?.track}
                </div>
                <div style={{ fontSize: 10, color: '#555', marginTop: 4, lineHeight: 1.4 }}>
                  {sub.answerText?.slice(0, 120)}{(sub.answerText?.length || 0) > 120 ? '...' : ''}
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
                  <Button size="s" style={{ background: '#0f6e56', flex: 1 }} onClick={() => handleReview(sub.id, 'approved')}>
                    Одобрить
                  </Button>
                  <Button size="s" mode="outline" style={{ color: '#e74c3c', borderColor: '#e74c3c', flex: 1 }} onClick={() => handleReview(sub.id, 'rejected')}>
                    Отклонить
                  </Button>
                </div>
              </Card>
            ))
          )
        )}
      </Div>
    </Panel>
  );
};
