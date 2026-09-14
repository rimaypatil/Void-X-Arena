import SlotsClient from './SlotsClient';

export function generateStaticParams() {
  return [{ id: '1' }];
}

export default function SlotSelectionPage({ params }: { params: { id: string } }) {
  return <SlotsClient params={params} />;
}
