import React, { useEffect, useRef, useState } from 'react';
import { createChart, ColorType } from 'lightweight-charts';

const TradingViewChart = ({ 
  data, 
  newChart, 
  ohlcRealTime, 
  selectedCoin, 
  height = 450,
  width = '100%'
}) => {
  const chartContainerRef = useRef();
  const chartRef = useRef();
  const areaSeriesRef = useRef();
  const [drawings, setDrawings] = useState([]);
  const [selectedTool, setSelectedTool] = useState('select');

  const drawingTools = [
    { id: 'select', name: 'Select', icon: '✚' },
    { id: 'line', name: 'Line', icon: '─' },
    { id: 'parallel_channel', name: 'Parallel Channel', icon: '≡' },
    { id: 'info_line', name: 'Info Line', icon: '📏' },
    { id: 'trend_line', name: 'Trend Line', icon: '╱' },
    { id: 'horizontal_line', name: 'Horizontal Line', icon: '━' },
    { id: 'vertical_line', name: 'Vertical Line', icon: '┃' },
    { id: 'rectangle', name: 'Rectangle', icon: '▭' },
    { id: 'circle', name: 'Circle', icon: '○' },
    { id: 'text', name: 'Text', icon: 'T' },
    { id: 'fibonacci', name: 'Fibonacci', icon: '⌘' },
    { id: 'clear', name: 'Clear All', icon: '🗑' },
  ];

  // Initialize chart
  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      width: chartContainerRef.current.clientWidth,
      height: height,
      layout: {
        textColor: 'black',
        background: { type: ColorType.Solid, color: 'white' },
      },
      grid: {
        vertLines: { color: 'rgba(197, 203, 206, 0.5)' },
        horzLines: { color: 'rgba(197, 203, 206, 0.5)' },
      },
      crosshair: {
        mode: 1,
      },
      rightPriceScale: {
        borderColor: 'rgba(197, 203, 206, 0.8)',
        textColor: 'black',
      },
      timeScale: {
        borderColor: 'rgba(197, 203, 206, 0.8)',
        textColor: 'black',
        timeVisible: true,
        secondsVisible: false,
      },
      watermark: {
        color: 'rgba(171, 71, 188, 0.5)',
        visible: true,
        text: 'Trading Chart',
        fontSize: 24,
        horzAlign: 'center',
        vertAlign: 'center',
      },
    });

    chartRef.current = chart;

    // Add area series
    const areaSeries = chart.addAreaSeries({
      topColor: '#2962FF',
      bottomColor: 'rgba(41, 98, 255, 0.28)',
      lineColor: '#2962FF',
      lineWidth: 2,
    });

    areaSeriesRef.current = areaSeries;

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
    if (!areaSeriesRef.current || !data || data.length === 0) return;

    const formattedData = data.map(item => ({
      time: item[0] / 1000, // Convert to seconds
      value: item[4], // Use close price for area series
    }));

    areaSeriesRef.current.setData(formattedData);
    chartRef.current.timeScale().fitContent();
  }, [data]);

  // Update real-time data
  useEffect(() => {
    if (!areaSeriesRef.current || !ohlcRealTime) return;

    const realTimeData = {
      time: ohlcRealTime.date / 1000,
      value: ohlcRealTime.close,
    };

    areaSeriesRef.current.update(realTimeData);
  }, [ohlcRealTime]);

  // Create multipoint shape (similar to TradingView)
  const createMultipointShape = (points, options = {}) => {
    const { shape = 'line', zOrder = 'normal', overrides = {} } = options;
    
    const newDrawing = {
      id: Date.now(),
      type: shape,
      points: points,
      zOrder: zOrder,
      overrides: {
        linecolor: overrides.linecolor || '#2962FF',
        linewidth: overrides.linewidth || 2,
        ...overrides
      },
      visible: true
    };

    setDrawings(prev => [...prev, newDrawing]);
    return newDrawing;
  };

  // Handle tool selection
  const handleToolSelect = (toolId) => {
    setSelectedTool(toolId);
    
    if (toolId === 'clear') {
      setDrawings([]);
    }
  };

  // Handle chart click for drawing
  const handleChartClick = (event) => {
    if (selectedTool === 'select' || !chartRef.current) return;

    const rect = chartContainerRef.current.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    // Convert pixel coordinates to chart coordinates
    const priceScale = chartRef.current.priceScale('right');
    const timeScale = chartRef.current.timeScale();
    
    const price = priceScale.coordinateToPrice(y);
    const time = timeScale.coordinateToTime(x);

    const point = { price, time };

    switch (selectedTool) {
      case 'line':
        createMultipointShape([point, { price: price + 10, time: time + 86400 }], {
          shape: 'line',
          overrides: { linecolor: '#ff6b6b' }
        });
        break;

      case 'parallel_channel':
        createMultipointShape([
          { price: price, time: time },
          { price: price + 20, time: time + 86400 },
          { price: price + 10, time: time + 172800 }
        ], {
          shape: 'parallel_channel',
          overrides: { linecolor: '#4ecdc4' }
        });
        break;

      case 'info_line':
        createMultipointShape([
          { price: price, time: time },
          { price: price + 15, time: time + 86400 }
        ], {
          shape: 'info_line',
          zOrder: 'top',
          overrides: { 
            linecolor: 'rgba(156, 39, 176, 1)',
            linewidth: 2 
          }
        });
        break;

      case 'trend_line':
        createMultipointShape([
          { price: price, time: time },
          { price: price - 10, time: time + 86400 }
        ], {
          shape: 'trend_line',
          overrides: { linecolor: '#45b7d1' }
        });
        break;

      case 'horizontal_line':
        createMultipointShape([
          { price: price, time: time },
          { price: price, time: time + 86400 }
        ], {
          shape: 'horizontal_line',
          overrides: { linecolor: '#f9ca24' }
        });
        break;

      case 'vertical_line':
        createMultipointShape([
          { price: price - 20, time: time },
          { price: price + 20, time: time }
        ], {
          shape: 'vertical_line',
          overrides: { linecolor: '#6c5ce7' }
        });
        break;

      case 'rectangle':
        createMultipointShape([
          { price: price, time: time },
          { price: price + 20, time: time + 86400 }
        ], {
          shape: 'rectangle',
          overrides: { linecolor: '#fd79a8' }
        });
        break;

      case 'circle':
        createMultipointShape([
          { price: price, time: time }
        ], {
          shape: 'circle',
          overrides: { linecolor: '#00b894' }
        });
        break;

      case 'text':
        createMultipointShape([
          { price: price, time: time }
        ], {
          shape: 'text',
          overrides: { 
            linecolor: '#e17055',
            text: 'Text Label'
          }
        });
        break;

      case 'fibonacci':
        createMultipointShape([
          { price: price, time: time },
          { price: price + 50, time: time + 86400 }
        ], {
          shape: 'fibonacci',
          overrides: { linecolor: '#a29bfe' }
        });
        break;
    }
  };

  return (
    <div style={{ position: 'relative', width: width, height: height }}>
      {/* Drawing Toolbar */}
      <div style={{
        position: 'absolute',
        top: '10px',
        left: '10px',
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        gap: '2px',
        background: 'rgba(255, 255, 255, 0.95)',
        padding: '8px',
        borderRadius: '8px',
        border: '1px solid #e0e0e0',
        boxShadow: '0 4px 12px rgba(0, 0, 0, 0.1)'
      }}>
        {drawingTools.map((tool, index) => (
          <React.Fragment key={tool.id}>
            <button
              onClick={() => handleToolSelect(tool.id)}
              style={{
                background: selectedTool === tool.id ? '#2962FF' : 'transparent',
                border: `1px solid ${selectedTool === tool.id ? '#2962FF' : '#e0e0e0'}`,
                color: selectedTool === tool.id ? '#fff' : '#333',
                padding: '8px',
                borderRadius: '4px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                minWidth: '40px',
                minHeight: '40px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '14px',
                fontWeight: 'bold'
              }}
              title={tool.name}
              onMouseEnter={(e) => {
                if (selectedTool !== tool.id) {
                  e.target.style.background = '#f0f0f0';
                  e.target.style.transform = 'scale(1.05)';
                }
              }}
              onMouseLeave={(e) => {
                if (selectedTool !== tool.id) {
                  e.target.style.background = 'transparent';
                  e.target.style.transform = 'scale(1)';
                }
              }}
            >
              {tool.icon}
            </button>
            {/* Separator lines */}
            {[5, 8, 10].includes(index) && (
              <div style={{
                width: '100%',
                height: '1px',
                background: '#e0e0e0',
                margin: '4px 0'
              }} />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Chart Container */}
      <div 
        ref={chartContainerRef} 
        onClick={handleChartClick}
        style={{ 
          width: width, 
          height: height,
          cursor: selectedTool === 'select' ? 'default' : 'crosshair'
        }}
      />

      {/* Drawings Overlay */}
      {drawings.map((drawing) => (
        <div
          key={drawing.id}
          style={{
            position: 'absolute',
            top: '0',
            left: '0',
            width: '100%',
            height: '100%',
            pointerEvents: 'none',
            zIndex: 10
          }}
        >
          {drawing.type === 'line' && drawing.points.length >= 2 && (
            <svg
              style={{
                position: 'absolute',
                top: '0',
                left: '0',
                width: '100%',
                height: '100%',
                pointerEvents: 'none'
              }}
            >
              <line
                x1="10%"
                y1="50%"
                x2="90%"
                y2="30%"
                stroke={drawing.overrides.linecolor}
                strokeWidth={drawing.overrides.linewidth}
                opacity="0.8"
              />
            </svg>
          )}
          {drawing.type === 'horizontal_line' && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '0',
                right: '0',
                height: `${drawing.overrides.linewidth}px`,
                backgroundColor: drawing.overrides.linecolor,
                opacity: 0.8
              }}
            />
          )}
          {drawing.type === 'vertical_line' && (
            <div
              style={{
                position: 'absolute',
                top: '0',
                bottom: '0',
                left: '50%',
                width: `${drawing.overrides.linewidth}px`,
                backgroundColor: drawing.overrides.linecolor,
                opacity: 0.8
              }}
            />
          )}
        </div>
      ))}

      {/* Drawings List */}
      {drawings.length > 0 && (
        <div style={{
          position: 'absolute',
          top: '10px',
          right: '10px',
          background: 'rgba(255, 255, 255, 0.95)',
          padding: '12px',
          borderRadius: '8px',
          border: '1px solid #e0e0e0',
          maxHeight: '300px',
          overflowY: 'auto',
          zIndex: 20,
          minWidth: '200px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '8px'
          }}>
            <span style={{ color: '#333', fontSize: '12px', fontWeight: 'bold' }}>
              Drawings ({drawings.length})
            </span>
            <button
              onClick={() => setDrawings([])}
              style={{
                background: 'transparent',
                border: '1px solid #e84393',
                color: '#e84393',
                padding: '4px 8px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '10px'
              }}
            >
              Clear All
            </button>
          </div>
          {drawings.map((drawing, index) => (
            <div
              key={drawing.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '4px 0',
                borderBottom: '1px solid #e0e0e0',
                fontSize: '11px'
              }}
            >
              <div
                style={{
                  width: '12px',
                  height: '12px',
                  backgroundColor: drawing.overrides.linecolor,
                  borderRadius: '2px'
                }}
              />
              <span style={{ color: '#333', flex: 1 }}>
                {drawing.type} {index + 1}
              </span>
              <button
                onClick={() => {
                  setDrawings(prev => prev.filter(d => d.id !== drawing.id));
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#e84393',
                  cursor: 'pointer',
                  fontSize: '12px',
                  padding: '2px 4px'
                }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TradingViewChart;
