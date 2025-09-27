import React, { useEffect, useState } from 'react';
import { t } from 'i18next';

// Use Intl.DateTimeFormat with Asia/Ho_Chi_Minh timezone to ensure correct local time
const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Ho_Chi_Minh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

const formatToDDMMYYYYHHMMSS = (date) => {
  // Intl with en-GB provides DD/MM/YYYY and 24h time in most environments
  const parts = dateTimeFormatter.formatToParts(date);
  const map = {};
  parts.forEach((p) => (map[p.type] = p.value));
  // build string: DD/MM/YYYY HH:mm:ss
  return `${map.day}/${map.month}/${map.year} ${map.hour}:${map.minute}:${map.second}`;
};

const ShowDateTime = () => {
  const [datetime, setDatetime] = useState(formatToDDMMYYYYHHMMSS(new Date()));

  useEffect(() => {
    const a = setInterval(() => {
      setDatetime(formatToDDMMYYYYHHMMSS(new Date()));
    }, 1000);

    return () => {
      clearInterval(a);
    };
  }, []);

  return (
    <div className='flex ml-0 md:ml-4 bg-[#011021] items-center justify-center md:justify-start  h-12'>
      <img className='hidden md:block w-10' src={require('../assets/images/loading.gif')} alt='time' />
      <span className='text-white text-sm font-bold mr-1 hidden md:block'>{t('time')}: </span>
      <span className='text-white text-sm'>{datetime}</span>
    </div>
  );
};

export default ShowDateTime;
