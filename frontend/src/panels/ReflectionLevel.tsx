import React, { useEffect, useState } from 'react';
import { Panel, Div, Card, Text } from '@vkontakte/vkui';
import { useStore } from '../store/userStore';
import { getMyRating } from '../api/client';

interface Props {
  id: string;
}

const LEVEL_NAMES = [
  '',
  'Начал задумываться',
  'Удерживаю важное',
  'Соединяю опыт',
  'Вижу картину целиком',
  'Строю свою траекторию',
];

const LEVEL_ICONS = ['', '🌱', '🌿', '🌳', '🔭', '🚀'];

const THRESHOLDS = [0, 50, 100, 150, 200];

export const ReflectionLevel: React.FC<Props> = ({ id }) => {
  const user = useStore((s) => s.user);
  const [myRating, setMyRating] = useState<any>(null);

  useEffect(() => {
    getMyRating().then(setMyRating).catch(console.error);
  }, []);

  const level = user?.reflectionLevel || 1;
  const reflectionPoints = user?.reflectionPoints || 0;
  const nextThreshold = level < 5 ? THRESHOLDS[level] : null;
  const currentThreshold = THRESHOLDS[level - 1];
  const progress = nextThreshold
    ? Math.min(100, Math.max(0, ((reflectionPoints - currentThreshold) / (nextThreshold - currentThreshold)) * 100))
    : 100;
  const pointsToNext = myRating?.pointsToNextLevel ?? (nextThreshold ? nextThreshold - reflectionPoints : 0);

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Уровень рефлексии</div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 'calc(100vh - 130px)' }}>
        <Card style={{ padding: 20, textAlign: 'center' }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>{LEVEL_ICONS[level]}</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: '#3b4ec0' }}>
            Уровень {level}
          </div>
          <div style={{ fontSize: 12, color: '#555', marginTop: 4 }}>
            {LEVEL_NAMES[level]}
          </div>
          <div style={{ fontSize: 10, color: '#888', marginTop: 8 }}>
            {reflectionPoints} баллов рефлексии
          </div>
        </Card>

        <Card style={{ padding: '13px 15px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: 8 }}>
            Прогресс до следующего уровня
          </div>
          <div style={{
            background: '#f0f2f8', borderRadius: 6, height: 10,
            overflow: 'hidden', marginBottom: 6,
          }}>
            <div style={{
              background: 'linear-gradient(90deg,#3bbfa0,#0f6e56)',
              height: '100%', borderRadius: 6,
              width: `${progress}%`,
              transition: 'width 0.3s',
            }} />
          </div>
          {nextThreshold ? (
            <Text style={{ fontSize: 10, color: '#888' }}>
              Ещё {Math.max(0, pointsToNext)} баллов до уровня {level + 1} ({LEVEL_NAMES[level + 1]})
            </Text>
          ) : (
            <Text style={{ fontSize: 10, color: '#0f6e56', fontWeight: 600 }}>
              Максимальный уровень достигнут!
            </Text>
          )}
        </Card>

        <Card style={{ padding: '13px 15px' }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#888', textTransform: 'uppercase', marginBottom: 8 }}>
            Все уровни
          </div>
          {THRESHOLDS.map((threshold, i) => {
            const lvl = i + 1;
            const isCurrent = lvl === level;
            const isPassed = lvl < level;
            return (
              <div
                key={lvl}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 0',
                  borderBottom: i < THRESHOLDS.length - 1 ? '0.5px solid #eee' : 'none',
                  opacity: isPassed || isCurrent ? 1 : 0.5,
                }}
              >
                <div style={{ fontSize: 20 }}>{LEVEL_ICONS[lvl]}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: isCurrent ? 700 : 500, color: isCurrent ? '#3b4ec0' : '#333' }}>
                    Ур. {lvl}: {LEVEL_NAMES[lvl]}
                  </div>
                  <div style={{ fontSize: 9, color: '#888' }}>
                    от {threshold} баллов
                  </div>
                </div>
                {isPassed && <span style={{ color: '#0f6e56', fontSize: 14 }}>✓</span>}
                {isCurrent && (
                  <span style={{
                    fontSize: 8, fontWeight: 700, background: '#e8eaff',
                    color: '#3b4ec0', borderRadius: 4, padding: '2px 6px',
                  }}>
                    Сейчас
                  </span>
                )}
              </div>
            );
          })}
        </Card>
      </Div>
    </Panel>
  );
};
