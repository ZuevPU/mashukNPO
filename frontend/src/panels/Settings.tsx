import React, { useState } from 'react';
import { Panel, Div, Text, Button, Input, Card } from '@vkontakte/vkui';
import { useStore } from '../store/userStore';
import { updateMyProfile } from '../api/client';

interface Props {
  id: string;
}

export const Settings: React.FC<Props> = ({ id }) => {
  const user = useStore((s) => s.user);
  const setUser = useStore((s) => s.setUser);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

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

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Настройки</div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 'calc(100vh - 130px)' }}>
        {/* Profile */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
            Профиль
          </div>
          <div style={{ marginBottom: 11 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', display: 'block', marginBottom: 3 }}>
              Имя
            </div>
            <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} />
          </div>
          <div style={{ marginBottom: 11 }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', display: 'block', marginBottom: 3 }}>
              Фамилия
            </div>
            <Input value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <Button
            stretched
            size="l"
            disabled={!firstName.trim() || saving}
            style={{ background: '#3b4ec0', borderRadius: 9 }}
            onClick={handleSave}
          >
            {saving ? 'Сохранение...' : saved ? '✅ Сохранено!' : 'Сохранить'}
          </Button>
        </Card>

        {/* Info */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
            Информация
          </div>
          <div style={{ fontSize: 10, color: '#555', lineHeight: 1.6 }}>
            <div>📋 Трек: <strong>{user?.track || 'Не выбран'}</strong></div>
            <div>🏆 Баллы: <strong>{user?.points || 0}</strong></div>
            <div>🧠 Уровень рефлексии: <strong>{user?.reflectionLevel || 1}</strong></div>
          </div>
        </Card>

        {/* About */}
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 5 }}>
            О приложении
          </div>
          <div style={{ fontSize: 10, color: '#888', lineHeight: 1.6 }}>
            <div>Версия: 1.0.0</div>
            <div>Цифровой помощник участника</div>
            <div>«Всероссийского форума неформального образования»</div>
          </div>
        </Card>
      </Div>
    </Panel>
  );
};