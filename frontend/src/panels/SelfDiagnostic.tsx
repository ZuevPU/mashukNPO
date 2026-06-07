import React, { useEffect, useState } from 'react';
import { Panel, Div, Text, Button, Card } from '@vkontakte/vkui';
import { getDiagnosticBlocks, getDiagnosticProgress, saveDiagnosticAnswer, getDiagnosticResults } from '../api/client';

interface Props {
  id: string;
}

const SCORE_LABELS = [
  '1 — Не умею, нужна помощь',
  '2 — Делаю, но неуверенно',
  '3 — Справляюсь уверенно',
  '4 — Делаю хорошо, могу учить других',
  '5 — Эксперт, создаю методики',
];

export const SelfDiagnostic: React.FC<Props> = ({ id }) => {
  const [blocks, setBlocks] = useState<any[]>([]);
  const [progress, setProgress] = useState<any>(null);
  const [results, setResults] = useState<any[] | null>(null);
  const [currentBlock, setCurrentBlock] = useState(0); // индекс блока
  const [currentQuestion, setCurrentQuestion] = useState(0); // индекс вопроса внутри блока
  const [scores, setScores] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [b, p] = await Promise.all([
        getDiagnosticBlocks(),
        getDiagnosticProgress(),
      ]);
      setBlocks(b);
      setProgress(p);
    } catch (e) {
      console.error('Load diagnostics error:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleScore = async (score: number) => {
    const block = blocks[currentBlock];
    const question = block.questions[currentQuestion];
    const key = `${block.blockId}-${question.id}`;
    setScores((prev) => ({ ...prev, [key]: score }));

    try {
      await saveDiagnosticAnswer({
        blockId: block.blockId,
        questionId: question.id,
        score,
      });

      // Следующий вопрос или блок
      if (currentQuestion < block.questions.length - 1) {
        setCurrentQuestion((q) => q + 1);
      } else if (currentBlock < blocks.length - 1) {
        setCurrentBlock((b) => b + 1);
        setCurrentQuestion(0);
      } else {
        // Все пройдено
        loadData();
        const r = await getDiagnosticResults();
        setResults(r);
        setShowResults(true);
      }
    } catch (e) {
      console.error('Save diagnostic error:', e);
    }
  };

  if (loading) {
    return (
      <Panel id={id}>
        <div style={{ padding: 20, textAlign: 'center', color: '#888' }}>Загрузка...</div>
      </Panel>
    );
  }

  // Результаты
  if (showResults && results) {
    return (
      <Panel id={id}>
        <div style={{
          background: 'linear-gradient(135deg,#4f3ec0,#7b5ecf)',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Твои результаты</div>
        </div>
        <Div style={{ background: '#f2f3f9' }}>
          {results.map((block: any) => (
            <Card key={block.blockId} style={{ padding: '11px 13px', marginBottom: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 5 }}>{block.title}</div>
              {block.averageScore != null && (
                <div style={{
                  display: 'inline-block', fontSize: 14, fontWeight: 700, color: '#4f3ec0',
                }}>
                  {block.averageScore}/5
                </div>
              )}
              <div style={{ background: '#f0f2f8', borderRadius: 4, height: 6, marginTop: 6, overflow: 'hidden' }}>
                <div style={{
                  background: '#4f3ec0', height: '100%', borderRadius: 4,
                  width: block.averageScore ? `${(block.averageScore / 5) * 100}%` : '0%',
                }} />
              </div>
            </Card>
          ))}
          <Button stretched size="l" style={{ background: '#4f3ec0', borderRadius: 12, marginTop: 8 }} onClick={() => setShowResults(false)}>
            Пройти заново
          </Button>
        </Div>
      </Panel>
    );
  }

  // Стартовый экран
  if (currentBlock === 0 && currentQuestion === 0 && Object.keys(scores).length === 0) {
    return (
      <Panel id={id}>
        <div style={{
          background: 'linear-gradient(135deg,#4f3ec0,#7b5ecf)',
          padding: '13px 14px',
        }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Самодиагностика тренера</div>
          <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>
            9 ключевых умений
          </div>
        </div>
        <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <Card style={{ padding: '11px 13px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <span style={{ fontSize: 24 }}>🎯</span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700 }}>Оцени свои умения</div>
                <div style={{ fontSize: 9, color: '#888', marginTop: 1 }}>~5 минут · 9 блоков</div>
              </div>
            </div>
            <div style={{ fontSize: 10, color: '#555', lineHeight: 1.5 }}>
              Честная самооценка поможет увидеть точки роста и спланировать развитие.
            </div>
          </Card>

          <Card style={{ padding: '11px 13px' }}>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#4f3ec0', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
              Блоки опроса
            </div>
            {blocks.map((block: any) => (
              <div key={block.blockId} style={{ display: 'flex', alignItems: 'center', gap: 9, padding: '6px 8px', background: '#f0eeff', borderRadius: 8, marginBottom: 4 }}>
                <div style={{
                  width: 22, height: 22, borderRadius: 6, background: '#4f3ec0',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 700, color: '#fff', flexShrink: 0,
                }}>
                  {block.blockId}
                </div>
                <div style={{ fontSize: 10, fontWeight: 500, flex: 1 }}>{block.title}</div>
                <div style={{ fontSize: 10, color: '#ccc' }}>›</div>
              </div>
            ))}
          </Card>

          <Button
            stretched
            size="l"
            style={{
              background: 'linear-gradient(135deg,#4f3ec0,#7b5ecf)',
              borderRadius: 12,
            }}
            onClick={() => setCurrentBlock(0)}
          >
            Начать опрос →
          </Button>
        </Div>
      </Panel>
    );
  }

  // Внутри блока
  const block = blocks[currentBlock];
  if (!block) return null;
  const question = block.questions[currentQuestion];
  if (!question) return null;

  const totalQuestions = blocks.reduce((sum: number, b: any) => sum + b.questions.length, 0);
  const answeredQuestions = Object.keys(scores).length;
  const progressPercent = (answeredQuestions / totalQuestions) * 100;

  return (
    <Panel id={id}>
      <div style={{
        background: 'linear-gradient(135deg,#4f3ec0,#7b5ecf)',
        padding: '13px 14px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
          <div style={{ fontSize: 11, fontWeight: 700, color: '#fff' }}>
            Блок {currentBlock + 1} из {blocks.length}
          </div>
          <div style={{ fontSize: 9, color: 'rgba(255,255,255,0.7)' }}>
            {block.title}
          </div>
        </div>
        <div style={{ background: 'rgba(255,255,255,0.2)', borderRadius: 3, height: 4, overflow: 'hidden' }}>
          <div style={{ background: '#fff', height: '100%', width: `${progressPercent}%`, borderRadius: 3 }} />
        </div>
      </div>

      <Div style={{ background: '#f2f3f9', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <Card style={{ padding: '11px 13px' }}>
          <div style={{ fontSize: 10, fontWeight: 700, marginBottom: 10, lineHeight: 1.4 }}>
            {question.text}
          </div>
          {SCORE_LABELS.map((label, i) => (
            <div
              key={i}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px',
                borderRadius: 9, cursor: 'pointer', marginBottom: 4,
                background: scores[`${block.blockId}-${question.id}`] === i + 1
                  ? '#4f3ec0' : '#f5f6ff',
                border: `1px solid ${scores[`${block.blockId}-${question.id}`] === i + 1 ? '#4f3ec0' : '#d0d4ff'}`,
              }}
              onClick={() => handleScore(i + 1)}
            >
              <div style={{
                width: 16, height: 16, borderRadius: '50%',
                background: scores[`${block.blockId}-${question.id}`] === i + 1 ? '#fff' : 'transparent',
                border: `1.5px solid ${scores[`${block.blockId}-${question.id}`] === i + 1 ? '#fff' : '#d0d4ff'}`,
                flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                {scores[`${block.blockId}-${question.id}`] === i + 1 && (
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#4f3ec0' }} />
                )}
              </div>
              <div style={{
                fontSize: 10, lineHeight: 1.3,
                color: scores[`${block.blockId}-${question.id}`] === i + 1 ? '#fff' : '#555',
                fontWeight: scores[`${block.blockId}-${question.id}`] === i + 1 ? 500 : 400,
              }}>
                {label}
              </div>
            </div>
          ))}
        </Card>
      </Div>
    </Panel>
  );
};