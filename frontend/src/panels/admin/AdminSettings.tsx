import React, { useEffect, useState } from 'react';
import { Panel, PanelHeader, Card, Div, Text, Button, Input } from '@vkontakte/vkui';
import { adminGetSettings, adminUpdateSettings } from '../../api/client';

const DEFAULT_THRESHOLDS = [0, 50, 100, 150, 200];

export const AdminSettings: React.FC<{ id: string }> = ({ id }) => {
  const [thresholds, setThresholds] = useState<number[]>(DEFAULT_THRESHOLDS);
  const [exchangePoints, setExchangePoints] = useState('10');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    adminGetSettings().then((s) => {
      if (s.reflection_level_thresholds) {
        setThresholds(s.reflection_level_thresholds as number[]);
      }
      if (s.exchange_answer_points) {
        setExchangePoints(String(s.exchange_answer_points));
      }
    }).catch(console.error);
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminUpdateSettings({
        reflection_level_thresholds: thresholds,
        exchange_answer_points: Number(exchangePoints),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (e) {
      console.error('Save settings error:', e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel id={id}>
      <PanelHeader>⚙️ Настройки системы</PanelHeader>
      <Div>
        <Card style={{ padding: '11px 13px', marginBottom: 10 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginBottom: 8 }}>
            Пороги уровней рефлексии
          </div>
          {thresholds.map((val, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <Text style={{ fontSize: 10, width: 60 }}>Ур. {i + 1}:</Text>
              <Input
                type="number"
                value={String(val)}
                onChange={(e) => {
                  const next = [...thresholds];
                  next[i] = Number(e.target.value);
                  setThresholds(next);
                }}
              />
            </div>
          ))}
        </Card>

        <Card style={{ padding: '11px 13px', marginBottom: 10 }}>
          <div style={{ fontSize: 9, fontWeight: 700, color: '#3b4ec0', marginBottom: 6 }}>
            Баллы за ответ в обмене опытом
          </div>
          <Input
            type="number"
            value={exchangePoints}
            onChange={(e) => setExchangePoints(e.target.value)}
          />
        </Card>

        <Button
          stretched
          size="l"
          disabled={saving}
          style={{ background: '#3b4ec0', borderRadius: 9 }}
          onClick={handleSave}
        >
          {saving ? 'Сохранение...' : saved ? '✅ Сохранено!' : 'Сохранить настройки'}
        </Button>
      </Div>
    </Panel>
  );
};
