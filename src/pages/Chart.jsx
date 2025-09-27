import { Button, Select, message, Modal } from 'antd';
import React, { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import useWebSocket from 'react-use-websocket';
import ShowDateTime from '../components/ShowDateTime';
import useWindowDimensions from '../components/useWindowDimensions';
import { clearBetOpen, logout, pushBetOpen, setUserData } from '../features/user/userSlice';
import { formatMoney, removeDotComma } from '../utils';
import MaintainPage from './Maintain';
import moment from 'moment';
import CurrencyFormat from 'react-currency-format';
import { getUserTransaction } from '../features/transaction/transactionSlice';
import HighchartsReact from 'highcharts-react-official';
import Highcharts from 'highcharts/highstock';
import HighchartsSMA from 'highcharts/indicators/indicators';

import { t } from 'i18next';

import useSound from 'use-sound';
import winSfx from '../assets/sound/sound.mp3';
import loseSfx from '../assets/sound/error.mp3';
import clickSfx from '../assets/sound/click.mp3';
import { useNavigate } from 'react-router-dom';

const Chart = () => {
  HighchartsSMA(Highcharts);
  const { width } = useWindowDimensions();
  const { sendJsonMessage, lastJsonMessage } = useWebSocket(
    process.env.NODE_ENV === 'development' ? process.env.REACT_APP_SOCKET_URL_DEV : process.env.REACT_APP_SOCKET_URL,
  );
  const [hiddenHistoryBtn, setHiddenHistoryBtn] = useState(false);

  useEffect(() => {
    if (window.location.pathname.startsWith('/user_center')) {
      setHiddenHistoryBtn(true);
    }
  }, []);

  const navigate = useNavigate();
  const [chartData, setChartData] = useState([]);
  const [ohlcRealTime, setOhlcRealTime] = useState({});
  const [session, setSession] = useState(0);
  const [newChart, setNewChart] = useState([]);
  const [selectedAmount, setSelectedAmount] = useState('100000');
  const [selectedValue, setSelectedValue] = useState('');
  const dispatch = useDispatch();
  const { user, sys, bet } = useSelector((state) => state.user);
  const chartRef = useRef(null);
  const [playWinSound] = useSound(winSfx);
  const [playLoseSound] = useSound(loseSfx);
  const [playClickSound] = useSound(clickSfx);
  /*const [activeTab, setActiveTab] = useState(1);
  const handleTabClick = (tabIndex) => {
    setActiveTab(tabIndex);
  };*/
  const [selectedCoin, setSelectedCoin] = useState("BTC");
  const handleSelectCoin = (event) => {
    setSelectedCoin(event.target.value);
  };
  useEffect(() => {
    //axios.get(`https://api.binance.com/api/v3/klines?symbol=${activeTab === 2 ? "ETH" : activeTab === 3 ? "XRP" : "DOT"}USDT&interval=1m&limit=70`)
    axios.get(`https://api.binance.com/api/v3/klines?symbol=${selectedCoin}USDT&interval=1m&limit=60`)
      .then((res) => {
        console.log('=== BINANCE API RESPONSE ===');
        console.log('Selected Coin:', selectedCoin);
        console.log('Raw API Response:', res.data);
        console.log('Response Length:', res.data.length);
        
        const response = res.data;
        const formattedData = response.map((d, index) => {
          let t = Math.round(d[0]);
          let o = parseFloat(d[1]);
          let h = parseFloat(d[2]);
          let l = parseFloat(d[3]);
          let c = parseFloat(d[4]);
          let v = parseFloat(d[5]).toFixed(2);
          
          const formattedItem = {
            date: new Date(t - 30000).getTime(),
            open: o,
            high: h,
            low: l,
            close: c,
            volume: parseFloat(v),
          };
          
          // Log first 3 and last 3 items for debugging
          if (index < 3 || index >= response.length - 3) {
            console.log(`Formatted Item ${index}:`, formattedItem);
            console.log(`Raw Data [${index}]:`, d);
          }
          
          return formattedItem;
        });
        
        console.log('=== FORMATTED CHART DATA ===');
        console.log('Total formatted items:', formattedData.length);
        console.log('First 3 items:', formattedData.slice(0, 3));
        console.log('Last 3 items:', formattedData.slice(-3));
        console.log('Complete formatted data:', formattedData);
        
        setNewChart(formattedData);
      })
      .catch((error) => {
        console.error('=== BINANCE API ERROR ===');
        console.error('Error fetching chart data:', error);
      });
  }, [ohlcRealTime]);

  // Send user data for get ws notification
 useEffect(() => {
    const data = { username: user.username, uid: user.id };
    sendJsonMessage({ type: 'accountDetail', data });
  }, [sendJsonMessage, user.id, user.username]);
  const [open, setOpen] = useState(false);
  const showModal = () => {
    setOpen(true);
  };

  const hideModal = () => {
    setOpen(false);
  };
  // Scroll to zoom chart
  // Highcharts.Chart.prototype.callbacks.push((chart) => {
  //   Highcharts.addEvent(chart.container, 'mousewheel', (e) => {
  //     e.preventDefault();
  //     var xAxis = chart.xAxis[0];
  //     var extremes = xAxis.getExtremes();
  //     var step = ((extremes.dataMax - extremes.dataMin) / 150) * 3;
  //     var newMin = extremes.min;
  //     if (e.deltaY < 0) {
  //       newMin += step;
  //     } else {
  //       newMin -= step;
  //     }

  //     xAxis.setExtremes(newMin, extremes.max, true);
  //   });
  // });

  const formatData = (data) => {
    const formatted = [data.date, data.open, data.high - 3, data.low + 3, data.close];
    console.log('=== FORMAT DATA FUNCTION ===');
    console.log('Input data:', data);
    console.log('Formatted result:', formatted);
    return formatted;
  };

  const getDataDefault = (data) => {
    console.log('=== GET DATA DEFAULT FUNCTION ===');
    console.log('Input data for getDataDefault:', data);
    console.log('Data length:', data.length);
    
    const dataDefault = data.map((item, index) => {
      const formatted = formatData(item);
      if (index < 3 || index >= data.length - 3) {
        console.log(`Processing item ${index}:`, item, '->', formatted);
      }
      return formatted;
    });
    
    console.log('Final chart data for Highcharts:', dataDefault);
    console.log('Chart data length:', dataDefault.length);
    setChartData(dataDefault);
  };

  const getCandleCloseTime = () => {
    return Number(ohlcRealTime.candleClose);
  };

  const BetBuySell = (betType) => {
    if (getCandleCloseTime() <= 1) {
      message.error('Vui lòng chờ đợt sau');
      return;
    }
    if (Number(removeDotComma(selectedAmount)) <= 0) {
      message.error('Vui lòng nhập số tiền hợp lệ');
      return;
    }
    if (Number(removeDotComma(selectedAmount)) > user.balance) {
      message.error('Số dư không đủ');
      return;
    }

    if (ohlcRealTime.type !== 'order') {
      message.error('Vui lòng chờ đến lúc kết thúc nến');
      return;
    }

    sendJsonMessage({
      type: 'bet',
      data: {
        username: user.username,
        uid: user.id,
        betAmount: Number(removeDotComma(selectedAmount)),
        type: betType, //buy or sell
        session: session
      },
    });
    let timeGet = new Date().getTime();
    let betData = {
      ss: session,
      time: timeGet,
      amount: Number(removeDotComma(selectedAmount)),
      type: betType,
    };

    dispatch(pushBetOpen(betData));
    refreshUser();
    setSelectedValue('');
    hideModal();
  };

  const onHandleBet = () => {
    if (selectedValue === '') {
      message.error(`${t('warn1')}`);
      return;
    }
    if (Number(removeDotComma(selectedAmount)) < 10000) {
      message.error(`${t('warn2')}`);
      return;
    }

    if (getCandleCloseTime() <= 10) {
      message.error(`${t('Hết thời gian đặt cược')}`);
      return;
    }
    setOpen(true);
    // trigger a refresh of user transactions immediately when user confirms intent to bet
    
    //BetBuySell(selectedValue);
  };
  useEffect(() => {
    if (lastJsonMessage !== null) {
      console.log('=== WEBSOCKET MESSAGE RECEIVED ===');
      console.log('Message Type:', lastJsonMessage.type);
      console.log('Message Data:', lastJsonMessage.data);
      console.log('Full Message:', lastJsonMessage);
      
      const { type, data } = lastJsonMessage;

      if (type === 'getListDauTien') {
        console.log('=== CHART DATA FROM WEBSOCKET ===');
        console.log('Original data length:', data.length);
        console.log('Original data:', data);
        
        let mobileData;
        if (width < 768) {
          mobileData = data.slice(data.length - 20, data.length);
          console.log('Mobile data (20 items):', mobileData);
        } else if (width < 1024) {
          mobileData = data.slice(data.length - 40, data.length);
          console.log('Tablet data (40 items):', mobileData);
        } else if (width < 1366) {
          mobileData = data.slice(data.length - 70, data.length);
          console.log('Desktop data (70 items):', mobileData);
        } else {
          mobileData = data.slice(data.length - 80, data.length);
          console.log('Large desktop data (80 items):', mobileData);
        }
        
        console.log('Final mobile data length:', mobileData.length);
        getDataDefault(mobileData);
      }
      if (type === 'transactionCreated') {
        dispatch(getUserTransaction());
      }
      if (type === 'allData') {
        console.log('=== REAL-TIME OHLC DATA ===');
        console.log('OHLC Real-time data:', data);
        console.log('Data type:', typeof data);
        console.log('Data keys:', Object.keys(data));
        setOhlcRealTime(data);
        refreshUser();  
      }

      if (type === 'checkBet') {
        message.success(`${t('bet_success')}`);
        playClickSound();
      }

      if (type === 'mess') {
        message.info(data.mess);

        if (data.type === 'disAccount') {
          setTimeout(() => {
            dispatch(logout());
            window.location.href = '/';
          }, 2000);
        }
      }

      if (type === 'session') {
        setSession(data);
        if (bet.length > 0) {
          if (data !== bet[0].ss) {
            dispatch(clearBetOpen());
          }
        }
        sendJsonMessage({ type: 'getListData' });
      }

      if (type === 'reloadAccount') {
        console.log('reloadAccount', data);
      }

      if (type === 'whoami') {
        dispatch(setUserData(data));
      }

      if (type === 'kq') {
        let money = data.money;
        if (data.kq === 'win') {
          message.success(`${t('you_won')} ${formatMoney(money)}`);
          playWinSound();
        } else {
          playLoseSound();
          message.error(`${t('you_lost')} ${formatMoney(money)}`);
        }
        dispatch(clearBetOpen());
      }

      // handle server notification that a pending bet transaction was updated after 10s
      if (type === 'betUpdated') {
        const { status, betAmount } = data;
        if (status === 'SUCCESS') {
          message.success(`${t('bet_processed')} ${formatMoney(betAmount)}`);
          playWinSound();
        } else {
          message.info(`${t('bet_updated')}`);
          playLoseSound();
        }
        dispatch(clearBetOpen());
      }
    }
  }, [lastJsonMessage]);

  useEffect(() => {
    if (chartData.length > 0) {
      console.log('=== CHART DATA UPDATE EFFECT ===');
      console.log('Current chart data length:', chartData.length);
      console.log('Current chart data:', chartData);
      
      let lastCandle = chartData[chartData.length - 1];
      let counter = Number(ohlcRealTime.candleClose);
      
      console.log('Last candle:', lastCandle);
      console.log('Counter (candleClose):', counter);
      console.log('Selected value (bet direction):', selectedValue);

      // Nếu > 10 giây thì fake nến
      let newCandleData;
      if (counter > 9) {
        console.log('=== CREATING FAKE CANDLE ===');
        // Fake nến theo hướng người dùng đánh, biên độ lớn hơn
        const random = (min, max) => Math.random() * (max - min) + min;
        let open = lastCandle[4] + random(-5, 5); // biên độ lớn hơn
        let close;
        if (selectedValue === 'buy') {
          // Nếu người dùng chọn lên, close tăng mạnh hơn open
          close = open + random(3, 12);
        } else if (selectedValue === 'sell') {
          // Nếu chọn xuống, close giảm mạnh hơn open
          close = open - random(3, 12);
        } else {
          // Không chọn, dao động vừa phải
          close = open + random(-3, 3);
        }
        // high/low dao động quanh open/close, biên độ lớn hơn
        const high = Math.max(open, close) + random(1, 8);
        const low = Math.min(open, close) - random(1, 8);
        newCandleData = {
          date: ohlcRealTime.date,
          open: Number(open.toFixed(2)),
          high: Number(high.toFixed(2)),
          low: Number(low.toFixed(2)),
          close: Number(close.toFixed(2)),
        };
        console.log('Fake candle data:', newCandleData);
      } else {
        console.log('=== USING REAL CANDLE DATA ===');
        // Sau 10 giây thì lấy giá trị thật
        newCandleData = {
          date: ohlcRealTime.date,
          open: Number(ohlcRealTime?.open?.toFixed(2)) * 1,
          high: Number(ohlcRealTime?.high?.toFixed(2)) * 1,
          low: Number(ohlcRealTime?.low?.toFixed(2)) * 1,
          close: Number(ohlcRealTime?.close?.toFixed(2)) * 1,
        };
        console.log('Real candle data:', newCandleData);
        console.log('OHLC Real-time values:', {
          open: ohlcRealTime?.open,
          high: ohlcRealTime?.high,
          low: ohlcRealTime?.low,
          close: ohlcRealTime?.close
        });
      }

      if (lastCandle[0] === ohlcRealTime.date) {
        console.log('=== UPDATING EXISTING CANDLE ===');
        console.log('Last candle date:', lastCandle[0]);
        console.log('OHLC date:', ohlcRealTime.date);
        
        if (counter < 1) {
          console.log('Counter < 1, removing first candle after 1s');
          setTimeout(() => {
            let chartInstance = [...chartData];
            chartInstance.shift();
            console.log('Chart after shift:', chartInstance);
            setChartData(chartInstance);
          }, 1000);
        }
        // Nến chạy từ 1 - 30s
        else {
          console.log('Updating last candle with new data');
          let chartInstance = [...chartData];
          const formattedNewCandle = formatData(newCandleData);
          chartInstance[chartInstance.length - 1] = formattedNewCandle;
          console.log('Updated chart instance:', chartInstance);
          setChartData(chartInstance);
        }
      }

      //  Lệch 1 nến
      else {
        console.log('=== ADDING NEW CANDLE ===');
        console.log('Last candle date:', lastCandle[0]);
        console.log('OHLC date:', ohlcRealTime.date);
        let chartInstance = [...chartData];
        const formattedNewCandle = formatData(newCandleData);
        chartInstance.push(formattedNewCandle);
        console.log('Chart after adding new candle:', chartInstance);
        setChartData(chartInstance);
      }
    }
  }, [ohlcRealTime]);

  const refreshUser = () => {
    const data = { _id: user.id };
    sendJsonMessage({ type: 'whoami', data });
  };

  // Function to export data as JSON
  const exportDataAsJSON = (data, filename) => {
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Export all chart data
  const exportAllChartData = () => {
    const exportData = {
      timestamp: new Date().toISOString(),
      selectedCoin: selectedCoin,
      chartData: chartData,
      newChart: newChart,
      ohlcRealTime: ohlcRealTime,
      session: session,
      user: {
        username: user.username,
        balance: user.balance
      },
      chartInfo: {
        totalCandles: chartData.length,
        lastCandle: chartData[chartData.length - 1],
        firstCandle: chartData[0]
      }
    };
    
    console.log('=== EXPORTING ALL CHART DATA ===');
    console.log('Export data:', exportData);
    
    exportDataAsJSON(exportData, `chart-data-${selectedCoin}-${Date.now()}.json`);
  };

  // Export only chart data for Highcharts
  const exportChartDataOnly = () => {
    const chartExportData = {
      timestamp: new Date().toISOString(),
      selectedCoin: selectedCoin,
      chartData: chartData,
      newChart: newChart,
      chartInfo: {
        totalCandles: chartData.length,
        dataFormat: '[timestamp, open, high, low, close]',
        description: 'Data ready for Highcharts candlestick chart'
      }
    };
    
    console.log('=== EXPORTING CHART DATA ONLY ===');
    console.log('Chart export data:', chartExportData);
    
    exportDataAsJSON(chartExportData, `chart-only-${selectedCoin}-${Date.now()}.json`);
  };

  // Export WebSocket messages
  const exportWebSocketData = () => {
    const wsExportData = {
      timestamp: new Date().toISOString(),
      lastMessage: lastJsonMessage,
      ohlcRealTime: ohlcRealTime,
      session: session,
      selectedCoin: selectedCoin
    };
    
    console.log('=== EXPORTING WEBSOCKET DATA ===');
    console.log('WebSocket export data:', wsExportData);
    
    exportDataAsJSON(wsExportData, `websocket-data-${selectedCoin}-${Date.now()}.json`);
  };

  // Export real-time data snapshot
  const exportRealTimeSnapshot = () => {
    const realTimeData = {
      timestamp: new Date().toISOString(),
      selectedCoin: selectedCoin,
      currentPrice: ohlcRealTime.close || 'N/A',
      ohlc: {
        open: ohlcRealTime.open,
        high: ohlcRealTime.high,
        low: ohlcRealTime.low,
        close: ohlcRealTime.close
      },
      candleClose: ohlcRealTime.candleClose,
      session: session,
      chartDataLength: chartData.length,
      lastCandle: chartData[chartData.length - 1],
      userBalance: user.balance,
      selectedAmount: selectedAmount,
      selectedValue: selectedValue
    };
    
    console.log('=== EXPORTING REAL-TIME SNAPSHOT ===');
    console.log('Real-time snapshot:', realTimeData);
    
    exportDataAsJSON(realTimeData, `realtime-snapshot-${selectedCoin}-${Date.now()}.json`);
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const options = {
    chart: {
      panning: false,
      followTouchMove: false,
      backgroundColor: 'transparent',
      height: 450,
      plotBackgroundImage: require('../assets/images/chart-bg.png'),
      animation: true,
    },
    legend: {
      enabled: false,
    },
    accessibility: {
      enabled: false,
    },
    title: {
      text: null,
    },
    credits: {
      enabled: false,
    },
    scrollbar: {
      enabled: false,
    },
    navigator: {
      enabled: false,
    },
    stockTools: {
      gui: {
        enabled: false,
      },
    },
    exporting: {
      enabled: false,
    },
    plotOptions: {
      candlestick: {
        lineColor: '#fe2e2e',
        upLineColor: '#45f248',
      },
    },
    tooltip: {
      split: false,
      enabled: true,
      label: false,
      animation: false,
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
      shadow: false,
      stroke: 'transparent',
      useHTML: true,
      style: {
        color: '#fff',
        fontSize: '12px',
        stroke: 'transparent',
      },
      formatter() {
        return (
          'BTC/USDT' === this.series.name &&
          '\n<span style="margin-right: 10px;"><b>O</b>: ' +
            this.point.open +
            '</span>\n<span style="margin-right: 10px;"><b>C</b>: ' +
            this.point.close +
            '</span>\n<span>&nbsp;</span>\n<br/>\n<span style="margin-right: 10px;"><b>H</b>: ' +
            this.point.high +
            '</span>\n<span style="margin-right: 10px;"><b>L</b>: ' +
            this.point.low
        );
      },
    },
    xAxis: {
      type: 'datetime',
      labels: {
        enabled: true,
        formatter() {
          return moment(this.value).format('HH:mm');
        },
        style: {
          fontSize: 10,
          color: '#707070',
        },
      },
      plotLines: [
        {
          value: 0,
          color: '#ffffff',
          width: 0.75,
          id: 'current-pricex',
          zIndex: 1e3,
          dashStyle: 'LongDash',
        },
      ],
      lineWidth: 0,
      minorGridLineWidth: 0,
      lineColor: 'transparent',
      minorTickLength: 0,
      tickLength: 0,
    },
    yAxis: [
      {
        opposite: true,
        gridLineColor: '#35275B',
        labels: {
          align: 'left',
          style: {
            color: '#fff',
            fontSize: '10px',
          },
        },
        title: {
          text: null,
        },
        plotLines: [
          {
            value: 0,
            color: '#ffffff',
            width: 0.75,
            id: 'current-price',
            zIndex: 100,
            label: {
              useHTML: true,
              text: 0,
              align: 'right',
              style: {
                color: '#fff',
                fontSize: '11px',
                background: 'transparent',
                borderRadius: '4px',
              },
            },
          },
        ],
        lineWidth: 0,
        resize: {
          enabled: true,
        },
      },
      {
        gridLineColor: '',
        visible: false,
        title: {
          align: 'high',
          text: null,
          rotation: 0,
          y: 0,
          useHTML: true,
        },
        height: '15%',
        lineWidth: 0,
        offset: 0,
      },
    ],
    series: [
      {
        id: 'aapl',
        type: 'candlestick',
        name: 'BTC/USDT',
        color: '#fc5f5f',
        upColor: '#31baa0',
        data: (() => {
          console.log('=== CHART DATA FOR HIGHCHARTS (MAIN CHART) ===');
          console.log('Chart data:', chartData);
          console.log('Chart data length:', chartData.length);
          console.log('Chart data type:', typeof chartData);
          return chartData; // [timestamp, open, high, low, close]
        })(),
      },
      {
        name: 'sma1',
        id: 'sma1',
        type: 'sma',
        linkedTo: 'aapl',
        color: '#2177FF',
        lineWidth: 2,
        marker: false,
        zIndex: 3,
        visible: true,
        enableMouseTracking: false,
        params: {
          index: '0',
          period: 10,
        },
        allowPointSelect: false,
        point: {
          tooltip: {
            enabled: false,
          },
        },
      },
      {
        name: 'sma2',
        id: 'sma2',
        type: 'sma',
        linkedTo: 'aapl',
        color: '#E22A67',
        lineWidth: 2,
        marker: false,
        zIndex: 3,
        visible: true,
        enableMouseTracking: false,
        params: {
          index: '1',
          period: 5,
        },
        allowPointSelect: false,
        point: {
          tooltip: {
            enabled: false,
          },
        },
      },
    ],
  };

  const options_ = {
    chart: {
      panning: false,
      followTouchMove: false,
      backgroundColor: 'transparent',
      height: 450,
      plotBackgroundImage: require('../assets/images/chart-bg.png'),
      animation: true,
    },
    legend: {
      enabled: false,
    },
    accessibility: {
      enabled: false,
    },
    title: {
      text: null,
    },
    credits: {
      enabled: false,
    },
    scrollbar: {
      enabled: false,
    },
    navigator: {
      enabled: false,
    },
    stockTools: {
      gui: {
        enabled: false,
      },
    },
    exporting: {
      enabled: false,
    },
    plotOptions: {
      candlestick: {
        lineColor: '#fe2e2e',
        upLineColor: '#45f248',
      },
    },
    tooltip: {
      split: false,
      enabled: true,
      label: false,
      animation: false,
      backgroundColor: 'transparent',
      borderColor: 'transparent',
      borderWidth: 0,
      shadow: false,
      stroke: 'transparent',
      useHTML: true,
      style: {
        color: '#fff',
        fontSize: '12px',
        stroke: 'transparent',
      },
      formatter() {
      },
    },
    xAxis: {
      type: 'datetime',
      labels: {
        enabled: true,
        formatter() {
          return moment(this.value).format('HH:mm');
        },
        style: {
          fontSize: 10,
          color: '#707070',
        },
      },
      plotLines: [
        {
          value: 0,
          color: '#ffffff',
          width: 0.75,
          id: 'current-pricex',
          zIndex: 1e3,
          dashStyle: 'LongDash',
        },
      ],
      lineWidth: 0,
      minorGridLineWidth: 0,
      lineColor: 'transparent',
      minorTickLength: 0,
      tickLength: 0,
    },
    yAxis: [
      {
        opposite: true,
        gridLineColor: '#35275B',
        labels: {
          align: 'left',
          style: {
            color: '#fff',
            fontSize: '10px',
          },
        },
        title: {
          text: null,
        },
        plotLines: [
          {
            value: 0,
            color: '#ffffff',
            width: 0.75,
            id: 'current-price',
            zIndex: 100,
            label: {
              useHTML: true,
              text: 0,
              align: 'right',
              style: {
                color: '#fff',
                fontSize: '11px',
                background: 'transparent',
                borderRadius: '4px',
              },
            },
          },
        ],
        lineWidth: 0,
        resize: {
          enabled: true,
        },
      },
      {
        gridLineColor: '',
        visible: false,
        title: {
          align: 'high',
          text: null,
          rotation: 0,
          y: 0,
          useHTML: true,
        },
        height: '15%',
        lineWidth: 0,
        offset: 0,
      },
    ],
    series: [
      {
        id: 'aapl1',
        type: 'candlestick',
        name: selectedCoin + '/USDT',
        color: '#fc5f5f',
        upColor: '#31baa0',
        data: (() => {
          const mappedData = newChart.map(item => [item.date, item.open, item.high, item.low, item.close]);
          console.log('=== NEW CHART DATA FOR HIGHCHARTS ===');
          console.log('NewChart original data:', newChart);
          console.log('Mapped data for Highcharts:', mappedData);
          console.log('Data length:', mappedData.length);
          return mappedData;
        })(),
      },
      {
        name: 'sma1',
        id: 'sma1',
        type: 'sma',
        linkedTo: 'aapl1',
        color: '#2177FF',
        lineWidth: 2,
        marker: false,
        zIndex: 3,
        visible: true,
        enableMouseTracking: false,
        params: {
          index: '0',
          period: 10,
        },
        allowPointSelect: false,
        point: {
          tooltip: {
            enabled: false,
          },
        },
      },
      {
        name: 'sma2',
        id: 'sma2',
        type: 'sma',
        linkedTo: 'aapl1',
        color: '#E22A67',
        lineWidth: 2,
        marker: false,
        zIndex: 3,
        visible: true,
        enableMouseTracking: false,
        params: {
          index: '1',
          period: 5,
        },
        allowPointSelect: false,
        point: {
          tooltip: {
            enabled: false,
          },
        },
      },
    ],
  };

  const RenderAmountButton = () => {
    return (
      <div className='flex flex-wrap gap-1'>
        <Button onClick={() => setSelectedAmount('20000')} className='w-20 mx-1' type='default'>
          20K
        </Button>
        <Button onClick={() => setSelectedAmount('50000')} className='w-20 mx-1' type='default'>
          50K
        </Button>
        <Button onClick={() => setSelectedAmount('100000')} className='w-20 mx-1' type='default'>
          100K
        </Button>
        <Button onClick={() => setSelectedAmount('500000')} className='w-20 mx-1' type='default'>
          500K
        </Button>
        <Button onClick={() => setSelectedAmount('1000000')} className='w-20 mx-1' type='default'>
          1M
        </Button>
        <Button onClick={() => setSelectedAmount('3000000')} className='w-20 mx-1' type='default'>
          3M
        </Button>
        <Button onClick={() => setSelectedAmount('5000000')} className='w-20 mx-1' type='default'>
          5M
        </Button>
        <Button onClick={() => setSelectedAmount('10000000')} className='w-20 mx-1' type='default'>
          10M
        </Button>
        <Button onClick={() => setSelectedAmount('20000000')} className='w-20 mx-1' type='default'>
          20M
        </Button>
        <Button onClick={() => setSelectedAmount('50000000')} className='w-20 mx-1' type='default'>
          50M
        </Button>
        <Button onClick={() => setSelectedAmount('100000000')} className='w-20 mx-1' type='default'>
          100M
        </Button>
        <Button onClick={() => setSelectedAmount('200000000')} className='w-20 mx-1' type='default'>
          200M
        </Button>
        <Button onClick={() => setSelectedAmount('300000000')} className='w-20 mx-1' type='default'>
          300M
        </Button>
        <Button onClick={() => setSelectedAmount('500000000')} className='w-20 mx-1' type='default'>
          500M
        </Button>
      </div>
    );
  };

  return (
    <div className='container-bg max-w-7xl mx-auto'>
      <div className="">
        {/*<span className='text-black bg-white p-1 rounded-sm m-2'>BTC/USD</span>*/}
        <div style={{display:"flex",alignItems:"center", padding:"10px", justifyContent:"space-between"}}>
          <div style={{display:"flex", alignItems:"center"}}>
            <div style={{color:"#fff",fontSize:"16px",marginRight:"10px"}}>Thị trường: </div>
            <select value={selectedCoin} onChange={handleSelectCoin} style={{textAlign:"center",padding:"3px 8px",borderRadius:"5px"}}>
              <option value="BTC">BTC/USDT</option>
              <option value="ETH">ETH/USDT</option>
              <option value="BNB">BNB/USDT</option>
              <option value="XRP">XRP/USDT</option>
              <option value="DOT">DOT/USDT</option>
              <option value="DYDX">DYDX/USDT</option>
              <option value="AVAX">AVAX/USDT</option>
              <option value="LINK">LINK/USDT</option>
              <option value="SHIB">SHIB/USDT</option>
              <option value="OKB">OKB/USDT</option>
              <option value="APT">APT/USDT</option>
            </select>
          </div>
          
          {/* Export Buttons */}
          <div style={{display:"flex", gap:"5px", flexWrap:"wrap"}}>
            <Button 
              type="primary" 
              size="small"
              onClick={exportAllChartData}
              style={{backgroundColor:"#1890ff", borderColor:"#1890ff"}}
            >
              📊 Export All
            </Button>
            <Button 
              type="default" 
              size="small"
              onClick={exportChartDataOnly}
              style={{backgroundColor:"#52c41a", borderColor:"#52c41a", color:"white"}}
            >
              📈 Chart Only
            </Button>
            <Button 
              type="default" 
              size="small"
              onClick={exportWebSocketData}
              style={{backgroundColor:"#fa8c16", borderColor:"#fa8c16", color:"white"}}
            >
              🔌 WebSocket
            </Button>
            <Button 
              type="default" 
              size="small"
              onClick={exportRealTimeSnapshot}
              style={{backgroundColor:"#722ed1", borderColor:"#722ed1", color:"white"}}
            >
              ⚡ Real-time
            </Button>
          </div>
        </div>
        {/*<div className="full-tabs">
          <div onClick={() => handleTabClick(1)} className={activeTab === 1 ? "active" : null}>BTC/USDT</div>
          <div onClick={() => handleTabClick(2)} className={activeTab === 2 ? "active" : null}>ETH/USDT</div>
          <div onClick={() => handleTabClick(3)} className={activeTab === 3 ? "active" : null}>XRP/USDT</div>
          <div onClick={() => handleTabClick(4)} className={activeTab === 4 ? "active" : null}>DOT/USDT</div>
        </div>*/}
        {sys?.bet ? <HighchartsReact ref={chartRef} highcharts={Highcharts} options={selectedCoin === 'BTC' ? options : options_} /> : <MaintainPage />}
      </div>
      <ShowDateTime />

      <div className='flex'>
        <div className=' flex h-10 items-center justify-between bg-[#02142b] rounded-lg w-full px-4 mb-4'>
          <span className='text-white'>
            {t('transaction')}: {session}
          </span>
          <span className='text-white'>
            {t('countdown')}:<span className='text-yellow-400'> {getCandleCloseTime()}s</span>
          </span>
        </div>
      </div>

      <div className='block md:flex'>
        <div className='flex w-full md:w-1/2'>
          <div className='w-1/2 mx-2'>
            <button
              disabled={ohlcRealTime.type === 'order' ? false : true}
              onClick={() => setSelectedValue('buy')}
              className={`${
                selectedValue === 'buy' ? 'bg-green-800' : 'bg-transparent'
              } h-12 rounded-l-xl w-full text-white border-2 md:my-0 border-green-700 ${
                ohlcRealTime.type !== 'order' && 'bg-gray-600 border-black text-gray-400 cursor-not-allowed'
              }`}
            >
              <span className='text-base font-semibold'>{t('up')}</span>
            </button>
          </div>

          <div className='w-1/2 mx-2'>
            <button
              disabled={ohlcRealTime.type === 'order' ? false : true}
              onClick={() => setSelectedValue('sell')}
              className={`${
                selectedValue === 'sell' ? 'bg-red-800' : 'bg-transparent'
              } h-12 rounded-r-xl w-full text-white border-2 md:my-0 ${
                ohlcRealTime.type !== 'order'
                  ? 'bg-gray-600 border-black text-gray-400 cursor-not-allowed'
                  : 'border-red-700'
              }`}
            >
              <span className='text-base font-semibold'>{t('down')}</span>
            </button>
          </div>
        </div>

        <div className='w-full md:w-1/2'>
          <div className='flex mt-6 md:mt-0'>
            <div className=' flex h-10 items-center justify-between bg-[#02142b] rounded-lg w-full px-4 mb-4'>
              <span className='text-white ml-2'>
                {t('balance')}: {formatMoney(user.balance)}
              </span>
              <span className='text-white mr-2'>
                {user.username}
              </span>
            </div>
          </div>
          <div className='flex w-[100%] items-center my-2 justify-center'>
            <span className='text-white ml-1 px-4 w-24'>{t('amount_money')}</span>
            {/* <CurrencyFormat
              className=' rounded-sm h-10 px-4 w-full mx-4'
              value={selectedAmount}
              thousandSeparator={true}
              onValueChange={(values) => {
                const { formattedValue, value } = values;
                console.log(value)
                setSelectedAmount(formattedValue);
              }}
            /> */}
            <div className='flex items-center w-full'>
            <Select
              size='large'
              defaultValue='100000'
              onChange={(value) => setSelectedAmount(value)}
              className='w-9/12 md:w-11/12'
              listHeight={550}
            >
              <Select.Option value='100000'>100.000 VND</Select.Option>
              <Select.Option value='200000'>200.000 VND</Select.Option>
              <Select.Option value='500000'>500.000 VND</Select.Option>
              <Select.Option value='1000000'>1.000.000 VND</Select.Option>
              <Select.Option value='2000000'>2.000.000 VND</Select.Option>
              <Select.Option value='5000000'>5.000.000 VND</Select.Option>
              <Select.Option value='10000000'>10.000.000 VND</Select.Option>
              <Select.Option value='20000000'>20.000.000 VND</Select.Option>
              <Select.Option value='50000000'>50.000.000 VND</Select.Option>
              <Select.Option value='100000000'>100.000.000 VND</Select.Option>
              <Select.Option value='200000000'>200.000.000 VND</Select.Option>
              <Select.Option value='300000000'>300.000.000 VND</Select.Option>
              <Select.Option value='500000000'>500.000.000 VND</Select.Option>
            </Select>
            <button
              size='large'
              type='default'
              className='ml-2'
              onClick={() => { playClickSound(); setTimeout(() => window.location.reload(), 200); }}
              aria-label='reload'
              title='Tải lại'
            >
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" className='text-white' stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10"></polyline>
                <polyline points="1 20 1 14 7 14"></polyline>
                <path d="M3.51 9a9 9 0 0 1 14.13-3.36L23 10"></path>
                <path d="M20.49 15a9 9 0 0 1-14.13 3.36L1 14"></path>
              </svg>
            </button>
            </div>
          </div>
          {/* <div className='flex justify-center mx-5 hidden md:block md:mx-0 md:justify-end'>
            <RenderAmountButton />
          </div> */}
      <Modal
        title="Xác nhận giao dịch ?"
        open={open}
        onOk={() => BetBuySell(selectedValue)}
        onCancel={hideModal}
        okText="Xác nhận"
        cancelText="Hủy"
        centered
      >
        Số tiền: <b>{Number(removeDotComma(selectedAmount)).toLocaleString()} đ</b> <br/>
        Cách chơi: <b>{selectedValue === 'buy' ? 'Lên' : 'Xuống'}</b>
      </Modal>
          <div className='mx-2'>
            <button
              onClick={() => onHandleBet()}
              disabled={ohlcRealTime.type === 'order' ? false : true}
              className={`border w-full border-lightblue-400 py-2 my-2 rounded-lg active:bg-green-400 ${
                ohlcRealTime.type !== 'order' && 'cursor-not-allowed active:bg-black'
              }`}
            >
              <span className='text-white'>Xác nhận</span>
            </button>
          </div>
        </div>
      </div>
      <div
        className={`
        ${hiddenHistoryBtn ? 'hidden' : 'block'}

        justify-center items-center flex bg-slate-800 py-4 mt-10`}
      >
        <Button
          type='ghost'
          onClick={() => {
            navigate('/user_center?tab=HistoryPlay');
          }}
        >
          <span className='text-white'>Lịch sử</span>
        </Button>
      </div>
    </div>
  );
};

export default Chart;
