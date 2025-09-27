import React, { useEffect, useState } from 'react';

const SidePriceItem = () => {
  const [priceData, setPriceData] = useState([]);

  const fetchPrice = async () => {
    const response = await fetch(
      'https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","ETHUSDT","ADAUSDT","DOGEUSDT","DOTUSDT","LTCUSDT","XRPUSDT"]',
    );
    const data = await response.json();
    setPriceData(data);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      fetchPrice();
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchPrice();
  }, []);

  const getPrice = (symbol) => {
    const price = priceData.find((item) => item.symbol === symbol);
    return Number(price?.lastPrice).toFixed(2);
  };

  const getChange = (symbol) => {
    const price = priceData.find((item) => item.symbol === symbol);
    return Number(price?.priceChangePercent).toFixed(2);
  };

  const renderItem = (title, symbol) => {
    return (
      <>
        <div className='hidden md:flex flex-row w-screen lg:w-full text-center my-1'>
          <div className='text-white text-xs my-0.5 w-1/3'>{title}</div>
          <div className='text-white text-xs my-0.5 w-1/3'>${getPrice(symbol)}</div>
          {getChange(symbol) < 0 ? (
            <div className='text-red-500 text-xs my-0.5 w-1/3'>{getChange(symbol)}%</div>
          ) : (
            <div className='text-green-500 text-xs my-0.5 w-1/3'>{getChange(symbol)}%</div>
          )}
        </div>

        <div className='block md:hidden flex-col mx-2'>
          <div className='text-white text-xs text-center'>{title}</div>
          {getChange(symbol) < 0 ? (
            <div className='text-red-500 text-xs text-center'>{getChange(symbol)}%</div>
          ) : (
            <div className='text-green-500 text-xs text-center'>{getChange(symbol)}%</div>
          )}
        </div>
      </>
    );
  };

  return (
    <div className='hide-scroll py-4 flex md:block overflow-x-scroll  md:overflow-auto'>
      {renderItem('ETH/USDT', 'ETHUSDT')}
      {renderItem('ADA/USDT', 'ADAUSDT')}
      {renderItem('DOGE/USDT', 'DOGEUSDT')}
      {renderItem('DOT/USDT', 'DOTUSDT')}
      {renderItem('LTC/USDT', 'LTCUSDT')}
      {renderItem('XRP/USDT', 'XRPUSDT')}
      {renderItem('BTC/USDT', 'BTCUSDT')}
    </div>
  );
};

export default SidePriceItem;
