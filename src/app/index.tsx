import { Redirect } from 'expo-router';
import { useAuth } from '@/store/auth';

export default function Index() {
  const loggedIn = useAuth((s) => !!s.client);
  return <Redirect href={loggedIn ? '/home' : '/login'} />;
}
