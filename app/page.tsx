import Workspace from '@/app/components/Workspace';
import { getLang } from '@/lib/get-lang';

export default async function Home() {
  return <Workspace lang={await getLang()} />;
}
