import EditMatchClient from './EditMatchClient';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function EditMatchPage({ params }: { params: { id: string } }) {
  return <EditMatchClient params={params} />;
}
