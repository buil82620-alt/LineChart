import { t } from 'i18next';
import moment from 'moment';
import React from 'react';
import { useSelector } from 'react-redux';
import { formatMoney } from '../utils';

const SideUserTransaction = () => {
  const userBet = useSelector((state) => state.user.bet);

  const renderItem = (item, i) => {
    return (
      <div key={i} className='flex flex-row w-screen lg:w-full text-center my-1'>
        <div className='text-white text-xs my-0.5 w-1/3'>{moment(item.time).format('HH:mm')}</div>
        <div className='text-white text-xs my-0.5 w-1/3'>{formatMoney(item.amount)}</div>
        {item.type === 'buy' ? (
          <div className='text-green-500 text-xs my-0.5 w-1/3'>{item.type === 'buy' ? `${t('up')}` : `${t('down')}`}</div>
        ) : (
          <div className='text-red-500 text-xs my-0.5 w-1/3'>{item.type === 'buy' ? `${t('up')}` : `${t('down')}`}</div>
        )}
      </div>
    );
  };

  return (
    <div className='py-4'>
      <div className='flex flex-row w-screen lg:w-full text-center my-1'>
        <div className='text-white text-xs my-0.5 w-1/3'>{t('time')}</div>
        <div className='text-white text-xs my-0.5 w-1/3'>{t('amount_money')}</div>
        <div className='text-white text-xs my-0.5 w-1/3'>{t('type')}</div>
      </div>
      {userBet &&
        userBet.map((item, i) => {
          return renderItem(item, i);
        })}
    </div>
  );
};

export default SideUserTransaction;
