import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text } from '@vkontakte/vkui';
import { getMyProfile } from '../../api/client';
import { useStore } from '../../store/userStore';

interface DashboardStats {
  totalUsers: number;
  totalEvents: number;
  pendingSubmissions: number;
  pendingExchange: number;
}

export const AdminDashboard: React.FC<{ id: string }> = ({ id }) => {
  const user = useStore((s) => s.user);
  const [stats, setStats] = useState<DashboardStats>({
    totalUsers: 0, totalEvents: 0, pendingSubmissions: 0, pendingExchange: 0,
  });

  // Заглушка данных — в реальности запрос к /api/admin/dashboard
  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [users, events] = await Promise.all([
          fetch('/api/admin/users').then((r) => r.json()).catch(() => []),
          fetch('/api/admin/submissions/pending').then((r) => r.json()).catch(() => []),
        ]);
        setStats({
          totalUsers: Array.isArray(users) ? users.length : 0,
          totalEvents: 0,
          pendingSubmissions: Array.isArray(events) ? events.length : 0,
          pendingExchange: 0,
        });
      } catch (e) {
        console.error('Dashboard load error:', e);
      }
    };
    fetchStats();
  }, []);

  return (
    <Panel id={id}>
      <PanelHeader>Админ-панель</PanelHeader>
      <Div>
        <Text style={{ fontSize: 12, fontWeight: 700, marginBottom: 12 }}>
          👋 Привет, {user?.firstName}! Панель управления форумом
        </Text>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <Card style={{ padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#3b4ec0' }}>{stats.totalUsers}</div>
            <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>👥 Участников</div>
          </Card>
          <Card style={{ padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#3b4ec0' }}>{stats.totalEvents}</div>
            <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>📅 Событий</div>
          </Card>
          <Card style={{ padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#d97706' }}>{stats.pendingSubmissions}</div>
            <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>⏳ Проверка заданий</div>
          </Card>
          <Card style={{ padding: 12, textAlign: 'center' }}>
            <div style={{ fontSize: 24, fontWeight: 700, color: '#d97706' }}>{stats.pendingExchange}</div>
            <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>💡 Модерация вопросов</div>
          </Card>
        </div>
      </Div>
    </Panel>
  );
};