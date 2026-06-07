import React, { useState, useEffect } from 'react';
import { Panel, Div, Button, Input, Card, Switch } from '@vkontakte/vkui';
import { useStore } from '../store/userStore';
import { updateMyProfile } from '../api/client';
import {
  requestNotifications,
  requestMessagesFromGroup,
  getMessagesPermission,
  getNotificationsPermission,
  clearMessagesPermission,
  clearNotificationsPermission,
} from '../lib/vkBridge';

interface Props {
  id: string;
}

export const Settings: React.FC<Props> = ({ id }) => {
  const user = useStore((s) => s.user);
  const setUser = useStore((s) => s.setUser);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [notifications, setNotifications] = useState(false);
  const [messagesFromGroup, setMessagesFromGroup] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    getMessagesPermission().then(setMessagesFromGroup);
    getNotificationsPermission().then(setNotifications);
  }, []);

  const handleSave = async () => {
    if (!firstName.trim()) return;
    setSaving(true);
    try {
      await updateMyProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
      });
      setUser({ ...user!, firstName: firstName.trim(), lastName: lastName.trim() || null });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error('Save error:', e);
    } finally {
      setSaving(false);
    }
  };

  const handleNotificationsToggle = async (enabled: boolean) => {
    if (enabled) {
      const ok = await requestNotifications();
      if (ok) setNotifications(true);
    } else {
      await clearNotificationsPermission();
      setNotifications(false);
    }
  };

  const handleMessagesToggle = async (enabled: boolean) => {
    if (enabled) {
      const ok = await requestMessagesFromGroup();
      if (ok) setMessagesFromGroup(true);
    } else {
      await clearMessagesPermission();
      setMessagesFromGroup(false);
    }
  };

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Настройки</div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 'calc(100vh - 130px)' }}>
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
            Профиль
          </div>
          <div style={{ marginBottom: 11 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', display: 'block', marginBottom: 3 }}>Имя</div>
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div style={{ marginBottom: 11 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', display: 'block', marginBottom: 3 }}>Фамилия</div>
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <Button
            stretched size="l"
            disabled={!firstName.trim() || saving}
            style={{ background: '#3b4ec0', borderRadius: 9 }}
            onClick={handleSave}
          >
            {saving ? 'Сохранение...' : saved ? 'Сохранено!' : 'Сохранить'}
          </Button>
        </Card>

        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
            Уведомления
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600 }}>Сообщения от сообщества</div>
              <div style={{ fontSize: 9, color: '#888', marginTop: 2 }}>Нужно для push о заданиях и вопросах</div>
            </div>
            <Switch checked={messagesFromGroup} onChange={(e) => handleMessagesToggle(e.target.checked)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 600 }}>Push-уведомления</div>
              <div style={{ fontSize: 9, color: '#888', marginTop: 2 }}>Напоминания в VK</div>
            </div>
            <Switch checked={notifications} onChange={(e) => handleNotificationsToggle(e.target.checked)} />
          </div>
        </Card>

        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>Информация</div>
          <div style={{ fontSize: 10, color: '#555', lineHeight: 1.6 }}>
            <div>Трек: <strong>{user?.track || 'Не выбран'}</strong></div>
            <div>Баллы: <strong>{user?.points || 0}</strong></div>
            <div>Уровень рефлексии: <strong>{user?.reflectionLevel || 1}</strong></div>
          </div>
        </Card>

        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>О приложении</div>
          <div style={{ fontSize: 10, color: '#888', lineHeight: 1.6 }}>
            <div>Версия: 1.0.0</div>
            <div>Цифровой помощник участника «Всероссийского форума неформального образования»</div>
          </div>
        </Card>
      </Div>
    </Panel>
  );
};
