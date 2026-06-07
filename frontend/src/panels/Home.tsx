import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Button, Card, Div, Text, Headline } from '@vkontakte/vkui';
import { useStore } from '../store/userStore';
import { getCurrentEvent, getMyRating } from '../api/client';

interface Props {
  id: string;
  onNavigate: (panel: string) => void;
}

export const Home: React.FC<Props> = ({ id, onNavigate }) => {
  const user = useStore((s) => s.user);
  const [currentEvent, setCurrentEvent] = useState<any>(null);
  const [myRating, setMyRating] = useState<any>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [event, rating] = await Promise.all([
        getCurrentEvent().catch(() => null),
        getMyRating().catch(() => null),
      ]);
      setCurrentEvent(event?.id ? event : null);
      setMyRating(rating);
    } catch (e) {
      console.error('Home load error:', e);
    }
  };

  const sections: Array<{ id: string; icon: string; title: string; subtitle: string; bg: string }> = [
    { id: 'schedule', icon: '📅', title: 'Программа', subtitle: currentEvent
      ? `Далее: ${currentEvent.title}`
      : 'Расписание дня', bg: '#e8eaff' },
    { id: 'questions', icon: '💬', title: 'Вопросы', subtitle: 'Вопросы рефлексии', bg: '#e2f8f3' },
    { id: 'tasks', icon: '⭐', title: 'Задания', subtitle: 'Практические задания', bg: '#fff5e8' },
    { id: 'exchange', icon: '💡', title: 'Обмен опытом', subtitle: 'Вопросы и ответы', bg: '#e2f8f3' },
    { id: 'rating', icon: '🏆', title: 'Рейтинг', subtitle: myRating?.trackPosition
      ? `${myRating.trackPosition} место в треке`
      : 'Мои баллы и позиция', bg: '#fff0e8' },
    { id: 'checkins', icon: '💚', title: 'Чекин состояния', subtitle: 'Эмоции и энергия', bg: '#e8fff0' },
    { id: 'nfoDay', icon: '📝', title: 'Вопрос дня', subtitle: 'Рефлексия дня', bg: '#fce7f3' },
    { id: 'diagnostic', icon: '🔍', title: 'Самодиагностика', subtitle: 'Оценка компетенций', bg: '#f0eeff' },
    { id: 'settings', icon: '⚙️', title: 'Настройки', subtitle: 'Профиль и уведомления', bg: '#f5f5f5' },
  ];

  if (user?.role === 'admin') {
    sections.push(
      { id: 'admin', icon: '⚙️', title: 'Админ-панель', subtitle: 'Управление форумом', bg: '#f0eeff' },
    );
  }

  const getInitials = () => {
    const first = user?.firstName?.[0] || 'У';
    const last = user?.lastName?.[0] || '';
    return (first + last).toUpperCase();
  };

  const getDayNumber = () => {
    const start = new Date('2025-06-18');
    const now = new Date();
    const diff = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    return Math.max(1, Math.min(4, diff));
  };

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <Headline level="2" style={{ color: '#fff' }}>
          Привет, {user?.firstName || 'Участник'}! 👋
        </Headline>
        <Text style={{ fontSize: 10, color: 'rgba(255,255,255,0.7)', marginTop: 2 }}>
          {new Date().toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' })} · День {getDayNumber()} программы
        </Text>
        <div style={{
          background: 'rgba(255,255,255,0.14)', borderRadius: 11, padding: '9px 11px',
          marginTop: 9, display: 'flex', gap: 9, alignItems: 'center',
        }}>
          <div style={{
            width: 34, height: 34, borderRadius: '50%', background: '#3bbfa0',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 11, fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>
            {getInitials()}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 600, color: '#fff' }}>
              {user?.firstName} {user?.lastName || ''}
            </div>
            {user?.track && (
              <div style={{
                fontSize: 8, fontWeight: 700,
                background: 'rgba(59,191,160,0.28)',
                border: '1px solid rgba(59,191,160,0.5)',
                color: '#3bbfa0', borderRadius: 5,
                padding: '1px 7px', display: 'inline-block', marginTop: 2,
              }}>
                {user.track}
              </div>
            )}
          </div>
          <div style={{
            background: '#3bbfa0', borderRadius: 7, padding: '3px 8px',
            fontSize: 9, fontWeight: 700, color: '#fff', flexShrink: 0,
          }}>
            {user?.points || 0} б.
          </div>
        </div>
      </div>

      {/* Current Event */}
      {currentEvent && (
        <div style={{ padding: '10px 14px 0', background: '#f2f3f9' }}>
          <div style={{
            fontSize: 9, fontWeight: 700, color: '#888',
            textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6,
          }}>
            Сейчас в программе
          </div>
          <div style={{
            background: 'linear-gradient(135deg,#0f6e56,#1a9070)',
            borderRadius: 12, padding: '10px 13px',
            display: 'flex', alignItems: 'center', gap: 10,
          }}>
            <div>
              <div style={{
                fontSize: 8, fontWeight: 700, color: 'rgba(255,255,255,0.7)',
                textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                {new Date(currentEvent.startTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })} —
                {new Date(currentEvent.endTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#fff', marginTop: 1 }}>
                {currentEvent.title}
              </div>
              {currentEvent.place && (
                <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.65)', marginTop: 2 }}>
                  📍 {currentEvent.place}
                </div>
              )}
            </div>
            <div style={{
              width: 8, height: 8, borderRadius: '50%', background: '#3bbfa0',
              marginLeft: 'auto', flexShrink: 0, animation: 'pulse 1.5s infinite',
            }} />
          </div>
        </div>
      )}

      {/* Sections */}
      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 7 }}>
        <div style={{
          fontSize: 10, fontWeight: 700, color: '#888',
          textTransform: 'uppercase', letterSpacing: '0.07em', margin: '4px 0 2px',
        }}>
          Разделы
        </div>
        {sections.map((sec) => (
          <Card
            key={sec.id}
            style={{ padding: '10px 13px', display: 'flex', alignItems: 'center', gap: 11, cursor: 'pointer' }}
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
              <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>{sec.subtitle}</div>
            </div>
            <div style={{ fontSize: 15, color: '#ddd' }}>›</div>
          </Card>
        ))}

        {/* Progress */}
        <div style={{
          fontSize: 10, fontWeight: 700, color: '#888',
          textTransform: 'uppercase', letterSpacing: '0.07em', margin: '4px 0 2px',
        }}>
          Мой прогресс
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
          <Card
            style={{ padding: '10px 11px', cursor: 'pointer' }}
            onClick={() => onNavigate('rating')}
          >
            <div style={{ fontSize: 18, marginBottom: 4 }}>🏆</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#3b4ec0' }}>
              {user?.points || 0} б.
            </div>
            <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>
              {myRating?.trackPosition ? `${myRating.trackPosition} место в треке` : 'Рейтинг'}
            </div>
            <div style={{
              background: '#f0f2f8', borderRadius: 3, height: 4,
              overflow: 'hidden', marginTop: 6,
            }}>
              <div style={{
                background: '#3bbfa0', height: '100%', borderRadius: 3,
                width: myRating?.pointsToNextLevel != null ? `${Math.min(100, Math.max(5, 100 - myRating.pointsToNextLevel))}%` : '0%',
              }} />
            </div>
          </Card>
          <Card
            style={{ padding: '10px 11px', cursor: 'pointer' }}
            onClick={() => onNavigate('reflectionLevel')}
          >
            <div style={{ fontSize: 18, marginBottom: 4 }}>🧠</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#3b4ec0' }}>
              Ур. {user?.reflectionLevel || 1}
            </div>
            <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>
              {['', 'Начал задумываться', 'Удерживаю важное', 'Соединяю опыт', 'Вижу картину целиком', 'Строю свою траекторию'][user?.reflectionLevel || 1]}
            </div>
            <div style={{
              background: '#f0f2f8', borderRadius: 3, height: 4,
              overflow: 'hidden', marginTop: 6,
            }}>
              <div style={{
                background: '#3bbfa0', height: '100%', borderRadius: 3,
                width: user?.reflectionLevel ? `${Math.min(100, (user.reflectionLevel) * 20)}%` : '0%',
              }} />
            </div>
          </Card>
        </div>
      </Div>
    </Panel>
  );
};