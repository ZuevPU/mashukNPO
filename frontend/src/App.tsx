import React, { useEffect, useState } from 'react';
import bridge from '@vkontakte/vk-bridge';
import {
  AppRoot,
  SplitLayout,
  SplitCol,
  View,
  Epic,
  Tabbar,
  TabbarItem,
} from '@vkontakte/vkui';
import '@vkontakte/vkui/dist/vkui.css';
import { Onboarding } from './panels/Onboarding';
import { Home } from './panels/Home';
import { Schedule } from './panels/Schedule';
import { Questions } from './panels/Questions';
import { Exchange } from './panels/Exchange';
import { Tasks } from './panels/Tasks';
import { Rating } from './panels/Rating';
import { Checkins } from './panels/Checkins';
import { NfoDayReflection } from './panels/NfoDayReflection';
import { SelfDiagnostic } from './panels/SelfDiagnostic';
import { Settings } from './panels/Settings';
import { AdminDashboard } from './panels/admin/AdminDashboard';
import { AdminUsers } from './panels/admin/AdminUsers';
import { AdminEvents } from './panels/admin/AdminEvents';
import { AdminPanel } from './panels/admin/AdminPanel';
import { useStore } from './store/userStore';
import { getMyProfile } from './api/client';

const MAIN_TABS = [
  { id: 'home', label: 'Главная', icon: '🏠' },
  { id: 'schedule', label: 'Программа', icon: '📅' },
  { id: 'questions', label: 'Вопросы', icon: '💬' },
  { id: 'exchange', label: 'Обмен', icon: '💡' },
  { id: 'tasks', label: 'Задания', icon: '⭐' },
] as const;

type TabId = typeof MAIN_TABS[number]['id'];

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(message)), ms)),
  ]);
}

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [activeExtraPanel, setActiveExtraPanel] = useState<string | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const setUser = useStore((s) => s.setUser);
  const setLoading = useStore((s) => s.setLoading);

  useEffect(() => {
    async function init() {
      try {
        // VK Bridge отвечает только внутри VK (iframe/WebView).
        // В обычном браузере send('VKWebAppInit') зависает навсегда.
        if (bridge.isEmbedded()) {
          await bridge.send('VKWebAppInit');
        }
        const profile = await withTimeout(getMyProfile(), 10000, 'Превышено время ожидания ответа сервера');
        setUser(profile);
        setShowOnboarding(!profile.track);
      } catch (e) {
        console.error('Init error:', e);
        setShowOnboarding(true);
      } finally {
        setInitialLoading(false);
        setLoading(false);
      }
    }
    init();
  }, []);

  const handleOnboardingComplete = () => {
    setShowOnboarding(false);
  };

  const handleExtraPanel = (panel: string) => {
    setActiveExtraPanel(panel);
  };

  if (initialLoading) {
    return (
      <AppRoot>
        <SplitLayout>
          <SplitCol>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', fontSize: 14, color: '#888' }}>
              Загрузка...
            </div>
          </SplitCol>
        </SplitLayout>
      </AppRoot>
    );
  }

  if (showOnboarding) {
    return (
      <AppRoot>
        <SplitLayout>
          <SplitCol>
            <View activePanel="onboarding">
              <Onboarding id="onboarding" onComplete={handleOnboardingComplete} />
            </View>
          </SplitCol>
        </SplitLayout>
      </AppRoot>
    );
  }

  // Если активна доп панель (Рейтинг, Чекины, Админка и т.д.) — показываем как отдельный View
  if (activeExtraPanel) {
    const extraViews: Record<string, React.ReactNode> = {
      rating: <Rating id="rating" />,
      checkins: <Checkins id="checkins" />,
      nfoDay: <NfoDayReflection id="nfoDay" />,
      diagnostic: <SelfDiagnostic id="diagnostic" />,
      settings: <Settings id="settings" />,
      admin: <AdminPanel id="admin" onNavigate={(p) => setActiveExtraPanel(p)} />,
      adminDashboard: <AdminDashboard id="adminDashboard" />,
      adminUsers: <AdminUsers id="adminUsers" />,
      adminEvents: <AdminEvents id="adminEvents" />,
    };

    return (
      <AppRoot>
        <SplitLayout>
          <SplitCol>
            <View activePanel={activeExtraPanel}>
              <div
                style={{
                  display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px',
                  background: '#fff', borderBottom: '0.5px solid #eaeaea', cursor: 'pointer',
                  fontSize: 12, color: '#3b4ec0', fontWeight: 600,
                }}
                onClick={() => setActiveExtraPanel(null)}
              >
                ← Назад
              </div>
              {extraViews[activeExtraPanel] as any}
            </View>
          </SplitCol>
        </SplitLayout>
      </AppRoot>
    );
  }

  return (
    <AppRoot>
      <SplitLayout>
        <SplitCol>
          <Epic
            activeStory={activeTab}
            tabbar={
              <Tabbar>
                {MAIN_TABS.map((tab) => (
                  <TabbarItem
                    key={tab.id}
                    selected={activeTab === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    text={tab.label}
                  >
                    {tab.icon}
                  </TabbarItem>
                ))}
              </Tabbar>
            }
          >
            <View id="home" activePanel="home">
              <Home
                id="home"
                onNavigate={(panel) => {
                  const extraPanels = ['rating', 'checkins', 'nfoDay', 'diagnostic', 'settings'];
                  if (extraPanels.includes(panel)) {
                    handleExtraPanel(panel);
                  } else {
                    setActiveTab(panel as TabId);
                  }
                }}
              />
            </View>
            <View id="schedule" activePanel="schedule">
              <Schedule id="schedule" />
            </View>
            <View id="questions" activePanel="questions">
              <Questions id="questions" />
            </View>
            <View id="exchange" activePanel="exchange">
              <Exchange id="exchange" />
            </View>
            <View id="tasks" activePanel="tasks">
              <Tasks id="tasks" />
            </View>
          </Epic>
        </SplitCol>
      </SplitLayout>
    </AppRoot>
  );
}

export default App;