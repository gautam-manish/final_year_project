import { useState } from 'react';
import { Link } from 'react-router';
import { ChoiceButtons } from '../components/ChoiceButtons.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { Table } from '../components/Table.jsx';
import { formatDate, formatMoney } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';

const COLUMNS = [
  {
    title: 'Bill',
    cell: (bill) => (
      <Link to={`/bills/${bill._id}`} className="record-link font-condensed font-semibold">
        {bill.billNumber}
      </Link>
    ),
  },
  {
    title: 'Vehicle',
    office: true,
    cell: (bill) => <NumberPlate number={bill.rootJob.vehicle.registrationNo} />,
  },
  { title: 'Customer', cell: (bill) => bill.customer.name },
  { title: 'Date', office: true, cell: (bill) => formatDate(bill.createdAt) },
  {
    title: 'Paid',
    cell: (bill) =>
      bill.paidAt ? formatDate(bill.paidAt) : <span className="text-amber">Not yet</span>,
  },
  { title: 'Total', right: true, cell: (bill) => formatMoney(bill.total) },
];
const CHOICES = [
  ['UNPAID', 'Not paid yet'],
  ['', 'All bills'],
];

export function BillsPage() {
  const [status, setStatus] = useState('UNPAID');
  const bills = useLoad(`/bills?status=${status}`);
  return (
    <>
      <PageHeader title="Bills" note="A bill is made on the page of a finished job." />
      <div className="mb-4">
        <ChoiceButtons label="Show" choices={CHOICES} value={status} onChange={setStatus} />
      </div>
      <Loaded from={bills}>
        {({ items }) => (
          <Table
            label="Bills"
            columns={COLUMNS}
            rows={items}
            empty={status ? 'Every bill is paid.' : 'No bills yet.'}
          />
        )}
      </Loaded>
    </>
  );
}
