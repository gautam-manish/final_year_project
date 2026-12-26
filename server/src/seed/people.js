// Made-up people and vehicles for the demo. Passwords come from server/.env.
export const MANAGER = { name: 'Anita Karki', email: 'manager@garageflow.test' };

export const MECHANICS = [
  { name: 'Ramesh Tamang', email: 'ramesh@garageflow.test', skills: ['general', 'engine'] },
  { name: 'Sita Gurung', email: 'sita@garageflow.test', skills: ['general', 'electrical'] },
];

const customer = (name, phone, address, ...vehicles) => ({ name, phone, address, vehicles });
const bike = (registrationNo, make, model) => ({ type: 'BIKE', registrationNo, make, model });
const car = (registrationNo, make, model) => ({ type: 'CAR', registrationNo, make, model });

export const CUSTOMERS = [
  customer('Hari Bahadur Thapa', '9841203456', 'Kalanki', bike('BA 45 PA 2318', 'Honda', 'Shine')),
  customer('Sunita Maharjan', '9851067812', 'Patan', bike('BA 78 PA 9043', 'Yamaha', 'Ray ZR')),
  customer('Rajesh Shrestha', '9801234987', 'Baneshwor', car('BA 12 CHA 5621', 'Suzuki', 'Alto')),
  customer('Kamala Adhikari', '9812456730', 'Chabahil', car('BA 16 CHA 1187', 'Hyundai', 'i10')),
  customer('Dipak Rai', '9861345208', 'Koteshwor', bike('BA 93 PA 4470', 'Bajaj', 'Pulsar 150')),
  customer('Mina Lama', '9842567891', 'Boudha', bike('BA 61 PA 7752', 'TVS', 'Jupiter')),
  customer(
    'Suresh Poudel',
    '9856012344',
    'Kirtipur',
    car('BA 9 CHA 8034', 'Tata', 'Tiago'),
    bike('BA 34 PA 6125', 'Hero', 'Splendor'),
  ),
  customer('Puja Basnet', '9808765412', 'Maharajgunj', bike('BA 88 PA 1596', 'Honda', 'Dio')),
  customer('Bishnu Magar', '9813908276', 'Thimi', car('BA 3 CHA 4409', 'Maruti Suzuki', 'Swift')),
  customer('Sarita Khadka', '9843219065', 'Balaju', bike('BA 52 PA 8361', 'Suzuki', 'Access')),
  customer('Prakash Joshi', '9849786523', 'Jawalakhel', car('BA 20 CHA 2745', 'Kia', 'Picanto')),
  customer(
    'Laxmi Bhandari',
    '9867540132',
    'Gongabu',
    bike('BA 70 PA 5284', 'Royal Enfield', 'Classic 350'),
  ),
];
