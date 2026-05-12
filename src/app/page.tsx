import HomeClient from './HomeClient';
import { hasApiKey } from '@/lib/settings';
import { readTopics } from '@/lib/storage';

export default async function HomePage() {
  const keyConfigured = await hasApiKey();
  const topics = await readTopics();
  return <HomeClient topics={topics} keyConfigured={keyConfigured} />;
}
