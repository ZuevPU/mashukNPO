import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button, Input, Select } from '@vkontakte/vkui';

export const AdminUsers: React.FC<{ id: string }> = ({ id }) => {
  const [users, setUsers] = useState<any[]>([]);
  const [filter, setFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      const data = await fetch('/api/admin/users').then((r) => r.json());
      setUsers(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Load users error:', e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = users.filter((u) =>
    !filter || u.track === filter || filter === 'all'
  );

  return (
    <Panel id={id}>
      <PanelHeader>👥 Участники ({users.length})</PanelHeader>
      <Div>
        <Text style={{ fontSize: 10, marginBottom: 8 }}>
          Всего зарегистрировано: {users.length}
        </Text>

        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888' }}>Загрузка...</Text>
        ) : (
          users.map((u: any) => (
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
              <div style={{ fontSize: 9, color: '#aaa', marginTop: 4 }}>
                VK ID: {u.vkId} · Ур. рефлексии: {u.reflectionLevel}
              </div>
            </Card>
          ))
        )}
      </Div>
    </Panel>
  );
};