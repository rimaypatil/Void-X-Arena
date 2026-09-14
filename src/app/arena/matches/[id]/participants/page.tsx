import ParticipantsClient from './ParticipantsClient';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function AllJoiningsPage({ params }: { params: { id: string } }) {
  return <ParticipantsClient params={params} />;
}
