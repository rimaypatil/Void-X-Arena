import AdminMatchClient from './AdminMatchClient';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function AdminMatchDetailPage({ params }: { params: { id: string } }) {
  return <AdminMatchClient params={params} />;
}
