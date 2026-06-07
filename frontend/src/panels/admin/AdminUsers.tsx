import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button } from '@vkontakte/vkui';
import { adminGetUsers, adminAdjustPoints } from '../../api/client';

const TRACKS = [
  { label: 'Все треки', value: '' },
  { label: 'НФО и образование', value: 'НФО и образование' },
  { label: 'НФО и молодёжная политика', value: 'НФО и молодёжная политика' },
  { label: 'НФО и социальное проектирование', value: 'НФО и социальное проектирование' },
  { label: 'НФО и предпринимательство', value: 'НФО и предпринимательство' },
  { label: 'НФО и волонтёрство', value: 'НФО и волонтёрство' },
];

export const AdminUsers: React.FC<{ id: string }> = ({ id }) => {
  const [users, setUsers] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setUsers(await adminGetUsers());
    } catch (e) {
      console.error('Load users error:', e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = filter
    ? users.filter((u) => u.track === filter)
    : users;

  const handleAdjustPoints = async (userId: number) => {
    const points = Number(prompt('Корректировка баллов (+/-):', '10'));
    if (isNaN(points)) return;
    const comment = prompt('Комментарий (обязательно):');
    if (!comment) return;
    try {
      await adminAdjustPoints({ userId, points, comment });
      loadUsers();
    } catch (e) {
      console.error('Adjust points error:', e);
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>👥 Участники ({filtered.length})</PanelHeader>
      <Div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          style={{ width: '100%', padding: '8px 10px', borderRadius: 8, border: '1px solid #ddd', marginBottom: 10, fontSize: 12 }}
        >
          {TRACKS.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>

        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Загрузка...</Text>
        ) : (
          filtered.map((u: any) => (
            <Card key={u.id} style={{ padding: '9px 11px', marginBottom: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <div style={{
                  width: 30, height: 30, borderRadius: '50%', background: '#e8eaff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 10, fontWeight: 700, color: '#3b4ec0', flexShrink: 0,
                }}>
                  {(u.firstName?.[0] || '') + (u.lastName?.[0] || '')}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 600 }}>
                    {u.firstName} {u.lastName || ''}
                  </div>
                  <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>
                    {u.track || 'Нет трека'} · {u.role === 'admin' ? '👑 Админ' : '👤 Участник'}
                  </div>
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#3b4ec0' }}>
                  {u.points} б.
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
                <div style={{ fontSize: 9, color: '#aaa' }}>
                  VK ID: {u.vkId} · Ур. рефлексии: {u.reflectionLevel}
                </div>
                <Button mode="link" size="s" onClick={() => handleAdjustPoints(u.id)}>
                  ± баллы
                </Button>
              </div>
            </Card>
          ))
        )}
      </Div>
    </Panel>
  );
};
