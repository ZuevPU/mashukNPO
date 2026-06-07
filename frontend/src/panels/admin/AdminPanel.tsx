import React from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button } from '@vkontakte/vkui';
import { adminExportCsv } from '../../api/client';

interface Props {
  id: string;
  onNavigate: (panel: string) => void;
}

const EXPORT_ENTITIES = [
  { id: 'users', label: 'Участники' },
  { id: 'events', label: 'Расписание' },
  { id: 'reflections', label: 'Рефлексия' },
  { id: 'tasks', label: 'Задания' },
  { id: 'exchange', label: 'Обмен опытом' },
  { id: 'rating', label: 'Рейтинг' },
  { id: 'checkins', label: 'Чекины' },
];

export const AdminPanel: React.FC<Props> = ({ id, onNavigate }) => {
  const sections = [
    { id: 'adminDashboard', icon: '📊', title: 'Сводка', desc: 'Статистика форума', bg: '#e8eaff' },
    { id: 'adminUsers', icon: '👥', title: 'Участники', desc: 'Список, фильтры, баллы', bg: '#e2f8f3' },
    { id: 'adminEvents', icon: '📅', title: 'Расписание', desc: 'Управление событиями', bg: '#fff5e8' },
    { id: 'adminTasks', icon: '⭐', title: 'Задания', desc: 'CRUD + проверка', bg: '#f0eeff' },
    { id: 'adminReflections', icon: '💬', title: 'Вопросы', desc: 'Рефлексия + ответы', bg: '#fce7f3' },
    { id: 'adminExchange', icon: '💡', title: 'Обмен опытом', desc: 'Модерация', bg: '#fff7ed' },
    { id: 'adminBroadcasts', icon: '📨', title: 'Рассылки', desc: 'Отправка сообщений', bg: '#f0fdf4' },
    { id: 'adminSettings', icon: '⚙️', title: 'Настройки', desc: 'Баллы, слоты', bg: '#f5f5f5' },
  ];

  const handleExport = async (entity: string) => {
    try {
      const res = await adminExportCsv(entity);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${entity}-export.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      console.error('Export error:', e);
      alert('Ошибка выгрузки CSV');
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>Админ-панель</PanelHeader>
      <Div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div style={{
          fontSize: 10, fontWeight: 700, color: '#888',
          textTransform: 'uppercase', letterSpacing: '0.07em', margin: '4px 0 2px',
        }}>
          Разделы управления
        </div>
        {sections.map((sec) => (
          <Card
            key={sec.id}
            style={{
              padding: '10px 13px', display: 'flex', alignItems: 'center',
              gap: 11, cursor: 'pointer',
            }}
            onClick={() => onNavigate(sec.id)}
          >
            <div style={{
              width: 34, height: 34, borderRadius: 9, background: sec.bg,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 17, flexShrink: 0,
            }}>
              {sec.icon}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 600 }}>{sec.title}</div>
              <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>{sec.desc}</div>
            </div>
            <div style={{ fontSize: 15, color: '#ddd' }}>›</div>
          </Card>
        ))}

        <div style={{
          fontSize: 10, fontWeight: 700, color: '#888',
          textTransform: 'uppercase', letterSpacing: '0.07em', margin: '8px 0 2px',
        }}>
          Выгрузка CSV
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {EXPORT_ENTITIES.map((e) => (
            <Button
              key={e.id}
              size="s"
              mode="outline"
              onClick={() => handleExport(e.id)}
            >
              {e.label}
            </Button>
          ))}
        </div>
      </Div>
    </Panel>
  );
};
