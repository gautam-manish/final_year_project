import { useState } from 'react';
import toast from 'react-hot-toast';
import { useParams } from 'react-router';
import { api } from '../api/client.js';
import { Button } from '../components/Button.jsx';
import { ConfirmDialog } from '../components/ConfirmDialog.jsx';
import { Loaded } from '../components/Loaded.jsx';
import { NumberPlate } from '../components/NumberPlate.jsx';
import { PageHeader } from '../components/PageHeader.jsx';
import { formatBillAmount, formatDate, formatMoney } from '../format.js';
import { useLoad } from '../hooks/useLoad.js';
import { vehicleName } from '../jobs.js';

export function BillPage() {
  const { id } = useParams();
  const bill = useLoad(`/bills/${id}`);
  return <Loaded from={bill}>{(data) => <Bill bill={data} reload={bill.reload} />}</Loaded>;
}

function Bill({ bill, reload }) {
  const [asking, setAsking] = useState(false);
  const isPaid = bill.status === 'PAID';

  async function markPaid() {
    await api.post(`/bills/${bill._id}/pay`);
    await reload();
    toast.success('Bill paid');
    setAsking(false);
  }

  return (
    <>
      <div className="print:hidden">
        <PageHeader
          title={`Bill ${bill.billNumber}`}
          back={{ to: `/jobs/${bill.rootJob._id}`, label: `Job ${bill.rootJob.jobNumber}` }}
        >
          <Button onClick={() => window.print()}>Print</Button>
          {!isPaid && (
            <Button look="main" onClick={() => setAsking(true)}>
              Mark as paid
            </Button>
          )}
        </PageHeader>
      </div>
      <BillPaper bill={bill} isPaid={isPaid} />
      {asking && (
        <ConfirmDialog
          title={`Has ${bill.customer.name} paid ${formatMoney(bill.total)}?`}
          look="main"
          confirmLabel="Mark as paid"
          onConfirm={markPaid}
          onClose={() => setAsking(false)}
        >
          <p>This cannot be taken back.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

// The sheet the customer gets. On paper everything around it is hidden.
function BillPaper({ bill, isPaid }) {
  const { billNumber, createdAt, customer, rootJob, lines, discount, total, paidAt } = bill;
  const cell = 'border-b border-line py-2.5';
  return (
    <article className="max-w-3xl border border-line bg-paper px-6 py-8 sm:px-12 sm:py-10 print:max-w-none print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <p className="font-condensed text-2xl font-semibold text-brand">GarageFlow</p>
          <p className="mt-4 font-medium">{customer.name}</p>
          <p className="text-muted">
            {[customer.phone, customer.address].filter(Boolean).join(', ')}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="text-2xl font-semibold">Bill {billNumber}</p>
          <p className="mb-3 text-muted">{formatDate(createdAt)}</p>
          <NumberPlate number={rootJob.vehicle.registrationNo} />
          <p className="mt-1 text-muted">{vehicleName(rootJob.vehicle)}</p>
        </div>
      </header>

      <table className="mt-10 w-full">
        <thead>
          <tr className="text-sm text-muted">
            <th scope="col" className="border-b border-ink py-2 text-left font-medium">
              Work and parts
            </th>
            <th scope="col" className="border-b border-ink py-2 text-right font-medium">
              Quantity
            </th>
            <th
              scope="col"
              className="border-b border-ink py-2 text-right font-medium max-sm:hidden"
            >
              Price
            </th>
            <th scope="col" className="border-b border-ink py-2 text-right font-medium">
              Amount
            </th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line, index) => (
            <tr key={index}>
              <td className={cell}>{line.label}</td>
              <td className={`${cell} text-right`}>{line.quantity}</td>
              <td className={`${cell} text-right max-sm:hidden`}>
                {formatBillAmount(line.unitPrice)}
              </td>
              <td className={`${cell} text-right`}>{formatBillAmount(line.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <dl className="mt-4 ml-auto grid w-64 grid-cols-2 gap-y-1.5 text-right">
        {discount > 0 && (
          <>
            <dt className="text-left">Discount</dt>
            <dd>− {formatBillAmount(discount)}</dd>
          </>
        )}
        <dt className="text-left text-lg font-semibold">Total</dt>
        <dd className="text-lg font-semibold">{formatBillAmount(total)}</dd>
      </dl>
      <p className={`mt-8 ${isPaid ? '' : 'text-amber'}`}>
        {isPaid ? `Paid on ${formatDate(paidAt)}. Thank you.` : 'Not paid yet.'}
      </p>
    </article>
  );
}
