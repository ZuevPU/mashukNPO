import React, { useEffect, useState } from 'react';
import { Panel, Div, Text, Button, Card } from '@vkontakte/vkui';
import { useStore } from '../store/userStore';
import { getTrackRating, getAllRating, getMyRating } from '../api/client';

interface Props {
  id: string;
}

export const Rating: React.FC<Props> = ({ id }) => {
  const user = useStore((s) => s.user);
  const [tab, setTab] = useState<'track' | 'all'>('track');
  const [rating, setRating] = useState<any>(null);
  const [myPos, setMyPos] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [tab]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [my, data] = await Promise.all([
        getMyRating(),
        tab === 'track' ? getTrackRating(user?.track || undefined) : getAllRating(),
      ]);
      setMyPos(my);
      setRating(data);
    } catch (e) {
      console.error('Rating load error:', e);
    } finally {
      setLoading(false);
    }
  };

  const participants = rating?.participants || [];

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#3b4ec0,#4f5ed4)',
        padding: '13px 14px',
      }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Рейтинг</div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 8, minHeight: 'calc(100vh - 130px)' }}>
        {/* My points card */}
        <Card style={{ padding: 13, textAlign: 'center' }}>
          <div style={{ fontSize: 32, fontWeight: 700, color: '#3b4ec0' }}>
            {myPos?.points || 0}
          </div>
          <div style={{ fontSize: 10, color: '#888', marginTop: 2 }}>
            твои баллы · {myPos?.trackPosition ? `${myPos.trackPosition} место в треке` : 'Рейтинг'}
          </div>
          <div style={{
            background: '#f0f2f8', borderRadius: 4, height: 5,
            overflow: 'hidden', margin: '9px 0 4px',
          }}>
            <div style={{
              background: '#3bbfa0', height: '100%', borderRadius: 4,
              width: myPos?.pointsToNextLevel != null
                ? `${Math.min(100, Math.max(5, 100 - (myPos.pointsToNextLevel / 50) * 100))}%`
                : '0%',
            }} />
          </div>
          {myPos?.pointsToNextLevel != null && myPos.pointsToNextLevel > 0 && (
            <div style={{ fontSize: 9, color: '#ccc' }}>
              {myPos.pointsToNextLevel} баллов до следующего уровня
            </div>
          )}
        </Card>

        {/* Tabs */}
        <div style={{
          display: 'flex', gap: 3,
          background: '#f0f2f8', borderRadius: 9, padding: 3,
        }}>
          {(['track', 'all'] as const).map((t) => (
            <div
              key={t}
              style={{
                flex: 1, fontSize: 9, textAlign: 'center', padding: '4px 0',
                borderRadius: 7, cursor: 'pointer',
                background: tab === t ? '#3b4ec0' : 'transparent',
                color: tab === t ? '#fff' : '#999',
                fontWeight: tab === t ? 700 : 400,
              }}
              onClick={() => setTab(t)}
            >
              {t === 'track' ? 'Мой трек' : 'Все'}
            </div>
          ))}
        </div>

        {/* List */}
        {loading ? (
          <Text style={{ textAlign: 'center', color: '#888', fontSize: 10 }}>Загрузка...</Text>
        ) : participants.length === 0 ? (
          <Text style={{ textAlign: 'center', color: '#888', fontSize: 10 }}>Нет данных</Text>
        ) : (
          participants.map((p: any) => {
            const isMe = p.isMe || p.id === user?.id;
            return (
              <div
                key={p.id}
                style={{
                  background: '#fff', borderRadius: 9, padding: '7px 11px',
                  display: 'flex', alignItems: 'center', gap: 8,
                  border: isMe ? '1.5px solid #3b4ec0' : undefined,
                }}
              >
                <div style={{
                  fontSize: 11, fontWeight: 700, color: isMe ? '#3b4ec0' : '#3b4ec0',
                  minWidth: 14,
                }}>
                  {p.position}
                </div>
                <div style={{
                  width: 26, height: 26, borderRadius: '50%',
                  background: isMe ? '#3b4ec0' : '#e8eaff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 700,
                  color: isMe ? '#fff' : '#3b4ec0', flexShrink: 0,
                }}>
                  {(p.firstName?.[0] || '') + (p.lastName?.[0] || '')}
                </div>
                <div style={{
                  flex: 1, fontSize: 10, fontWeight: isMe ? 700 : 500,
                  color: isMe ? '#3b4ec0' : '#1a1a2e',
                }}>
                  {p.firstName} {p.lastName || ''}
                </div>
                <div style={{
                  fontSize: 10, fontWeight: 700, color: '#3b4ec0',
                }}>
                  {p.points} б.
                </div>
              </div>
            );
          })
        )}
      </Div>
    </Panel>
  );
};