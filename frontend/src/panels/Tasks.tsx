import React, { useEffect, useState, useRef } from 'react';
import { Panel, Div, Text, Button, Input, Card } from '@vkontakte/vkui';
import { getTasks, submitTask } from '../api/client';

interface Props {
  id: string;
}

const MAX_PHOTOS = 3;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export const Tasks: React.FC<Props> = ({ id }) => {
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [answerText, setAnswerText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!selectedTask) loadTasks();
  }, [selectedTask]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await getTasks();
      setTasks(data);
    } catch (e) {
      console.error('Load tasks error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const remaining = MAX_PHOTOS - photos.length;
    const toAdd = files.slice(0, remaining);
    try {
      const encoded = await Promise.all(toAdd.map(fileToBase64));
      setPhotos((prev) => [...prev, ...encoded].slice(0, MAX_PHOTOS));
    } catch (err) {
      console.error('Photo encode error:', err);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!answerText.trim() || !selectedTask) return;
    setSending(true);
    try {
      await submitTask(selectedTask.id, {
        answerText: answerText.trim(),
        photos: photos.length > 0 ? photos : undefined,
      });
      setAnswerText('');
      setPhotos([]);
      setSelectedTask(null);
      loadTasks();
    } catch (e) {
      console.error('Submit task error:', e);
    } finally {
      setSending(false);
    }
  };

  const statusLabel: Record<string, { text: string; color: string }> = {
    not_started: { text: 'Не выполнено', color: '#888' },
    pending: { text: 'На проверке', color: '#d97706' },
    approved: { text: 'Выполнено ✓', color: '#0f6e56' },
    rejected: { text: 'Отклонено', color: '#e74c3c' },
  };

  if (selectedTask) {
    return (
      <Panel id={id}>
        <div style={{
          background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Задание</div>
        </div>
        <Div style={{ background: '#f2f3f9', minHeight: 'calc(100vh - 130px)' }}>
          <Button mode="link" size="s" onClick={() => { setSelectedTask(null); setPhotos([]); }} style={{ marginBottom: 10, color: '#3b4ec0' }}>
            ← Назад к списку
          </Button>

          <Card style={{ padding: '11px 13px', marginBottom: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 5 }}>
              {selectedTask.title}
            </div>
            <div style={{ fontSize: 10, color: '#555', lineHeight: 1.5, marginBottom: 8 }}>
              {selectedTask.description}
            </div>
            {selectedTask.points && (
              <div style={{
                display: 'inline-block', fontSize: 9, fontWeight: 700,
                background: '#e2f8f3', color: '#0f6e56',
                borderRadius: 5, padding: '2px 8px',
              }}>
                +{selectedTask.points} баллов
              </div>
            )}
          </Card>

          <Card style={{ padding: '11px 13px' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginBottom: 5 }}>
              Выполнить задание
            </div>
            <Input
              value={answerText}
              onChange={(e) => setAnswerText(e.target.value)}
              placeholder="Твой ответ..."
              style={{ minHeight: 60 }}
            />

            <div style={{ marginTop: 8, marginBottom: 7 }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                style={{ display: 'none' }}
                onChange={handlePhotoSelect}
              />
              {photos.length < MAX_PHOTOS && (
                <Button
                  mode="secondary"
                  size="s"
                  stretched
                  onClick={() => fileInputRef.current?.click()}
                >
                  📷 Прикрепить фото ({photos.length}/{MAX_PHOTOS})
                </Button>
              )}
              {photos.length > 0 && (
                <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
                  {photos.map((photo, i) => (
                    <div key={i} style={{ position: 'relative' }}>
                      <img
                        src={photo}
                        alt={`Фото ${i + 1}`}
                        style={{ width: 60, height: 60, objectFit: 'cover', borderRadius: 6 }}
                      />
                      <button
                        onClick={() => removePhoto(i)}
                        style={{
                          position: 'absolute', top: -4, right: -4,
                          background: '#e74c3c', color: '#fff', border: 'none',
                          borderRadius: '50%', width: 18, height: 18, fontSize: 10, cursor: 'pointer',
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ fontSize: 8, color: '#888', marginTop: 5 }}>
                jpg, png, webp — до {MAX_PHOTOS} шт.
              </div>
            </div>

            <Button
              stretched
              size="l"
              disabled={!answerText.trim() || sending}
              style={{ background: '#3b4ec0', borderRadius: 9 }}
              onClick={handleSubmit}
            >
              {sending ? 'Отправка...' : 'Отправить'}
            </Button>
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
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Задания</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
          Практические задания
        </div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 'calc(100vh - 130px)' }}>
        {loading ? (
          <Text style={{ textAlign: 'center', padding: 20, color: '#888' }}>Загрузка...</Text>
        ) : tasks.length === 0 ? (
          <Text style={{ textAlign: 'center', padding: 20, color: '#888' }}>
            Нет доступных заданий
          </Text>
        ) : (
          tasks.map((task) => {
            const st = statusLabel[task.status] || statusLabel.not_started;
            return (
              <Card
                key={task.id}
                style={{ padding: '11px 13px', cursor: 'pointer' }}
                onClick={() => task.status !== 'approved' && setSelectedTask(task)}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, fontWeight: 600 }}>{task.title}</div>
                    <div style={{ fontSize: 9, color: '#888', marginTop: 2, lineHeight: 1.4 }}>
                      {task.description?.slice(0, 80)}...
                    </div>
                    <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                      {task.points && (
                        <div style={{
                          fontSize: 8, fontWeight: 700,
                          background: '#e2f8f3', color: '#0f6e56',
                          borderRadius: 4, padding: '1px 6px',
                        }}>
                          +{task.points} б.
                        </div>
                      )}
                      {task.deadline && (
                        <div style={{ fontSize: 8, color: '#888' }}>
                          до {new Date(task.deadline).toLocaleDateString('ru-RU')}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{
                    fontSize: 9, fontWeight: 600, color: st.color,
                    whiteSpace: 'nowrap',
                  }}>
                    {st.text}
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </Div>
    </Panel>
  );
};
