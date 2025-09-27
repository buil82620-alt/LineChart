import React from 'react';
import TradingViewWidget from './TradingViewWidget';

const LightweightChart = ({ 
  data, 
  newChart, 
  ohlcRealTime, 
  selectedCoin, 
  height = 450,
  width = '100%'
}) => {
  return (
    <TradingViewWidget
      symbol={selectedCoin + "USD"}
      interval="1D"
      height={height}
      width={width}
    />
  );
};

export default LightweightChart;
