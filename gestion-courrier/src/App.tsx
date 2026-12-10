import { StoreProvider, useStore } from './store/store';
import { NavProvider, useNav } from './store/nav';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { MailList } from './pages/MailList';
import { MailDetail } from './pages/MailDetail';
import { NewMail } from './pages/NewMail';
import { AdminDirections } from './pages/AdminDirections';

function Router() {
  const { nav } = useNav();
  const { state } = useStore();
  const mail = state.mails.find((m) => m.id === nav.mailId);

  switch (nav.page) {
    case 'dashboard':
      return <Dashboard />;
    case 'mails':
      return mail ? <MailDetail /> : <MailList />;
    case 'new':
      return <NewMail />;
    case 'admin':
      return <AdminDirections />;
    default:
      return <Dashboard />;
  }
}

export default function App() {
  return (
    <StoreProvider>
      <NavProvider>
        <Layout>
          <Router />
        </Layout>
      </NavProvider>
    </StoreProvider>
  );
}
