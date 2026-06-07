import React, { useState, useEffect } from 'react';
import bridge from '@vkontakte/vk-bridge';
import { Panel, PanelHeader, Button, Input, Card, Div, Text, Headline } from '@vkontakte/vkui';
import { updateMyProfile, getMyProfile } from '../api/client';
import { useStore } from '../store/userStore';
import { requestVkUserInfo, requestMessagesFromGroup } from '../lib/vkBridge';

const TRACKS = [
  'Просветительские программы',
  'НФО и образование',
  'Обучение тренеров',
  'Аттестация тренеров',
  'Действующий состав АТ РСМ',
];

interface Props {
  id: string;
  onComplete: () => void;
  initialVkName?: { firstName: string; lastName?: string } | null;
}

export const Onboarding: React.FC<Props> = ({ id, onComplete, initialVkName }) => {
  const [step, setStep] = useState<'welcome' | 'registration'>('welcome');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [selectedTrack, setSelectedTrack] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const setUser = useStore((s) => s.setUser);

  useEffect(() => {
    async function loadVkName() {
      const info = initialVkName || await requestVkUserInfo();
      if (info?.firstName) setFirstName(info.firstName);
      if (info?.lastName) setLastName(info.lastName);
    }
    loadVkName();
  }, [initialVkName]);

  const handleStartRegistration = async () => {
    if (bridge.isEmbedded()) {
      await requestMessagesFromGroup();
    }
    setStep('registration');
  };

  const handleRegister = async () => {
    if (!firstName.trim() || !selectedTrack) return;
    setSaving(true);
    try {
      await updateMyProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        track: selectedTrack,
      });
      const profile = await getMyProfile();
      setUser(profile);
      onComplete();
    } catch (e) {
      console.error('Registration error:', e);
    } finally {
      setSaving(false);
    }
  };

  if (step === 'welcome') {
    return (
      <Panel id={id}>
        <PanelHeader>Форум НФО</PanelHeader>
        <div style={{
          background: 'linear-gradient(160deg,#3b4ec0,#4f5ed4 50%,#6b5ecf)',
          padding: '32px 18px 28px',
          minHeight: '500px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          color: '#fff',
        }}>
          <Headline level="1" style={{ marginBottom: 8, textAlign: 'center' }}>
            Привет{firstName ? `, ${firstName}` : ''}! 👋
          </Headline>
          <Text style={{
            fontSize: 12, textAlign: 'center', lineHeight: 1.6, marginBottom: 12,
            opacity: 0.88,
          }}>
            Я — твой помощник на Форуме неформального образования. Буду рядом всю программу.
          </Text>
          <ul style={{
            listStyle: 'none', width: '100%', marginBottom: 22, padding: 0,
          }}>
            {[
              'ориентирую в расписании своего трека',
              'помогаю фиксировать мысли и рефлексию',
              'соединяю участников через «Обмен опытом»',
              'собираю твой личный путь участия',
            ].map((item, i) => (
              <li key={i} style={{
                fontSize: 11, opacity: 0.88, padding: '3px 0 3px 16px',
                position: 'relative', lineHeight: 1.55,
              }}>
                <span style={{ position: 'absolute', left: 4, color: '#3bbfa0' }}>•</span>
                {item}
              </li>
            ))}
          </ul>
          <Button
            size="l"
            mode="outline"
            style={{
              width: '100%', marginTop: 'auto', borderColor: 'rgba(255,255,255,0.5)',
              color: '#fff', borderRadius: 14, padding: 12,
            }}
            onClick={handleStartRegistration}
          >
            Начать регистрацию
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 16px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Регистрация</div>
        <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
          Шаг 1 из 2 — данные участника
        </div>
      </div>
      <Div>
        <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginBottom: 3 }}>
          Фамилия
        </div>
        <Input
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          placeholder="Иванова"
        />
        <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginTop: 11, marginBottom: 3 }}>
          Имя
        </div>
        <Input
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          placeholder="Мария"
        />
        <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginTop: 11, marginBottom: 8 }}>
          Направление участия
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 5 }}>
          {TRACKS.map((track) => (
            <Card
              key={track}
              style={{
                padding: '7px 9px',
                fontSize: 10,
                cursor: 'pointer',
                background: selectedTrack === track ? '#3b4ec0' : '#fff',
                color: selectedTrack === track ? '#fff' : '#555',
                fontWeight: selectedTrack === track ? 600 : 400,
                border: `1px solid ${selectedTrack === track ? '#3b4ec0' : '#d0d4ff'}`,
                borderRadius: 9,
                gridColumn: track === 'Действующий состав АТ РСМ' ? '1 / -1' : undefined,
              }}
              onClick={() => setSelectedTrack(track)}
            >
              {track}
            </Card>
          ))}
        </div>
        <Button
          size="l"
          stretched
          disabled={!firstName.trim() || !selectedTrack || saving}
          style={{ marginTop: 13, background: '#3b4ec0', borderRadius: 12 }}
          onClick={handleRegister}
        >
          {saving ? 'Сохранение...' : 'Зарегистрироваться →'}
        </Button>
      </Div>
    </Panel>
  );
};
