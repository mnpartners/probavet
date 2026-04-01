import { getMatches } from '@/lib/odds-api';
import MatchesClient from '@/components/MatchesClient';

export default async function MatchesPage() {
  const matches = await getMatches();
  return <MatchesClient matches={matches} />;
}
