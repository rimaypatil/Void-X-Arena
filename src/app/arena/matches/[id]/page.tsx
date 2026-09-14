import MatchClient from './MatchClient';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function MatchDetailsPage({ params }: { params: { id: string } }) {
  return <MatchClient params={params} />;
}
