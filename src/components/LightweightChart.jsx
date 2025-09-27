import React, { useEffect, useRef } from 'react';
import { createChart, ColorType } from 'lightweight-charts';

const LightweightChart = ({ 
  data, 
  newChart, 
  ohlcRealTime, 
  selectedCoin, 
  height = 450,
  width = '100%'
}) => {
  const chartContainerRef = useRef();
  const chartRef = useRef();
  const candlestickSeriesRef = useRef();

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: height,
      layout: {
        background: { type: ColorType.Solid, color: '#1a1a2e' },
        textColor: '#d1d4dc',
      },
      grid: {
        vertLines: { color: '#2B2B43' },
        horzLines: { color: '#2B2B43' },
      },
      crosshair: {
        mode: 1,
      },
      rightPriceScale: {
        borderColor: '#485c7b',
        textColor: '#d1d4dc',
      },
      timeScale: {
        borderColor: '#485c7b',
        textColor: '#d1d4dc',
        timeVisible: true,
        secondsVisible: false,
      },
    });

    chartRef.current = chart;

    // Add candlestick series
    const candlestickSeries = chart.addCandlestickSeries({
      upColor: '#26a69a',
      downColor: '#ef5350',
      borderVisible: false,
      wickUpColor: '#26a69a',
      wickDownColor: '#ef5350',
    });

    candlestickSeriesRef.current = candlestickSeries;

    // Handle resize
    const handleResize = () => {
      if (chartContainerRef.current) {
        chart.applyOptions({ 
          width: chartContainerRef.current.clientWidth 
        });
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
  }, [height]);

  // Update chart data
  useEffect(() => {
    if (!candlestickSeriesRef.current || !data || data.length === 0) return;

    const formattedData = data.map(item => ({
      time: item[0] / 1000, // Convert to seconds
      open: item[1],
      high: item[2],
      low: item[3],
      close: item[4],
    }));

    candlestickSeriesRef.current.setData(formattedData);
    chartRef.current.timeScale().fitContent();
  }, [data]);

  // Update real-time data
  useEffect(() => {
    if (!candlestickSeriesRef.current || !ohlcRealTime) return;

    const realTimeData = {
      time: ohlcRealTime.date / 1000,
      open: ohlcRealTime.open,
      high: ohlcRealTime.high,
      low: ohlcRealTime.low,
      close: ohlcRealTime.close,
    };

    candlestickSeriesRef.current.update(realTimeData);
  }, [ohlcRealTime]);

  return (
    <div 
      ref={chartContainerRef} 
      style={{ 
        width: width, 
        height: height
      }}
    />
  );
};

export default LightweightChart;
